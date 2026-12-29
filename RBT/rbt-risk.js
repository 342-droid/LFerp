/* 付款风险：从第一笔营收开始观察。一旦开始，到观察结束之间没有流水的日子也计入营业日天数。在途那天先不计入。当天还款为 0 才连续计数。担保代偿算门店还款，类目是代偿，不算门店自付，但计入日均，并打断连续未付款。日终欠款大于 0 的连续天数记为连续欠款，部分还款也算。单店日均付款额 = 还款合计 ÷ 营业日天数，还款合计含门店自付和担保代偿，再和生效基准比。不使用百分比进度。每档三个信号：连续未付款、低于基准、欠款。关注任一信号命中即记入。预警、异常里连续未付款和欠款可单独进入；低于基准须同时有未付款或欠款，并观察满该档进度观察天数。日均单独低于异常线时最高记预警，同样要观察满预警进度观察天数。欠款组里连续欠款天数和欠款金额按该档条件关系判断，默认关注为或、预警和异常为且。信号回落后，连续好转满治愈观察天数才降级。自己还或代偿还之后，按还款后的欠款和其余条件重算等级。 */
(function (global) {
    var GRADES = ['正常', '关注', '预警', '异常'];
    var CONFIG_KEY = 'rbt_risk_config_v4';
    var HANDLE_KEY = 'rbt_risk_handle_v1';
    /* 原型工单挂在付款单上。同一付款单的当前台账和样例行共用这批工单，列表条数与处置、付款详情一致。没列在这里的付款单就是 0 条。 */
    var DEMO_HANDLES = {
        'ledger:XQ00023': [
            { no: 'GD20261108101500', status: '待处置', measure: '已联系门店核对流水', result: '', handler: '张敏', note: '门店反馈周末流水未入账', pauseNew: false, at: '2026-11-08T10:15:00', grade: '预警', streak: 1, gap: '60416.53' },
            { no: 'GD20261121143000', status: '处置中', measure: '已要求贸易商复核结算比例', result: '贸易商复核中', handler: '李强', note: '', pauseNew: false, at: '2026-11-21T14:30:00', grade: '异常', streak: 3, gap: '59641.29' }
        ],
        'ledger:XQ00024': [
            { no: 'GD20251222110000', status: '待处置', measure: '已电话提醒门店补报营业流水', result: '', handler: '王丽', note: '连续多日未付款，先由门店核对', pauseNew: false, at: '2025-12-22T11:00:00', grade: '异常', streak: 7, gap: '59205.54' }
        ],
        'ledger:XQDB13': [
            { no: 'GD20261113100000', status: '已关闭', measure: '门店已补足欠款', result: '欠款已还清，工单关闭', handler: '周倩', note: '', pauseNew: false, at: '2026-11-13T10:00:00', grade: '关注', streak: 0, gap: '7650.00' }
        ]
    };
    var HANDLE_STATUSES = ['待处置', '处置中', '已关闭'];
    var STATUS_ALIAS = { '待处理': '待处置', '已核对': '处置中', '已暂停新需求': '已关闭' };
    /* 样例只用来试算规则，不回写每日付款的实际付款。 */
    var SAMPLE_SCRIPTS = [
        { name: '连续 1 天未付款', streak: 1, demandIndex: 0 },
        { name: '连续 3 天未付款', streak: 3, demandIndex: 0 },
        { name: '连续 7 天未付款', streak: 7, demandIndex: 1 },
        { name: '日均付款低于异常线', streak: 0, lowProgress: true, demandIndex: 1 }
    ];

    function blankProfile() {
        return {
            durationTiers: [3, 6, 9, 12],
            productRules: {},
            watchStreak: 1,
            warnStreak: 3,
            badStreak: 7,
            warnObserveDays: 3,
            badObserveDays: 7,
            watchProgress: 33,
            warnProgress: 60,
            badProgress: 80,
            watchArrearsDays: 1,
            warnArrearsDays: 3,
            badArrearsDays: 7,
            watchArrearsAmount: 100,
            warnArrearsAmount: 300,
            badArrearsAmount: 500,
            watchArrearsJoin: '或',
            warnArrearsJoin: '且',
            badArrearsJoin: '且',
            watchAlert: '提醒门店核对营业流水、所得佣金、结算比例',
            warnAlert: '提醒门店、贸易商、冷丰；建议暂停该店新的需求',
            badAlert: '提醒门店、贸易商、冷丰、服务商；建议停止该店新的需求，并核对担保金缴纳凭证'
        };
    }

    function defaults() {
        return {
            enabled: true,
            baselineMode: 'static',
            cureDays: 3,
            profiles: {
                static: blankProfile(),
                dynamic: blankProfile()
            }
        };
    }

    function percentOf(value, fallback) {
        var num = Number(value);
        if (!isFinite(num) || num <= 0) return fallback;
        if (num <= 1) return Math.round(num * 10000) / 100;
        return num;
    }

    function tiersOf(value) {
        var list = Array.isArray(value) ? value : [];
        var next = [];
        list.forEach(function (item) {
            var months = Number(item);
            if (!/^\d+$/.test(String(item)) || months < 1 || next.indexOf(months) >= 0) return;
            next.push(months);
        });
        next.sort(function (a, b) { return a - b; });
        return next;
    }

    function ruleFrom(raw) {
        var pack = blankProfile();
        if (!raw || typeof raw !== 'object') return pack;
        Object.keys(pack).forEach(function (key) {
            if (key === 'durationTiers' || key === 'productRules') return;
            if (raw[key] == null || raw[key] === '') return;
            pack[key] = raw[key];
        });
        pack.watchProgress = percentOf(pack.watchProgress, 33);
        pack.warnProgress = percentOf(pack.warnProgress, 60);
        pack.badProgress = percentOf(pack.badProgress, 80);
        pack.watchArrearsAmount = moneyAmount(pack.watchArrearsAmount, 100);
        pack.warnArrearsAmount = moneyAmount(pack.warnArrearsAmount, 300);
        pack.badArrearsAmount = moneyAmount(pack.badArrearsAmount, 500);
        if (!raw || raw.warnObserveDays == null || raw.warnObserveDays === '') pack.warnObserveDays = pack.warnStreak;
        if (!raw || raw.badObserveDays == null || raw.badObserveDays === '') pack.badObserveDays = pack.badStreak;
        liftShortfall(pack);
        pack.durationTiers = pack.durationTiers;
        pack.productRules = {};
        return pack;
    }

    function profileFrom(raw) {
        var pack = blankProfile();
        if (!raw || typeof raw !== 'object') return pack;
        Object.keys(pack).forEach(function (key) {
            if (key === 'durationTiers' || key === 'productRules') return;
            if (raw[key] == null || raw[key] === '') return;
            pack[key] = raw[key];
        });
        var tiers = tiersOf(raw.durationTiers);
        if (tiers.length) pack.durationTiers = tiers;
        pack.productRules = {};
        var rules = raw.productRules && typeof raw.productRules === 'object' ? raw.productRules : {};
        Object.keys(rules).forEach(function (name) {
            if (rules[name] && typeof rules[name] === 'object') {
                pack.productRules[name] = ruleFrom(rules[name]);
            }
        });
        pack.watchProgress = percentOf(pack.watchProgress, 33);
        pack.warnProgress = percentOf(pack.warnProgress, 60);
        pack.badProgress = percentOf(pack.badProgress, 80);
        pack.watchArrearsAmount = moneyAmount(pack.watchArrearsAmount, 100);
        pack.warnArrearsAmount = moneyAmount(pack.warnArrearsAmount, 300);
        pack.badArrearsAmount = moneyAmount(pack.badArrearsAmount, 500);
        if (!raw || raw.warnObserveDays == null || raw.warnObserveDays === '') pack.warnObserveDays = pack.warnStreak;
        if (!raw || raw.badObserveDays == null || raw.badObserveDays === '') pack.badObserveDays = pack.badStreak;
        liftShortfall(pack);
        Object.keys(pack.productRules).forEach(function (name) { liftShortfall(pack.productRules[name]); });
        return pack;
    }

    /* 旧配置写的是日均占基准的比例，关注 67、预警 40、异常 20，数字递减。
       现改为低于基准的幅度：33、60、80。幅度越大，日均付款额比基准越低。已经是递增的不再折算。 */
    function liftShortfall(rule) {
        if (!rule) return;
        var watch = Number(rule.watchProgress);
        var warn = Number(rule.warnProgress);
        var bad = Number(rule.badProgress);
        if (!(watch > warn && warn > bad)) return;
        rule.watchProgress = Math.round((100 - watch) * 100) / 100;
        rule.warnProgress = Math.round((100 - warn) * 100) / 100;
        rule.badProgress = Math.round((100 - bad) * 100) / 100;
    }

    function applyActive(cfg) {
        var pack = cfg.profiles[cfg.baselineMode] || cfg.profiles.static;
        Object.keys(pack).forEach(function (key) {
            cfg[key] = key === 'productRules' || key === 'durationTiers' ? pack[key] : pack[key];
        });
        return cfg;
    }

    function readConfig() {
        var base = defaults();
        try {
            var raw = global.localStorage && global.localStorage.getItem(CONFIG_KEY);
            if (!raw) return applyActive(base);
            var saved = JSON.parse(raw);
            if (!saved || typeof saved !== 'object') return applyActive(base);
            base.enabled = saved.enabled !== false;
            base.baselineMode = saved.baselineMode === 'dynamic' ? 'dynamic' : 'static';
            base.cureDays = cureDaysOf(saved.cureDays, 3);
            if (saved.profiles && saved.profiles.static && saved.profiles.dynamic) {
                base.profiles.static = profileFrom(saved.profiles.static);
                base.profiles.dynamic = profileFrom(saved.profiles.dynamic);
            } else {
                var flat = profileFrom(saved);
                base.profiles.static = flat;
                base.profiles.dynamic = profileFrom(flat);
            }
        } catch (err) {
            return applyActive(defaults());
        }
        return applyActive(base);
    }

    function issuesOf(cfg) {
        var days = [cfg.watchStreak, cfg.warnStreak, cfg.badStreak];
        var progresses = [cfg.watchProgress, cfg.warnProgress, cfg.badProgress];
        var i;
        for (i = 0; i < days.length; i++) {
            if (!/^\d+$/.test(String(days[i])) || Number(days[i]) < 1) {
                return '连续未付款天数须为大于 0 的整数';
            }
        }
        if (!(Number(cfg.watchStreak) < Number(cfg.warnStreak) && Number(cfg.warnStreak) < Number(cfg.badStreak))) {
            return '连续未付款天数须按关注、预警、异常递增';
        }
        var observeDays = [cfg.warnObserveDays, cfg.badObserveDays];
        for (i = 0; i < observeDays.length; i++) {
            if (!/^\d+$/.test(String(observeDays[i])) || Number(observeDays[i]) < 1) {
                return '进度观察天数须为大于 0 的整数';
            }
        }
        if (!(Number(cfg.warnObserveDays) < Number(cfg.badObserveDays))) {
            return '进度观察天数须按预警、异常递增';
        }
        for (i = 0; i < progresses.length; i++) {
            var progress = Number(progresses[i]);
            if (!isFinite(progress) || progress <= 0 || progress >= 100) return '低于基准的比例须大于 0，且小于 100';
        }
        if (!(Number(cfg.watchProgress) < Number(cfg.warnProgress) && Number(cfg.warnProgress) < Number(cfg.badProgress))) {
            return '低于基准的比例须按关注、预警、异常递增';
        }
        var arrearsDays = [cfg.watchArrearsDays, cfg.warnArrearsDays, cfg.badArrearsDays];
        for (i = 0; i < arrearsDays.length; i++) {
            if (!/^\d+$/.test(String(arrearsDays[i])) || Number(arrearsDays[i]) < 1) {
                return '连续欠款天数须为大于 0 的整数';
            }
        }
        if (!(Number(cfg.watchArrearsDays) < Number(cfg.warnArrearsDays) && Number(cfg.warnArrearsDays) < Number(cfg.badArrearsDays))) {
            return '连续欠款天数须按关注、预警、异常递增';
        }
        var arrearsAmounts = [cfg.watchArrearsAmount, cfg.warnArrearsAmount, cfg.badArrearsAmount];
        for (i = 0; i < arrearsAmounts.length; i++) {
            var amount = Number(arrearsAmounts[i]);
            if (!isFinite(amount) || amount <= 0) return '欠款金额须大于 0';
        }
        if (!(Number(cfg.watchArrearsAmount) < Number(cfg.warnArrearsAmount) && Number(cfg.warnArrearsAmount) < Number(cfg.badArrearsAmount))) {
            return '欠款金额须按关注、预警、异常递增';
        }
        if (cfg.durationTiers != null && !tiersOf(cfg.durationTiers).length) return '预期时长至少保留一个按月档位';
        var joins = [cfg.watchArrearsJoin, cfg.warnArrearsJoin, cfg.badArrearsJoin];
        for (i = 0; i < joins.length; i++) {
            if (joins[i] !== '或' && joins[i] !== '且') return '欠款条件关系请选择或、且';
        }
        if (!String(cfg.watchAlert || '').trim() || !String(cfg.warnAlert || '').trim() || !String(cfg.badAlert || '').trim()) {
            return '三个等级的异常提醒都要填写';
        }
        return '';
    }

    function cureDaysOf(value, fallback) {
        var num = Number(value);
        if (!/^\d+$/.test(String(value)) || num < 1) return fallback;
        return num;
    }

    function issuesOfCure(cfg) {
        if (!cfg || cfg.cureDays == null || cfg.cureDays === '') return '治愈观察天数须为大于 0 的整数';
        if (!/^\d+$/.test(String(cfg.cureDays)) || Number(cfg.cureDays) < 1) return '治愈观察天数须为大于 0 的整数';
        return '';
    }

    function issuesOfProfile(pack, label) {
        var issue = issuesOf(pack);
        if (issue) return label + '：' + issue;
        var names = Object.keys(pack.productRules || {});
        var n;
        for (n = 0; n < names.length; n++) {
            issue = issuesOf(pack.productRules[names[n]]);
            if (issue) return label + ' · ' + productName(names[n]) + '：' + issue;
        }
        return '';
    }

    function saveConfig(cfg) {
        var previous = readConfig();
        var next = defaults();
        next.enabled = !!(cfg && cfg.enabled);
        next.baselineMode = cfg && cfg.baselineMode === 'dynamic' ? 'dynamic' : 'static';
        next.cureDays = cureDaysOf(cfg && cfg.cureDays, previous.cureDays || 3);
        var given = cfg && cfg.profiles;
        next.profiles.static = profileFrom(given && given.static ? given.static : previous.profiles.static);
        next.profiles.dynamic = profileFrom(given && given.dynamic ? given.dynamic : previous.profiles.dynamic);
        ['watchStreak', 'warnStreak', 'badStreak', 'warnObserveDays', 'badObserveDays', 'watchArrearsDays', 'warnArrearsDays', 'badArrearsDays'].forEach(function (key) {
            next.profiles.static[key] = Number(next.profiles.static[key]);
            next.profiles.dynamic[key] = Number(next.profiles.dynamic[key]);
            Object.keys(next.profiles.static.productRules || {}).forEach(function (name) {
                var rule = next.profiles.static.productRules[name];
                if (rule && rule[key] != null && rule[key] !== '') rule[key] = Number(rule[key]);
            });
            Object.keys(next.profiles.dynamic.productRules || {}).forEach(function (name) {
                var rule = next.profiles.dynamic.productRules[name];
                if (rule && rule[key] != null && rule[key] !== '') rule[key] = Number(rule[key]);
            });
        });
        ['watchArrearsAmount', 'warnArrearsAmount', 'badArrearsAmount'].forEach(function (key) {
            next.profiles.static[key] = moneyAmount(next.profiles.static[key], next.profiles.static[key]);
            next.profiles.dynamic[key] = moneyAmount(next.profiles.dynamic[key], next.profiles.dynamic[key]);
        });
        var issue = issuesOfCure(cfg);
        if (issue) return issue;
        issue = issuesOfProfile(next.profiles.static, '静态基准');
        if (issue) return issue;
        issue = issuesOfProfile(next.profiles.dynamic, '动态基准');
        if (issue) return issue;
        applyActive(next);
        global.localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
        return '';
    }

    function money(value) {
        var num = Number(value);
        if (!isFinite(num)) return '0.00';
        return num.toFixed(2);
    }

    function amountOf(value) {
        var num = Number(String(value == null ? '' : value).replace(/,/g, '').replace(/^¥/, ''));
        return isFinite(num) ? num : 0;
    }

    function moneyAmount(value, fallback) {
        var num = Number(value);
        if (!isFinite(num) || num <= 0) return fallback;
        return Math.round(num * 100) / 100;
    }

    /* 剩余付款额 = 总金额 − 已付款金额。已付款金额是已发生营业日的实际付款合计。 */
    function remainingOf(total, actual) {
        return money(Math.max(0, Math.round((amountOf(total) - amountOf(actual)) * 100) / 100));
    }

    /* line 是低于基准的幅度。33 表示日均付款额不到基准的 67%。幅度越大，日均越低。 */
    function belowProgress(progress, line) {
        var gap = Number(line);
        if (progress == null || !isFinite(progress) || !isFinite(gap)) return false;
        return progress < 1 - gap / 100;
    }

    function joinMode(value) {
        return value === '且' ? '且' : '或';
    }

    function started(elapsed) {
        return Number(elapsed) >= 1;
    }

    /* 连续未付款是硬信号，达到该档天数即可单独记入。 */
    function unpaidHits(streak, elapsed, days) {
        return started(elapsed) && streak >= Number(days);
    }

    function rateHits(daily, elapsed, line) {
        return started(elapsed) && belowProgress(daily, line);
    }

    /* 低于基准是软信号。预警、异常要同时看到未付款或欠款，才确认进度已经伤到还款。 */
    function confirmed(streak, arrearsAmount) {
        return Number(streak) >= 1 || Number(arrearsAmount) > 0;
    }

    /* 连续欠款天数、欠款金额按该档欠款条件关系判断。欠款为 0 时这组不命中。 */
    function arrearsHits(arrearsDays, arrearsAmount, days, amount, join) {
        if (!(Number(arrearsAmount) > 0)) return false;
        var byDay = Number(arrearsDays) >= Number(days);
        var byAmount = Number(arrearsAmount) >= Number(amount);
        return joinMode(join) === '且' ? (byDay && byAmount) : (byDay || byAmount);
    }

    function watchHits(streak, daily, elapsed, rule, arrearsDays, arrearsAmount) {
        return unpaidHits(streak, elapsed, rule.watchStreak) ||
            rateHits(daily, elapsed, rule.watchProgress) ||
            arrearsHits(arrearsDays, arrearsAmount, rule.watchArrearsDays, rule.watchArrearsAmount, rule.watchArrearsJoin);
    }

    function warnHits(streak, daily, elapsed, rule, arrearsDays, arrearsAmount) {
        if (unpaidHits(streak, elapsed, rule.warnStreak)) return true;
        if (arrearsHits(arrearsDays, arrearsAmount, rule.warnArrearsDays, rule.warnArrearsAmount, rule.warnArrearsJoin)) return true;
        return rateHits(daily, elapsed, rule.warnProgress) &&
            Number(elapsed) >= Number(rule.warnObserveDays) &&
            confirmed(streak, arrearsAmount);
    }

    function badHits(streak, daily, elapsed, rule, arrearsDays, arrearsAmount) {
        if (unpaidHits(streak, elapsed, rule.badStreak)) return true;
        if (arrearsHits(arrearsDays, arrearsAmount, rule.badArrearsDays, rule.badArrearsAmount, rule.badArrearsJoin)) return true;
        return rateHits(daily, elapsed, rule.badProgress) &&
            Number(elapsed) >= Number(rule.badObserveDays) &&
            confirmed(streak, arrearsAmount);
    }

    /* 有无担保以付款单上的担保门店为准，不看门店当前是否达到担保等级。 */
    function hasGuarantor(item) {
        return !!(item && (item.guaranteeOverlay || item.guarantorStoreCode || item.guarantorStoreName));
    }

    function gradeOf(streak, daily, elapsed, cfg, extra) {
        var rule = cfg || readConfig();
        extra = extra || {};
        if (!rule.enabled) return '正常';
        var arrearsDays = Number(extra.arrearsDays) || 0;
        var arrearsAmount = Number(extra.arrearsAmount) || 0;
        var grade = '正常';
        if (badHits(streak, daily, elapsed, rule, arrearsDays, arrearsAmount)) {
            grade = '异常';
        } else if (warnHits(streak, daily, elapsed, rule, arrearsDays, arrearsAmount)) {
            grade = '预警';
        } else if (rateHits(daily, elapsed, rule.badProgress) && !confirmed(streak, arrearsAmount) &&
            Number(elapsed) >= Number(rule.warnObserveDays)) {
            /* 日均单独跌到异常线，先停在预警。纯低进度和有欠款共用预警进度观察天数。 */
            grade = '预警';
        } else if (watchHits(streak, daily, elapsed, rule, arrearsDays, arrearsAmount)) {
            grade = '关注';
        }
        /* 付款风险等级只按本页风控配置计算。代偿触发配置只决定有担保门店时是否出代偿单。 */
        return grade;
    }

    function gradeRank(grade) {
        var index = GRADES.indexOf(grade);
        return index < 0 ? 0 : index;
    }

    /* 升级当天生效。降级要连续好转满治愈观察天数，避免一天还清就退出关注。 */
    function applyCure(rawGrades, cureDays) {
        var need = Number(cureDays) >= 1 ? Number(cureDays) : 3;
        var held = '正常';
        var better = 0;
        return (rawGrades || []).map(function (raw) {
            var next = raw || '正常';
            if (gradeRank(next) > gradeRank(held)) {
                held = next;
                better = 0;
            } else if (gradeRank(next) < gradeRank(held)) {
                better += 1;
                if (better >= need) {
                    held = next;
                    better = 0;
                }
            } else {
                better = 0;
            }
            return held;
        });
    }

    function alertSentence(grade, cfg) {
        var rule = cfg || readConfig();
        if (grade === '关注') return rule.watchAlert;
        if (grade === '预警') return rule.warnAlert;
        if (grade === '异常') return rule.badAlert;
        return '';
    }

    function dayLine(grade, rule) {
        if (grade === '异常') return Number(rule.badStreak);
        if (grade === '预警') return Number(rule.warnStreak);
        if (grade === '关注') return Number(rule.watchStreak);
        return Infinity;
    }

    function observeLine(grade, rule) {
        if (grade === '异常') return Number(rule.badObserveDays);
        if (grade === '预警') return Number(rule.warnObserveDays);
        return 1;
    }

    function progressLine(grade, rule) {
        if (grade === '异常') return rule.badProgress;
        if (grade === '预警') return rule.warnProgress;
        if (grade === '关注') return rule.watchProgress;
        return 0;
    }

    function arrearsDaysLine(grade, rule) {
        if (grade === '异常') return Number(rule.badArrearsDays);
        if (grade === '预警') return Number(rule.warnArrearsDays);
        if (grade === '关注') return Number(rule.watchArrearsDays);
        return Infinity;
    }

    function arrearsAmountLine(grade, rule) {
        if (grade === '异常') return Number(rule.badArrearsAmount);
        if (grade === '预警') return Number(rule.warnArrearsAmount);
        if (grade === '关注') return Number(rule.watchArrearsAmount);
        return Infinity;
    }

    function arrearsJoinOf(grade, rule) {
        if (grade === '异常') return joinMode(rule.badArrearsJoin);
        if (grade === '预警') return joinMode(rule.warnArrearsJoin);
        if (grade === '关注') return joinMode(rule.watchArrearsJoin);
        return '或';
    }

    function driverText(grade, streak, daily, elapsed, cfg, extra) {
        var rule = cfg || readConfig();
        extra = extra || {};
        var dayText = '连续未付款 ' + streak + ' 天';
        var progressText = '日均付款低于' + (rule.baselineMode === 'dynamic' ? '动态' : '静态') + '基准';
        var byDay = Number(elapsed) >= 1 && streak >= dayLine(grade, rule);
        var byRate = Number(elapsed) >= 1 && belowProgress(daily, progressLine(grade, rule));
        var arrearsDays = Number(extra.arrearsDays) || 0;
        var arrearsAmount = Number(extra.arrearsAmount) || 0;
        if (grade !== '关注') {
            byRate = byRate && confirmed(streak, arrearsAmount) && Number(elapsed) >= observeLine(grade, rule);
        }
        var payText = '';
        if (byDay && byRate) payText = dayText + '，' + progressText;
        else if (byDay) payText = dayText;
        else if (byRate) payText = progressText;
        else if (grade === '预警' && belowProgress(daily, rule.badProgress) && !confirmed(streak, arrearsAmount) &&
            Number(elapsed) >= Number(rule.warnObserveDays)) {
            payText = progressText;
        }
        var byArrearsDay = arrearsAmount > 0 && arrearsDays >= arrearsDaysLine(grade, rule);
        var byArrearsAmount = arrearsAmount >= arrearsAmountLine(grade, rule);
        var arrearsHit = arrearsHits(arrearsDays, arrearsAmount, arrearsDaysLine(grade, rule), arrearsAmountLine(grade, rule), arrearsJoinOf(grade, rule));
        var arrearsText = '';
        if (arrearsHit && arrearsJoinOf(grade, rule) === '且') {
            arrearsText = '连续欠款 ' + arrearsDays + ' 天，且欠款 ¥' + money(arrearsAmount);
        } else if (arrearsHit && byArrearsDay && !byArrearsAmount) arrearsText = '连续欠款 ' + arrearsDays + ' 天';
        else if (arrearsHit && byArrearsAmount && !byArrearsDay) arrearsText = '欠款 ¥' + money(arrearsAmount);
        else if (arrearsHit) arrearsText = '连续欠款 ' + arrearsDays + ' 天，欠款 ¥' + money(arrearsAmount);
        var reason = [payText, arrearsText].filter(Boolean).join('，');
        if (extra.held) return (reason || '风险信号已回落') + '，仍在治愈观察';
        return reason || dayText;
    }

    /* 自然日跨度。评级起算用的是已发生营业日天数，不用这段自然日。 */
    function elapsedDays(dates) {
        if (!dates.length) return 0;
        var start = Date.parse(dates[0]);
        var end = Date.parse(dates[dates.length - 1]);
        if (!isFinite(start) || !isFinite(end) || end < start) return dates.length;
        return Math.round((end - start) / 86400000) + 1;
    }

    function baselineModeText(cfg) {
        return (cfg || readConfig()).baselineMode === 'dynamic' ? '动态基准' : '静态基准';
    }

    function bizLineOf(item) {
        var stores = global.RbtStoreData && typeof global.RbtStoreData.list === 'function' ? global.RbtStoreData.list() : [];
        var code = item && item.storeCode;
        var found = null;
        stores.some(function (row) {
            if (row && row.code === code) {
                found = row;
                return true;
            }
            return false;
        });
        return (found && found.bizLine) || (item && item.bizLine) || '';
    }

    function productRule(item, cfg) {
        var rule = cfg || readConfig();
        var code = productCodeOf(item);
        var extra = rule.productRules && code && rule.productRules[code];
        if (!extra) return rule;
        var next = {};
        Object.keys(rule).forEach(function (key) { next[key] = rule[key]; });
        Object.keys(extra).forEach(function (key) {
            if (extra[key] == null || extra[key] === '') return;
            next[key] = extra[key];
        });
        next.watchProgress = percentOf(next.watchProgress, rule.watchProgress);
        next.warnProgress = percentOf(next.warnProgress, rule.warnProgress);
        next.badProgress = percentOf(next.badProgress, rule.badProgress);
        next.baselineMode = rule.baselineMode;
        next.durationTiers = rule.durationTiers;
        next.enabled = rule.enabled;
        return next;
    }

    function monthsOf(item, tiers) {
        var list = tiersOf(tiers);
        var months = Number(item && item.expectedMonths);
        if (list.indexOf(months) >= 0) return months;
        if (!list.length) return 6;
        var code = String(item && (item.productCode || item.code) || '');
        var n = 0;
        var i;
        for (i = 0; i < code.length; i++) n += code.charCodeAt(i);
        return list[n % list.length];
    }

    /* 静态基准日均 = 产品金额 ÷ 预期付款天数。预期时长跟产品走，一个月按 30 天。 */
    function staticBaseline(item, cfg) {
        var goods = amountOf(item && item.goodsAmount);
        var days = monthsOf(item, (cfg || readConfig()).durationTiers) * 30;
        if (!(goods > 0) || !(days > 0)) return 0;
        return goods / days;
    }

    var PRODUCT_CATALOG = [
        { code: 'FQ00001', name: '开业铺货日结' },
        { code: 'FQ00004', name: '开业铺货加价' },
        { code: 'FQ00005', name: '开业铺货轻量' },
        { code: 'FQ00002', name: '门店形象日结' },
        { code: 'FQ00003', name: '开业运营日结' }
    ];

    function productCodeOf(item) {
        return String(item && (item.installmentCode || item.productCode) || '');
    }

    function products() {
        var map = {};
        var order = [];
        function add(code, name) {
            code = String(code || '');
            if (!code || map[code]) return;
            map[code] = { code: code, name: name || code };
            order.push(code);
        }
        var stored = null;
        try {
            var raw = global.sessionStorage && global.sessionStorage.getItem('rbt_installment_v3');
            stored = raw ? JSON.parse(raw) : null;
        } catch (e) {
            stored = null;
        }
        if (Array.isArray(stored) && stored.length) {
            stored.forEach(function (item) {
                if (!item || item.repayMethod && item.repayMethod !== '比例付') return;
                add(item.code, item.name);
            });
        }
        if (!order.length) PRODUCT_CATALOG.forEach(function (item) { add(item.code, item.name); });
        demandList().forEach(function (item) {
            if (!item || item.repayMethod && item.repayMethod !== '比例付') return;
            add(productCodeOf(item), item.installmentName || item.packageName);
        });
        return order.map(function (code) { return map[code]; });
    }

    function productName(code) {
        var name = code;
        products().some(function (item) {
            if (item.code === code) {
                name = item.name;
                return true;
            }
            return false;
        });
        return name || code;
    }

    function demandList() {
        var api = global.RbtDemandData;
        return api && typeof api.list === 'function' ? api.list() : [];
    }

    function demandsOfProduct(code) {
        return demandList().filter(function (item) {
            return item && productCodeOf(item) === code && item.repayMethod === '比例付' && (item.status === '门店付款中' || item.status === '还款中' || item.status === '已完成');
        });
    }

    function isoOf(date) {
        var y = date.getFullYear();
        var m = date.getMonth() + 1;
        var d = date.getDate();
        return y + '-' + (m < 10 ? '0' + m : m) + '-' + (d < 10 ? '0' + d : d);
    }

    function todayIso() {
        return isoOf(new Date());
    }

    function shiftIso(iso, days) {
        var parts = String(iso || '').split('-');
        if (parts.length < 3) return '';
        var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (isNaN(date.getTime())) return '';
        date.setDate(date.getDate() + days);
        return isoOf(date);
    }

    /* 履约中观察到当天。已结束停在结束日，之后的日子不再计入。担保演示单停在演示账最后一天。 */
    function observeEnd(item) {
        if (item && item.guaranteeOverlay) {
            var daily = global.RbtDailyFulfill;
            var rows = daily && typeof daily.daysOf === 'function' ? daily.daysOf(item) : [];
            var last = '';
            (rows || []).forEach(function (row) {
                if (row && row.date && row.date > last) last = row.date;
            });
            if (last) return last;
        }
        var today = todayIso();
        var status = item && item.status;
        if (status === '已完成' || status === '已作废' || status === '已驳回') {
            var done = String((item && item.updatedAt) || '').slice(0, 10);
            if (/^\d{4}-\d{2}-\d{2}$/.test(done)) return done;
        }
        return today;
    }

    /* 从第一笔营收到观察结束，逐日列入。在途、缺报、已冻结那天先跳过。 */
    function watchDates(item, rows) {
        var start = '';
        var blocked = {};
        (rows || []).forEach(function (row) {
            if (!row || !row.date || row.kind === 'manual') return;
            if (!start || row.date < start) start = row.date;
            if (fundOpen(row)) blocked[row.date] = 1;
        });
        if (!start) return [];
        var end = observeEnd(item);
        if (end < start) end = start;
        var dates = [];
        var cursor = start;
        var guard = 0;
        while (cursor && cursor <= end && guard < 2000) {
            if (!blocked[cursor]) dates.push(cursor);
            cursor = shiftIso(cursor, 1);
            guard += 1;
        }
        return dates;
    }

    /* 已发生营业日：有营业流水的日子，含还在途的那天。没有流水的日子不算。不是等结款确认后才算。 */
    function occurredDates(rows) {
        var dates = {};
        (rows || []).forEach(function (row) {
            if (!row || !row.date || row.kind === 'manual') return;
            if (row.fundStatus === 'failed') return;
            dates[row.date] = 1;
        });
        return dates;
    }

    /* 已结款只计已经到账的金额，含手动付款，不含在途、结款失败和已冻结。分母用已发生营业日。 */
    function settledOfDemand(item) {
        var daily = global.RbtDailyFulfill;
        var rows = daily && typeof daily.daysOf === 'function' ? daily.daysOf(item) : [];
        var cents = 0;
        rows.forEach(function (row) {
            if (!row || !row.date) return;
            if (row.fundStatus && row.fundStatus !== 'arrived') return;
            var amount = row.kind === 'manual' ? (Number(row.actual) || Number(row.due) || 0) : (Number(row.actual) || 0);
            if (!(amount > 0)) return;
            cents += Math.round(amount * 100);
        });
        return { cents: cents, dates: occurredDates(rows) };
    }

    /* 动态基准日均 = 该产品下 RBF 门店的已结款合计 ÷ 这些门店的已发生营业日总和。
       同一门店同一天只算 1 天。在途那天计入天数，金额不进已结款。 */
    function dynamicBaseline(productCode) {
        var byStore = {};
        var sum = 0;
        demandsOfProduct(productCode).forEach(function (item) {
            var pack = settledOfDemand(item);
            sum += pack.cents;
            var store = item.storeCode || item.code;
            if (!byStore[store]) byStore[store] = {};
            Object.keys(pack.dates).forEach(function (date) { byStore[store][date] = 1; });
        });
        var slots = 0;
        Object.keys(byStore).forEach(function (store) {
            slots += Object.keys(byStore[store]).length;
        });
        if (!slots) return 0;
        return (sum / slots) / 100;
    }

    function baselineAmount(item, cfg) {
        var rule = cfg || readConfig();
        if (rule.baselineMode === 'dynamic') return dynamicBaseline(productCodeOf(item));
        return staticBaseline(item, rule);
    }

    function baselineText(item, cfg, amount) {
        var rule = cfg || readConfig();
        var mode = baselineModeText(rule);
        if (!(amount > 0)) return mode + ' —';
        var extra = '';
        if (rule.baselineMode !== 'dynamic') extra = ' · ' + monthsOf(item, rule.durationTiers) + '个月';
        return mode + ' ¥' + money(amount) + extra;
    }

    function fundOpen(row) {
        return row && (row.fundStatus === 'inflight' || row.fundStatus === 'frozen' || row.fundStatus === 'missing' || row.fundStatus === 'pending_freeze');
    }

    /* 从第一笔营收观察到结束日。没有流水的日子按 0 元计入。在途、缺报、已冻结整天跳过，不当成 0 元未付款。提前支付只进分子。asOf 用来回放某一天当时的等级，观察停在这一天。 */
    function assessDaysRaw(days, receivable, totalAmount, item, asOf) {
        var cap = asOf && /^\d{4}-\d{2}-\d{2}$/.test(asOf) ? asOf : '';
        var sorted = (days || []).filter(function (row) {
            return !cap || !row || !row.date || row.date <= cap;
        }).sort(function (a, b) {
            return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
        });
        var due = 0;
        var actual = 0;
        var repaid = 0;
        var early = 0;
        var byDate = {};
        sorted.forEach(function (row) {
            if (!row || !row.date) return;
            /* 担保代偿计入累计还款和日均，不算门店自付，成功日打断连续未付款。 */
            if (row.kind === 'compensate') {
                var compPay = Number(row.actual) || 0;
                actual += compPay;
                if (byDate[row.date] == null) byDate[row.date] = 0;
                byDate[row.date] += compPay;
                return;
            }
            due += Number(row.due) || 0;
            if (row.kind === 'manual') {
                early += Number(row.actual) || Number(row.due) || 0;
                return;
            }
            if (fundOpen(row)) return;
            if (byDate[row.date] == null) byDate[row.date] = 0;
            var paid = Number(row.actual) || 0;
            byDate[row.date] += paid;
            actual += paid;
        });
        var dates = watchDates(item, sorted);
        if (cap) dates = dates.filter(function (date) { return date <= cap; });
        dates.forEach(function (date) {
            if (byDate[date] == null) byDate[date] = 0;
        });
        sorted.forEach(function (row) {
            if (!row || row.kind !== 'manual' || byDate[row.date] == null) return;
            byDate[row.date] += Number(row.actual) || Number(row.due) || 0;
        });
        actual += early;
        repaid += actual;
        due = Math.round(due * 100) / 100;
        actual = Math.round(actual * 100) / 100;
        repaid = Math.round(repaid * 100) / 100;
        var streak = 0;
        var lastMiss = '';
        var i;
        for (i = dates.length - 1; i >= 0; i--) {
            var dayActual = Math.round(byDate[dates[i]] * 100) / 100;
            if (dayActual <= 0) {
                if (!streak) lastMiss = dates[i];
                streak += 1;
            } else {
                break;
            }
        }
        var dueByDate = {};
        sorted.forEach(function (row) {
            if (!row || !row.date || row.kind === 'manual' || row.kind === 'compensate' || fundOpen(row)) return;
            if (dueByDate[row.date] == null) dueByDate[row.date] = 0;
            dueByDate[row.date] += Number(row.due) || 0;
        });
        var book = storedArrearsBook(sorted);
        if (!book) book = rollingArrearsBook(dates, dueByDate, byDate);
        var businessDays = dates.length;
        var storeDailyExact = businessDays ? actual / businessDays : null;
        var storeDaily = storeDailyExact == null ? null : Math.round(storeDailyExact * 100) / 100;
        var rule = productRule(item);
        var baseline = baselineAmount(item, rule);
        var ratio = storeDailyExact != null && baseline > 0 ? storeDailyExact / baseline : null;
        var extra = {
            arrearsDays: book.streak,
            arrearsAmount: book.arrears,
            hasGuarantor: hasGuarantor(item),
            item: item
        };
        var grade = gradeOf(streak, ratio, businessDays, rule, extra);
        return {
            due: money(due),
            actual: money(actual),
            gap: remainingOf(totalAmount, repaid),
            progress: storeDaily == null ? '—' : ('¥' + money(storeDaily)),
            progressRate: ratio,
            baseline: baselineText(item, rule, baseline),
            elapsed: businessDays,
            streak: streak,
            arrears: money(book.arrears),
            arrearsDays: book.streak,
            lastMiss: lastMiss || '—',
            grade: grade,
            extra: extra,
            bizLine: bizLineOf(item)
        };
    }

    function assessDays(days, receivable, totalAmount, item, asOf) {
        var current = assessDaysRaw(days, receivable, totalAmount, item, asOf);
        var daily = global.RbtDailyFulfill;
        if (item && daily && typeof daily.isSettled === 'function' && daily.isSettled(item.code)) {
            current.grade = '正常';
            current.rawGrade = '正常';
            return current;
        }
        var cfg = readConfig();
        var dates = watchDates(item, days);
        if (asOf && /^\d{4}-\d{2}-\d{2}$/.test(asOf)) {
            dates = dates.filter(function (date) { return date <= asOf; });
        }
        if (!dates.length) {
            current.rawGrade = current.grade;
            return current;
        }
        var rawGrades = dates.map(function (date) {
            return assessDaysRaw(days, receivable, totalAmount, item, date).grade;
        });
        var held = applyCure(rawGrades, cfg.cureDays);
        var lastRaw = rawGrades[rawGrades.length - 1] || '正常';
        var lastHeld = held[held.length - 1] || lastRaw;
        current.rawGrade = lastRaw;
        current.grade = lastHeld;
        current.extra = current.extra || {};
        current.extra.held = gradeRank(lastHeld) > gradeRank(lastRaw);
        return current;
    }

    /* 担保演示日账已经记了日终欠款和连续欠款。有这些字段时直接用，避免代偿入账被当成当日应还。 */
    function storedArrearsBook(rows) {
        var last = null;
        (rows || []).forEach(function (row) {
            if (!row || fundOpen(row)) return;
            if (row.arrears === '' || row.arrears == null) return;
            last = row;
        });
        if (!last) return null;
        return {
            arrears: Math.round((Number(last.arrears) || 0) * 100) / 100,
            streak: Number(last.streak != null ? last.streak : last.arrearsDays) || 0
        };
    }

    /* 每天先冲当日应还，余量再补历史欠款。没有流水的日子欠款保持，欠款仍大于 0 就继续连续计数。 */
    function rollingArrearsBook(dates, dueByDate, actualByDate) {
        var arrears = 0;
        var streak = 0;
        (dates || []).forEach(function (date) {
            var due = Math.round((Number(dueByDate[date]) || 0) * 100) / 100;
            var paid = Math.round((Number(actualByDate[date]) || 0) * 100) / 100;
            var takeDue = Math.min(paid, due);
            var extra = Math.max(0, Math.round((paid - takeDue) * 100) / 100);
            var takeArrears = Math.min(extra, arrears);
            var dayGap = Math.max(0, Math.round((due - takeDue) * 100) / 100);
            arrears = Math.round((arrears - takeArrears + dayGap) * 100) / 100;
            streak = arrears > 0 ? streak + 1 : 0;
        });
        return { arrears: arrears, streak: streak };
    }

    function receivableOf(item) {
        var api = global.RbtDemandData;
        var pack = api && typeof api.receivables === 'function' ? api.receivables(item) : null;
        if (!pack) return 0;
        var total = (Number(pack.trader) || 0) + (Number(pack.lengfeng) || 0) + (Number(pack.provider) || 0);
        return Math.round(total * 100) / 100;
    }

    function activeDemands() {
        var api = global.RbtDemandData;
        var daily = global.RbtDailyFulfill;
        var list = api && typeof api.list === 'function' ? api.list() : [];
        return list.filter(function (item) {
            return item && (item.status === '门店付款中' || item.status === '还款中') && daily && typeof daily.daysOf === 'function' && daily.daysOf(item).length && !(typeof daily.isSettled === 'function' && daily.isSettled(item.code));
        });
    }

    function overlayDemands() {
        var gua = global.RbtGuaranteePay;
        if (!gua || typeof gua.payListRows !== 'function' || typeof gua.payDemandItem !== 'function') return [];
        return gua.payListRows().map(function (row) {
            return gua.payDemandItem(row.ledger || row.code);
        }).filter(function (item) {
            return item && (item.status === '门店付款中' || item.status === '还款中' || !item.status);
        });
    }

    function liveRows() {
        var demo = global.RbtDemoTables;
        if (demo && typeof demo.liveRows === 'function') return demo.liveRows();
        var daily = global.RbtDailyFulfill;
        return activeDemands().concat(overlayDemands()).map(function (item) {
            var days = daily && typeof daily.daysOf === 'function' ? daily.daysOf(item) : [];
            var fact = assessDays(days, receivableOf(item), item.amount, item);
            return {
                id: item.code,
                storeName: item.storeName || '—',
                storeCode: item.storeCode || '',
                bizLine: fact.bizLine,
                demandCode: item.code,
                ledger: item.ledger || (daily && typeof daily.ledgerNo === 'function' ? (daily.ledgerNo(item) || '') : ''),
                guaranteeOverlay: !!item.guaranteeOverlay,
                streak: fact.streak,
                arrears: fact.arrears,
                arrearsDays: fact.arrearsDays,
                due: fact.due,
                actual: fact.actual,
                gap: fact.gap,
                progress: fact.progress,
                baseline: fact.baseline,
                grade: fact.grade,
                lastMiss: fact.lastMiss,
                alert: alertText(fact.grade, item.storeName, item.code, fact.streak, fact.gap, fact.progressRate, fact.elapsed, productRule(item), fact.extra)
            };
        });
    }

    function scenario(script, cfg) {
        var rule = cfg || readConfig();
        var demands = activeDemands();
        var item = demands[script.demandIndex] || demands[0] || null;
        var daily = global.RbtDailyFulfill;
        var days = item && daily && typeof daily.daysOf === 'function' ? daily.daysOf(item) : [];
        var base = receivableOf(item);
        var line = productRule(item, rule);
        var fact = assessDays(days, base, item && item.amount, item);
        var progress = fact.progressRate;
        var elapsed = fact.elapsed;
        var due = fact.due;
        var actual = fact.actual;
        var gap = fact.gap;
        var shown = fact.progress;
        var baseline = fact.baseline;
        if (!script.lowProgress) progress = 1;
        if (script.lowProgress) {
            var floor = 1 - Number(line.badProgress) / 100;
            progress = floor > 0 ? floor * 0.8 : 0;
            elapsed = fact.elapsed || 1;
            var bench = baselineAmount(item, line);
            var storeDaily = bench > 0 ? Math.round(bench * progress * 100) / 100 : 0;
            due = money(storeDaily * elapsed);
            actual = due;
            gap = remainingOf(item && item.amount, actual);
            shown = '¥' + money(storeDaily);
            baseline = baselineText(item, line, bench);
        }
        var sampleExtra = {
            arrearsDays: script.lowProgress ? 0 : fact.arrearsDays,
            arrearsAmount: script.lowProgress ? 0 : fact.arrears,
            hasGuarantor: hasGuarantor(item),
            item: item
        };
        var grade = gradeOf(script.streak, progress, elapsed, line, sampleExtra);
        return {
            name: script.name,
            item: item,
            bizLine: bizLineOf(item),
            streak: script.streak,
            due: due,
            actual: actual,
            gap: gap,
            progress: shown,
            baseline: baseline,
            progressRate: progress,
            grade: grade,
            alert: alertText(grade, item && item.storeName, item && item.code, script.streak, gap, progress, elapsed, line, sampleExtra)
        };
    }

    function scenarios() {
        return SAMPLE_SCRIPTS.map(function (script) { return scenario(script); });
    }

    function alertText(grade, storeName, code, streak, gap, daily, elapsed, cfg, extra) {
        if (grade === '正常') return '';
        var who = (storeName || '该门店') + ' ' + (code || '');
        var reason = driverText(grade, streak, daily, elapsed, cfg, extra);
        return who + ' ' + reason + '，剩余付款额 ¥' + gap + '。' + alertSentence(grade, cfg);
    }

    function rules(cfg) {
        var rule = cfg || readConfig();
        var mode = baselineModeText(rule);
        function arrearsText(days, join, amount) {
            return '连续欠款达到 ' + days + ' 天，' + joinMode(join) + '欠款达到 ' + money(amount) + ' 元';
        }
        return [
            { grade: '正常', rule: '未达到关注的条件', alert: '不提醒' },
            {
                grade: '关注',
                rule: '连续未付款达到 ' + rule.watchStreak + ' 天，或日均付款比' + mode + '低 ' + rule.watchProgress + '%，或' + arrearsText(rule.watchArrearsDays, rule.watchArrearsJoin, rule.watchArrearsAmount) + '。任一信号命中即记入',
                alert: rule.watchAlert
            },
            {
                grade: '预警',
                rule: '连续未付款达到 ' + rule.warnStreak + ' 天，或' + arrearsText(rule.warnArrearsDays, rule.warnArrearsJoin, rule.warnArrearsAmount) + '，可单独进入。日均付款比' + mode + '低 ' + rule.warnProgress + '% 时，须同时有未付款或欠款，并观察满 ' + rule.warnObserveDays + ' 天。日均单独低于异常线时最高记预警，同样观察满 ' + rule.warnObserveDays + ' 天',
                alert: rule.warnAlert
            },
            {
                grade: '异常',
                rule: '连续未付款达到 ' + rule.badStreak + ' 天可单独进入。' + arrearsText(rule.badArrearsDays, rule.badArrearsJoin, rule.badArrearsAmount) + '。日均付款比' + mode + '低 ' + rule.badProgress + '% 时，须同时有未付款或欠款，并观察满 ' + rule.badObserveDays + ' 天',
                alert: rule.badAlert
            }
        ];
    }

    function trialRows(cfg) {
        var rule = cfg || readConfig();
        return SAMPLE_SCRIPTS.map(function (script) {
            var row = scenario(script, rule);
            return {
                name: script.name,
                streak: row.streak,
                progress: row.progress,
                grade: row.grade,
                alert: row.grade === '正常' ? '不提醒' : alertSentence(row.grade, rule)
            };
        });
    }

    function handles() {
        try {
            var raw = global.localStorage && global.localStorage.getItem(HANDLE_KEY);
            var saved = raw ? JSON.parse(raw) : {};
            return saved && typeof saved === 'object' ? saved : {};
        } catch (err) {
            return {};
        }
    }

    function handleStatus(status) {
        if (STATUS_ALIAS[status]) status = STATUS_ALIAS[status];
        return HANDLE_STATUSES.indexOf(status) >= 0 ? status : '待处置';
    }

    function ticketOf(raw) {
        raw = raw || {};
        return {
            no: raw.no || '',
            status: handleStatus(raw.status),
            note: raw.note || '',
            measure: raw.measure || '',
            result: raw.result || '',
            handler: raw.handler || '',
            pauseNew: !!raw.pauseNew,
            at: raw.at || '',
            grade: raw.grade || '',
            streak: raw.streak == null ? '' : raw.streak,
            gap: raw.gap == null ? '' : raw.gap
        };
    }

    /* 工单按付款单记。本机提交过的用本机记录；没有提交过的，用原型里预置的历史。 */
    function handleHistory(id) {
        return readHandleHistory(id);
    }

    function readHandleHistory(id) {
        var saved = handles()[id];
        if (Array.isArray(saved)) return saved.map(ticketOf);
        if (saved && saved.status) return [ticketOf(saved)];
        var demo = DEMO_HANDLES[id];
        return demo ? demo.map(ticketOf) : [];
    }

    function ticketDay(at) {
        if (!at) return '';
        var parsed = new Date(at);
        if (!isNaN(parsed.getTime())) {
            function p(n) { return n < 10 ? '0' + n : String(n); }
            return parsed.getFullYear() + '-' + p(parsed.getMonth() + 1) + '-' + p(parsed.getDate());
        }
        return String(at).slice(0, 10);
    }

    function paymentHandleId(demandCode) {
        return demandCode ? ('ledger:' + demandCode) : '';
    }

    function overlayItem(row) {
        var gua = global.RbtGuaranteePay;
        if (!row || !gua || typeof gua.payDemandItem !== 'function') return null;
        return gua.payDemandItem(row.ledger || row.demandCode) || null;
    }

    function demandItemOf(row) {
        var dataApi = global.RbtDemandData;
        var item = dataApi && dataApi.get ? dataApi.get(row && row.demandCode) : null;
        return item || overlayItem(row);
    }

    /* 当前这一段连续同一等级的开始日。等级升高或降低，或中间回到过正常，都从新的一段算。 */
    function currentGradeSince(item, grade) {
        if (!item || !grade || grade === '正常' || grade === '—') return '';
        var episodes = alertHistory(item);
        var current = episodes.length ? episodes[0] : null;
        if (!current || current.grade !== grade) return '';
        return current.start || '';
    }

    /* 第一次离开正常的日期。之后等级怎么变，包括回到正常再进入，都不改这一天。 */
    function firstRiskHit(item) {
        var episodes = alertHistory(item);
        if (!episodes.length) return '';
        var earliest = episodes[episodes.length - 1];
        return (earliest && earliest.start) || '';
    }

    function tailDates(dates, count, end) {
        if (!(count > 0)) return [];
        if (dates.length >= count) return dates.slice(dates.length - count);
        var list = [];
        var cursor = dates.length ? dates[dates.length - 1] : end;
        if (!cursor) return [];
        var i;
        for (i = 0; i < count; i++) {
            list.unshift(cursor);
            cursor = shiftIso(cursor, -1);
            if (!cursor) break;
        }
        return list;
    }

    /* 逐日回放。正常断开当前这一档，不改首次命中日。 */
    function replayMarks(points) {
        var since = '';
        var firstHit = '';
        var current = '';
        (points || []).forEach(function (point) {
            var grade = point && point.grade;
            if (!grade || grade === '正常' || grade === '—') {
                current = '';
                return;
            }
            if (!firstHit) firstHit = point.date;
            if (grade !== current) {
                since = point.date;
                current = grade;
            }
        });
        return { gradeSince: since, firstHit: firstHit };
    }

    /* 样例不回写每日付款。连续未付款落在该需求最近的营业日上逐日回放，命中当前等级的第一天就是本档开始日。 */
    function sampleGradeSpan(item, script) {
        var daily = global.RbtDailyFulfill;
        var days = item && daily && typeof daily.daysOf === 'function' ? daily.daysOf(item) : [];
        var dates = watchDates(item, days);
        var end = dates.length ? dates[dates.length - 1] : observeEnd(item);
        var line = productRule(item);
        if (script && script.lowProgress) {
            var floor = 1 - Number(line.badProgress) / 100;
            var progress = floor > 0 ? floor * 0.8 : 0;
            var anchors = dates.length ? dates : (end ? [end] : []);
            return replayMarks(anchors.map(function (date, index) {
                return { date: date, grade: gradeOf(0, progress, Math.max(index + 1, 1), line, { hasGuarantor: hasGuarantor(item) }) };
            }));
        }
        var streak = Number(script && script.streak) || 0;
        var anchors = tailDates(dates, streak, end);
        return replayMarks(anchors.map(function (date, index) {
            return { date: date, grade: gradeOf(index + 1, 1, Math.max(dates.length, index + 1), line, { hasGuarantor: hasGuarantor(item) }) };
        }));
    }

    /* 工单只对提交时的那一档等级生效。这一档还没有工单时，状态是待处置。旧工单留在历史里。 */
    function handleOf(id, grade, since) {
        var list = handleHistory(id);
        var useEpisode = arguments.length >= 3;
        var matched = list.filter(function (ticket) {
            if (!grade || ticket.grade !== grade) return false;
            if (!useEpisode) return true;
            var day = ticketDay(ticket.at);
            return !!since && !!day && day >= since;
        });
        if (!matched.length) return ticketOf({ status: '待处置' });
        return matched[matched.length - 1];
    }

    function saveHandle(id, patch) {
        if (!id) return null;
        var all = handles();
        var list = readHandleHistory(id);
        var now = new Date();
        function p(n, width) {
            var text = String(n);
            while (text.length < (width || 2)) text = '0' + text;
            return text;
        }
        var no = 'GD' + now.getFullYear() + p(now.getMonth() + 1) + p(now.getDate()) + p(now.getHours()) + p(now.getMinutes()) + p(now.getSeconds());
        var ticket = ticketOf({
            no: no,
            status: patch && patch.status,
            note: patch && patch.note ? String(patch.note).trim() : '',
            measure: patch && patch.measure ? String(patch.measure).trim() : '',
            result: patch && patch.result ? String(patch.result).trim() : '',
            handler: patch && patch.handler ? String(patch.handler).trim() : '',
            pauseNew: !!(patch && patch.pauseNew),
            at: now.toISOString(),
            grade: patch && patch.grade ? String(patch.grade) : '',
            streak: patch && patch.streak != null ? patch.streak : '',
            gap: patch && patch.gap != null ? String(patch.gap) : ''
        });
        ticket.no = no;
        list.push(ticket);
        all[id] = list;
        global.localStorage.setItem(HANDLE_KEY, JSON.stringify(all));
        return ticket;
    }

    /* 付款单上的历史预警：按每日付款逐日回放。连续几天同一等级并成一段，等级变了或回到正常就断开。 */
    function alertHistory(item) {
        var demo = global.RbtDemoTables;
        /* 担保演示单按当前日账回放，代偿计入日均并打断连续未付款，日均和等级跟付款详情同一口径。 */
        if (!(item && item.guaranteeOverlay) && demo && typeof demo.alertHistoryOf === 'function') {
            return demo.alertHistoryOf(item && (item.code || item.demandCode));
        }
        var daily = global.RbtDailyFulfill;
        var rows = daily && typeof daily.daysOf === 'function' ? daily.daysOf(item) : [];
        var dates = watchDates(item, rows);
        var base = receivableOf(item);
        var total = item && item.amount;
        var episodes = [];
        var current = null;
        dates.forEach(function (date) {
            var fact = assessDays(rows, base, total, item, date);
            var grade = fact.grade || '正常';
            if (grade === '正常') {
                current = null;
                return;
            }
            if (current && current.grade === grade) {
                current.end = date;
                current.streak = fact.streak;
                current.progress = fact.progress;
                current.gap = fact.gap;
                return;
            }
            current = {
                start: date,
                end: date,
                grade: grade,
                streak: fact.streak,
                progress: fact.progress,
                gap: fact.gap
            };
            episodes.push(current);
        });
        return episodes.reverse();
    }

    function latestDate(item) {
        var daily = global.RbtDailyFulfill;
        var days = item && daily && typeof daily.daysOf === 'function' ? daily.daysOf(item) : [];
        if (!days.length) return '—';
        return days[days.length - 1].date || '—';
    }

    function sampleRows() {
        var demands = activeDemands();
        return SAMPLE_SCRIPTS.map(function (script, index) {
            var row = scenario(script);
            var item = row.item || demands[script.demandIndex] || demands[0] || null;
            var id = 'sample:' + (item && item.code ? item.code : 'none') + ':' + index;
            var handleId = paymentHandleId(item && item.code);
            var span = sampleGradeSpan(item, script);
            var handle = handleOf(handleId, row.grade, span.gradeSince);
            var history = handleHistory(handleId);
            return {
                id: id,
                storeName: item && item.storeName ? item.storeName : '—',
                storeCode: item && item.storeCode ? item.storeCode : '',
                bizLine: row.bizLine || '',
                demandCode: item && item.code ? item.code : '',
                streak: row.streak,
                due: row.due,
                actual: row.actual,
                gap: row.gap,
                progress: row.progress,
                baseline: row.baseline,
                grade: row.grade,
                lastMiss: row.streak ? latestDate(item) : '—',
                gradeSince: span.gradeSince,
                firstHit: span.firstHit,
                alert: row.alert,
                source: '持续未付款样例',
                scene: script.name,
                handleId: handleId,
                handleStatus: handle.status,
                handleNote: handle.note,
                handleMeasure: handle.measure,
                handleResult: handle.result,
                handleHandler: handle.handler,
                handlePause: handle.pauseNew,
                handleAt: handle.at,
                handleCount: history.length
            };
        }).filter(function (row) { return row.grade !== '正常'; });
    }

    function ledgerRows() {
        return liveRows().filter(function (row) { return row.grade !== '正常'; }).map(function (row) {
            var id = paymentHandleId(row.demandCode);
            var item = demandItemOf(row);
            var handle = handleOf(id, row.grade, currentGradeSince(item, row.grade));
            var history = handleHistory(id);
            return {
                id: id,
                storeName: row.storeName,
                storeCode: row.storeCode,
                bizLine: row.bizLine || '',
                demandCode: row.demandCode,
                ledger: row.ledger || '',
                guaranteeOverlay: !!row.guaranteeOverlay,
                streak: row.streak,
                arrears: row.arrears,
                arrearsDays: row.arrearsDays,
                due: row.due,
                actual: row.actual,
                gap: row.gap,
                progress: row.progress,
                baseline: row.baseline,
                grade: row.grade,
                lastMiss: row.lastMiss,
                gradeSince: currentGradeSince(item || overlayItem(row), row.grade),
                firstHit: firstRiskHit(item || overlayItem(row)),
                alert: row.alert,
                source: '当前台账',
                scene: '当前台账',
                handleId: id,
                handleStatus: handle.status,
                handleNote: handle.note,
                handleMeasure: handle.measure,
                handleResult: handle.result,
                handleHandler: handle.handler,
                handlePause: handle.pauseNew,
                handleAt: handle.at,
                handleCount: history.length
            };
        });
    }

    function exceptionRows() {
        if (!readConfig().enabled) return [];
        var demo = global.RbtDemoTables;
        if (demo && typeof demo.abnormalRows === 'function') {
            return demo.abnormalRows().map(function (row) {
                var handle = handleOf(row.handleId, row.grade, row.gradeSince);
                var history = handleHistory(row.handleId);
                row.handleStatus = handle.status;
                row.handleNote = handle.note;
                row.handleMeasure = handle.measure;
                row.handleResult = handle.result;
                row.handleHandler = handle.handler;
                row.handlePause = handle.pauseNew;
                row.handleAt = handle.at;
                row.handleCount = history.length;
                return row;
            });
        }
        return ledgerRows().concat(sampleRows());
    }

    function goodsOfProduct(code) {
        var seen = {};
        var amounts = [];
        demandList().forEach(function (item) {
            if (!item || productCodeOf(item) !== code || item.repayMethod !== '比例付') return;
            var goods = amountOf(item.goodsAmount);
            if (!(goods > 0)) return;
            var key = goods.toFixed(2);
            if (seen[key]) return;
            seen[key] = 1;
            amounts.push(goods);
        });
        return amounts;
    }

    /* 配置页展示当前产品的基准日均。只读。动态基准按产品、每个营业日重算。 */
    function baselinePreview(mode, productCode, tiers) {
        var dynamic = mode === 'dynamic';
        var cfg = { baselineMode: dynamic ? 'dynamic' : 'static', durationTiers: tiersOf(tiers) };
        var list = products().filter(function (item) {
            return !productCode || item.code === productCode;
        });
        var rows = [];
        if (dynamic) {
            list.forEach(function (product) {
                var amount = dynamicBaseline(product.code);
                rows.push({
                    cells: [product.name, amount > 0 ? ('¥' + money(amount)) : '—']
                });
            });
            return {
                kind: 'list',
                columns: ['产品', '基准日均'],
                moneyAt: [1],
                tip: '已结款取该产品下 RBF 门店已经到账核销的金额，含手动付款，不含已冻结和在途。营业日按各门店分别计数后相加，同一门店同一天只算 1 天。每个营业日重算一次，不能手改。',
                rows: rows
            };
        }
        list.forEach(function (product) {
            var amounts = goodsOfProduct(product.code);
            if (!amounts.length) amounts = [0];
            amounts.forEach(function (goods) {
                rows.push({
                    lead: [product.name],
                    cells: cfg.durationTiers.map(function (months) {
                        var days = months * 30;
                        var amount = goods > 0 && days > 0 ? Math.round(goods / days * 100) / 100 : 0;
                        return amount > 0 ? ('¥' + money(amount)) : '—';
                    })
                });
            });
        });
        var name = productCode ? productName(productCode) : '';
        return {
            kind: 'matrix',
            lead: ['产品'],
            columns: cfg.durationTiers.map(function (months) { return months + '个月'; }),
            tip: (name ? name + '的' : '') + '静态基准 = 产品金额 ÷（该档预期月数 × 30），不按门店拆。每一档各有一个值，不能手改。',
            rows: rows
        };
    }

    global.RbtRisk = {
        grades: GRADES,
        handleStatuses: HANDLE_STATUSES,
        defaults: defaults,
        readConfig: readConfig,
        issuesOf: issuesOf,
        saveConfig: saveConfig,
        trialRows: trialRows,
        liveRows: liveRows,
        exceptionRows: exceptionRows,
        saveHandle: saveHandle,
        handleHistory: handleHistory,
        alertHistory: alertHistory,
        scenarios: scenarios,
        rules: rules,
        assessDays: assessDays,
        receivableOf: receivableOf,
        bizLineOf: bizLineOf,
        products: products,
        baselineModeText: baselineModeText,
        baselinePreview: baselinePreview
    };
})(window);
