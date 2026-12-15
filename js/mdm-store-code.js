/**
 * 门店编码
 * LF-品牌名首拼-年份后两位月份四位序号，如 LF-HY-26120001（汉言，2026 年 12 月，当月序号 0001）。
 * 入驻审核通过后按品牌生成，一经分配不重复使用，注销后不回收。合同编号以这个编码为底，模板上选择不加后缀，或再加两位序号。
 */
(function (global) {
    var CITY_CODES = {
        上海: 'SHA',
        北京: 'BJS',
        武汉: 'WUH',
        广州: 'CAN',
        深圳: 'SZX',
        成都: 'CTU',
        杭州: 'HGH',
        南京: 'NKG',
        长沙: 'CSX',
        天津: 'TSN',
        重庆: 'CKG',
        南昌: 'KHN',
        沈阳: 'SHE',
        苏州: 'SZH',
        石家庄: 'SJW',
        唐山: 'TVS',
        太原: 'TYN',
        呼和浩特: 'HET',
        大连: 'DLC',
        宁波: 'NGB',
        嘉兴: 'JIX',
        昭通: 'ZAT',
        昆明: 'KMG'
    };

    var MUNICIPALITIES = ['北京', '上海', '天津', '重庆'];
    var SEQ_KEY = 'mdm_store_code_seq_v1';
    var CODE_RE = /^([A-Z]{3})(\d{5})$/;

    /** 旧门店 ID、旧城市码 → 现行门店编码。营业时间、进件等本地缓存按这个对照迁移。 */
    var LEGACY_ALIASES = {
        'ONS-CENTER-01': 'LF-LFGT-26080001',
        ONS307892038169264128: 'LF-HY-26040001',
        ONS303445581201: 'LF-LFTX-26040001',
        ONS303445581202: 'LF-LFST-26040001',
        ONS303445581203: 'LF-LFYX-26040001',
        HGH00002: 'LF-LFGT-26080001',
        HGH00001: 'LF-LFYX-26040001',
        BJS00001: 'LF-HY-26040001',
        TSN00001: 'LF-LFTX-26040001',
        SHA00001: 'LF-LFST-26040001',
        HF8886202608001: 'LF-QT-26080001'
    };

    function pad5(n) {
        var s = String(Math.max(0, parseInt(n, 10) || 0));
        return ('00000' + s).slice(-5);
    }

    function stripAdminSuffix(name) {
        return String(name || '')
            .replace(/市辖区$/g, '')
            .replace(/特别行政区$/g, '')
            .replace(/自治区$/g, '')
            .replace(/省$/g, '')
            .replace(/市$/g, '')
            .trim();
    }

    function compactRegion(path) {
        return String(path || '')
            .replace(/\s*\/\s*/g, '/')
            .trim();
    }

    function extractCityName(regionText) {
        var raw = String(regionText || '').trim();
        if (!raw) return '';
        if (CODE_RE.test(raw.toUpperCase())) return '';
        var parts = compactRegion(raw)
            .split('/')
            .map(function (s) {
                return s.trim();
            })
            .filter(Boolean);
        if (!parts.length) return '';
        var first = stripAdminSuffix(parts[0]);
        if (MUNICIPALITIES.indexOf(first) !== -1) return first;
        if (parts[1] && parts[1] !== '市辖区') return stripAdminSuffix(parts[1]);
        var names = Object.keys(CITY_CODES).sort(function (a, b) {
            return b.length - a.length;
        });
        for (var i = 0; i < names.length; i++) {
            if (raw.indexOf(names[i]) !== -1) return names[i];
        }
        return first;
    }

    function cityCodeOf(regionOrCity) {
        var raw = String(regionOrCity || '').trim();
        if (/^[A-Za-z]{3}$/.test(raw)) return raw.toUpperCase();
        var parsed = parseCode(raw);
        if (parsed) return parsed.cityCode;
        var name = extractCityName(raw);
        return (name && CITY_CODES[name]) || '';
    }

    function parseCode(code) {
        var m = String(code || '')
            .trim()
            .toUpperCase()
            .match(CODE_RE);
        if (!m) return null;
        return { cityCode: m[1], seq: parseInt(m[2], 10) };
    }

    function formatCode(cityCode, seq) {
        var cc = String(cityCode || '')
            .trim()
            .toUpperCase();
        if (!/^[A-Z]{3}$/.test(cc)) return '';
        return cc + pad5(seq);
    }

    function readSeqMap() {
        try {
            var raw = localStorage.getItem(SEQ_KEY);
            var data = raw ? JSON.parse(raw) : {};
            return data && typeof data === 'object' ? data : {};
        } catch (e) {
            return {};
        }
    }

    function writeSeqMap(map) {
        try {
            localStorage.setItem(SEQ_KEY, JSON.stringify(map || {}));
        } catch (e) {}
    }

    function collectExistingCodes(excludeCode) {
        var skip = String(excludeCode || '').trim().toUpperCase();
        var codes = [];
        var tbody = document.getElementById('tableBody');
        if (tbody) {
            tbody.querySelectorAll('tr').forEach(function (tr) {
                var td = tr.querySelector('td');
                var one = td ? String(td.textContent || '').trim() : '';
                if (one && one.toUpperCase() !== skip) codes.push(one);
            });
        }
        return codes;
    }

    function maxSeqForCity(cityCode, excludeCode) {
        var cc = String(cityCode || '')
            .trim()
            .toUpperCase();
        var max = 0;
        collectExistingCodes(excludeCode).forEach(function (code) {
            var p = parseCode(code);
            if (p && p.cityCode === cc && p.seq > max) max = p.seq;
        });
        var stored = parseInt(readSeqMap()[cc], 10) || 0;
        if (stored > max) max = stored;
        return max;
    }

    var BRAND_INITIAL = {
        冷: 'L', 丰: 'F', 锅: 'G', 贴: 'T',
        莉: 'L', 姐: 'J', 家: 'J', 乌: 'W', 鸡: 'J', 米: 'M', 线: 'X',
        食: 'S', 堂: 'T', 大: 'D', 钵: 'B', 刘: 'L',
        汉: 'H', 言: 'Y', 特: 'T', 选: 'X', 优: 'Y',
        其: 'Q', 他: 'T', 集: 'J', 团: 'T', 内: 'N', 部: 'B'
    };
    var NEW_CODE_RE = /^LF-([A-Z]+)-(\d{4})(\d{4})$/;

    function brandInitials(name) {
        var text = String(name || '').trim();
        var letters = '';
        var i;
        var ch;
        for (i = 0; i < text.length; i++) {
            ch = text.charAt(i);
            if (/[A-Za-z]/.test(ch)) letters += ch.toUpperCase();
            else if (BRAND_INITIAL[ch]) letters += BRAND_INITIAL[ch];
        }
        return letters.slice(0, 8);
    }

    function yearMonth(when) {
        var date = when instanceof Date ? when : new Date(when || Date.now());
        if (isNaN(date.getTime())) date = new Date();
        return String(date.getFullYear()).slice(-2) + ('0' + (date.getMonth() + 1)).slice(-2);
    }

    function formatStoreCode(initials, ym, seq) {
        var mark = String(initials || '').toUpperCase();
        var month = String(ym || '');
        if (!/^[A-Z]{1,8}$/.test(mark) || !/^\d{4}$/.test(month)) return '';
        return 'LF-' + mark + '-' + month + ('0000' + String(Math.max(1, parseInt(seq, 10) || 1))).slice(-4);
    }

    function maxNewSeq(initials, ym) {
        var mark = String(initials || '').toUpperCase();
        var month = String(ym || '');
        var max = parseInt(readSeqMap()[mark + ':' + month], 10) || 0;
        collectExistingCodes('').forEach(function (code) {
            var matched = String(code || '').trim().toUpperCase().match(NEW_CODE_RE);
            if (!matched || matched[1] !== mark || matched[2] !== month) return;
            var seq = parseInt(matched[3], 10) || 0;
            if (seq > max) max = seq;
        });
        return max;
    }

    function peekNextCode(brandName, when) {
        var initials = brandInitials(brandName);
        if (!initials) return '';
        var ym = yearMonth(when);
        return formatStoreCode(initials, ym, maxNewSeq(initials, ym) + 1);
    }

    function allocateNextCode(brandName, when) {
        var initials = brandInitials(brandName);
        if (!initials) return '';
        var ym = yearMonth(when);
        var next = maxNewSeq(initials, ym) + 1;
        var map = readSeqMap();
        map[initials + ':' + ym] = next;
        writeSeqMap(map);
        return formatStoreCode(initials, ym, next);
    }

    function migrateMapKeys(map) {
        if (!map || typeof map !== 'object') return false;
        var changed = false;
        Object.keys(LEGACY_ALIASES).forEach(function (oldId) {
            var newId = LEGACY_ALIASES[oldId];
            if (map[oldId] != null && map[newId] == null) {
                map[newId] = map[oldId];
                changed = true;
            }
        });
        return changed;
    }

    global.MdmStoreCode = {
        CITY_CODES: CITY_CODES,
        LEGACY_ALIASES: LEGACY_ALIASES,
        compactRegion: compactRegion,
        extractCityName: extractCityName,
        cityCodeOf: cityCodeOf,
        parseCode: parseCode,
        formatCode: formatCode,
        brandInitials: brandInitials,
        peekNextCode: peekNextCode,
        allocateNextCode: allocateNextCode,
        migrateMapKeys: migrateMapKeys
    };
})(window);
