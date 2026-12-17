/**
 * 资源中心档案 — 右侧滑出详情抽屉 + 多页签（对齐 vendor store-archive-ui / resource-archive-ui）
 */
(function () {
    var SUPPLIER_INBOUND_WAREHOUSE_BIND_KEY = 'mdm_supplier_inbound_warehouse_bindings_v1';
    var SUPPLIER_RECEIVE_ADDR_KEY = 'mdm_supplier_receive_addr_v1';
    /**
     * 门店/供应商汇付商户绑定（多商户）
     * pack: { merchants:[{merchantNo,source,isDefault,...}], defaultMerchantNo }
     * 一商户号可绑多个实体；一实体可绑多个商户号
     */
    var HUIFU_MERCHANT_BIND_KEY = 'mdm_huifu_merchant_bind_v2';
    /** 演示：商户账户余额/在途（切换默认时基于「当前默认商户」校验） */
    var HUIFU_MERCHANT_FUNDS_DEMO = {
        'LF-QT-26080001': { balance: 1280.5, inTransit: 200 },
        HF20260424001: { balance: 0, inTransit: 0 },
        HF20260423002: { balance: 56.8, inTransit: 0 }
    };
    var SUPPLIER_PAYMENT_AGREEMENT = {
        type: '挂网协议',
        name: '斗拱平台综合支付服务协议',
        url: 'https://cloudpnrcdn.oss-cn-shanghai.aliyuncs.com/opps/api/prod/download_file/PaymentServiceAgreement.htm'
    };
    /** 演示用汇付商户目录（输入商户号后回显：商户信息 + 结算/开户许可信息） */
    var HUIFU_MERCHANT_DEMO_DIR = {
        'LF-QT-26080001': {
            merchantNo: 'LF-QT-26080001',
            merchantName: '冷丰演示商户（总部）',
            shortName: '冷丰演示',
            legalName: '张演示',
            licenseCode: '91310000MA1FLDEMO',
            contactMobile: '138****8001',
            status: '进件成功',
            channel: '汇付天下',
            openLicenseNo: 'J310000ABCDEF001',
            openLicensePic: true,
            accountName: '冷丰演示商户（总部）',
            cardNo: '6222021001123456789',
            bankName: '中国工商银行',
            bankBranch: '中国工商银行上海张江支行'
        },
        HF20260424001: {
            merchantNo: 'HF20260424001',
            merchantName: '小牛供应链支付主体',
            shortName: '小牛支付',
            legalName: '牛强',
            licenseCode: '91320594MA1KXN001X',
            contactMobile: '159****7788',
            status: '进件成功',
            channel: '汇付天下',
            openLicenseNo: 'J320594ABCDEF002',
            openLicensePic: true,
            accountName: '小牛供应链有限公司',
            cardNo: '6225880210001234567',
            bankName: '招商银行',
            bankBranch: '招商银行苏州工业园支行'
        },
        HF20260423002: {
            merchantNo: 'HF20260423002',
            merchantName: '五角场体验店主体',
            shortName: '五角场店',
            legalName: '孙丽',
            licenseCode: '91310110MA1STORE02',
            contactMobile: '188****7765',
            status: '进件成功',
            channel: '汇付天下',
            openLicenseNo: 'J310110ABCDEF003',
            openLicensePic: true,
            accountName: '五角场体验店',
            cardNo: '6217001210009876543',
            bankName: '中国建设银行',
            bankBranch: '中国建设银行上海五角场支行'
        }
    };
    function el(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null && text !== '') n.textContent = text;
        return n;
    }

    function mkBtn(label, primary, outlinePrimary) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'erp-btn' + (primary ? ' erp-btn--primary' : '');
        if (outlinePrimary) b.classList.add('erp-btn--outline-primary');
        b.textContent = label;
        return b;
    }

    function empty(host) {
        while (host && host.firstChild) host.removeChild(host.firstChild);
    }

    /** 温馨提示确认弹框（对齐档案/商品列表二次确认） */
    function closeWarmConfirmModal() {
        document.querySelectorAll('[data-archive-warm-confirm="1"]').forEach(function (n) {
            n.remove();
        });
    }

    function openWarmConfirmModal(message, onConfirm, opts) {
        opts = opts || {};
        closeWarmConfirmModal();
        /* 须高于门店详情抽屉（store-drawer 2050/2060），否则弹框会被抽屉遮住 */
        var backdrop = el(
            'div',
            'erp-modal-backdrop erp-modal-backdrop--over-drawer mdm-people-warm-confirm-backdrop'
        );
        backdrop.setAttribute('data-archive-warm-confirm', '1');

        var modal = el('div', 'erp-modal erp-modal--confirm');
        var header = el('div', 'erp-modal__header');
        header.appendChild(el('h2', 'erp-modal__title', opts.title || '温馨提示'));
        var acts = el('div', 'erp-modal__header-actions');
        var closeBtn = el('button', 'erp-modal__header-btn');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', '关闭');
        closeBtn.innerHTML = '&times;';
        acts.appendChild(closeBtn);
        header.appendChild(acts);

        var body = el('div', 'erp-modal__body');
        var row = el('div', 'erp-modal-confirm__row');
        row.appendChild(el('div', 'erp-modal-confirm__icon', '!'));
        var msg = el('div', 'erp-modal-confirm__msg');
        String(message || '')
            .split(/\n/)
            .forEach(function (line, i) {
                if (i > 0) msg.appendChild(document.createElement('br'));
                msg.appendChild(document.createTextNode(line));
            });
        row.appendChild(msg);
        body.appendChild(row);

        var footer = el('div', 'erp-modal__footer');
        var cancelBtn = mkBtn(opts.cancelText || '取消', false);
        var okBtn = mkBtn(opts.okText || '确定', true);
        footer.appendChild(cancelBtn);
        footer.appendChild(okBtn);

        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        backdrop.appendChild(modal);

        function shut() {
            closeWarmConfirmModal();
        }
        backdrop.addEventListener('click', function (ev) {
            if (ev.target === backdrop) shut();
        });
        closeBtn.addEventListener('click', shut);
        cancelBtn.addEventListener('click', shut);
        okBtn.addEventListener('click', function () {
            shut();
            if (typeof onConfirm === 'function') onConfirm();
        });
        document.body.appendChild(backdrop);
    }

    function huifuBindEntityKey(kind, entityId) {
        return String(kind || '') + ':' + String(entityId || '').trim();
    }

    function writeHuifuMerchantBindMap(map) {
        try {
            localStorage.setItem(HUIFU_MERCHANT_BIND_KEY, JSON.stringify(map || {}));
        } catch (e) {}
    }

    function readHuifuMerchantBindMap() {
        var map = readJsonStore(HUIFU_MERCHANT_BIND_KEY);
        /* 兼容 v1 单商户结构 */
        if (!map || !Object.keys(map).length) {
            try {
                var legacy = localStorage.getItem('mdm_huifu_merchant_bind_v1');
                if (legacy) {
                    var old = JSON.parse(legacy);
                    if (old && typeof old === 'object') map = old;
                }
            } catch (e) {}
        }
        return map && typeof map === 'object' ? map : {};
    }

    function normalizeHuifuMerchantItem(raw, forceDefault) {
        var m = raw || {};
        var no = String(m.merchantNo || '').trim();
        if (!no) return null;
        return {
            merchantNo: no,
            merchantName: m.merchantName || '',
            shortName: m.shortName || '',
            legalName: m.legalName || '',
            licenseCode: m.licenseCode || '',
            contactMobile: m.contactMobile || '',
            status: m.status || '',
            channel: m.channel || '汇付天下',
            openLicenseNo: m.openLicenseNo || '',
            openLicensePic: !!m.openLicensePic,
            accountName: m.accountName || '',
            cardNo: m.cardNo || '',
            bankName: m.bankName || '',
            bankBranch: m.bankBranch || '',
            source: m.source === '自主进件' ? '自主进件' : '已有商户号',
            isDefault: forceDefault != null ? !!forceDefault : !!m.isDefault,
            boundAt: m.boundAt || Date.now()
        };
    }

    function normalizeHuifuPack(raw, kind, entityId) {
        var base = {
            kind: kind,
            entityId: String(entityId || ''),
            entityName: '',
            defaultMerchantNo: '',
            merchants: []
        };
        if (!raw || typeof raw !== 'object') return base;
        base.entityName = raw.entityName || '';
        var list = [];
        if (Array.isArray(raw.merchants)) {
            raw.merchants.forEach(function (it) {
                var item = normalizeHuifuMerchantItem(it);
                if (item) list.push(item);
            });
        } else if (raw.merchantNo) {
            /* v1：单商户记录 */
            var one = normalizeHuifuMerchantItem(raw, true);
            if (one) list.push(one);
        }
        var def = String(raw.defaultMerchantNo || '').trim();
        if (!def) {
            var marked = list.find(function (x) {
                return x.isDefault;
            });
            def = marked ? marked.merchantNo : list[0] ? list[0].merchantNo : '';
        }
        list.forEach(function (x) {
            x.isDefault = x.merchantNo === def;
        });
        if (list.length && !list.some(function (x) {
            return x.isDefault;
        })) {
            list[0].isDefault = true;
            def = list[0].merchantNo;
        }
        base.merchants = list;
        base.defaultMerchantNo = def;
        return base;
    }

    function getHuifuMerchantPack(kind, entityId) {
        var key = huifuBindEntityKey(kind, entityId);
        if (!key || key.slice(-1) === ':') return normalizeHuifuPack(null, kind, entityId);
        var map = readHuifuMerchantBindMap();
        return normalizeHuifuPack(map[key], kind, entityId);
    }

    function writeHuifuMerchantPack(kind, entityId, pack) {
        var key = huifuBindEntityKey(kind, entityId);
        if (!key || key.slice(-1) === ':') return false;
        var map = readHuifuMerchantBindMap();
        var normalized = normalizeHuifuPack(pack, kind, entityId);
        if (!normalized.merchants.length) {
            delete map[key];
        } else {
            map[key] = normalized;
        }
        writeHuifuMerchantBindMap(map);
        return true;
    }

    function listHuifuMerchants(kind, entityId) {
        return getHuifuMerchantPack(kind, entityId).merchants.slice();
    }

    /** 当前默认商户（兼容旧 getHuifuMerchantBind 调用） */
    function getHuifuMerchantBind(kind, entityId) {
        var pack = getHuifuMerchantPack(kind, entityId);
        if (!pack.merchants.length) return null;
        var def = pack.merchants.find(function (m) {
            return m.isDefault;
        });
        return def || pack.merchants[0] || null;
    }

    function getHuifuMerchantFunds(merchantNo) {
        var no = String(merchantNo || '')
            .trim()
            .toUpperCase();
        if (HUIFU_MERCHANT_FUNDS_DEMO[no]) {
            return {
                balance: Number(HUIFU_MERCHANT_FUNDS_DEMO[no].balance) || 0,
                inTransit: Number(HUIFU_MERCHANT_FUNDS_DEMO[no].inTransit) || 0
            };
        }
        /* 合成号：尾号偶数有余额，奇数有在途，便于演示拦截 */
        var n = Math.abs(hashStr(no));
        var balance = n % 2 === 0 ? Number(((n % 900) + 10) / 10) : 0;
        var inTransit = n % 2 === 1 ? Number(((n % 500) + 5) / 10) : 0;
        return { balance: balance, inTransit: inTransit };
    }

    function formatHuifuMoney(n) {
        var v = Number(n) || 0;
        return '¥' + v.toFixed(2);
    }

    /**
     * 切换默认：校验「当前默认（老账户）」是否有余额/在途
     * @returns {{ ok:boolean, message?:string }}
     */
    function canSwitchHuifuDefault(kind, entityId, nextMerchantNo) {
        var pack = getHuifuMerchantPack(kind, entityId);
        var next = String(nextMerchantNo || '').trim();
        if (!next) return { ok: false, message: '商户号无效' };
        var cur = pack.merchants.find(function (m) {
            return m.isDefault;
        });
        if (!cur || cur.merchantNo === next) return { ok: true };
        var funds = getHuifuMerchantFunds(cur.merchantNo);
        if (funds.balance > 0 || funds.inTransit > 0) {
            var parts = [];
            if (funds.balance > 0) parts.push('账户余额 ' + formatHuifuMoney(funds.balance));
            if (funds.inTransit > 0) parts.push('在途资金 ' + formatHuifuMoney(funds.inTransit));
            return {
                ok: false,
                message:
                    '当前默认商户「' +
                    cur.merchantNo +
                    '」存在' +
                    parts.join('、') +
                    '，暂不支持切换默认商户'
            };
        }
        return { ok: true };
    }

    function upsertHuifuMerchant(kind, entityId, merchant, entityName) {
        var m = normalizeHuifuMerchantItem(merchant);
        if (!m) return { ok: false, message: '商户号无效' };
        var pack = getHuifuMerchantPack(kind, entityId);
        pack.entityName = String(entityName || pack.entityName || '');
        var hit = pack.merchants.find(function (x) {
            return x.merchantNo === m.merchantNo;
        });
        if (hit) {
            Object.keys(m).forEach(function (k) {
                if (k === 'isDefault' || k === 'boundAt') return;
                if (m[k] !== '' && m[k] != null) hit[k] = m[k];
            });
        } else {
            m.isDefault = pack.merchants.length === 0;
            pack.merchants.push(m);
            if (m.isDefault) pack.defaultMerchantNo = m.merchantNo;
        }
        writeHuifuMerchantPack(kind, entityId, pack);
        return { ok: true };
    }

    function setDefaultHuifuMerchant(kind, entityId, merchantNo, seedMerchant) {
        var target = String(merchantNo || '').trim();
        if (!target || target === '—') return { ok: false, message: '商户号无效' };
        var pack = getHuifuMerchantPack(kind, entityId);
        var hit = pack.merchants.find(function (m) {
            return m.merchantNo === target;
        });
        if (!hit && seedMerchant) {
            upsertHuifuMerchant(kind, entityId, seedMerchant, pack.entityName);
            pack = getHuifuMerchantPack(kind, entityId);
            hit = pack.merchants.find(function (m) {
                return m.merchantNo === target;
            });
        }
        if (!hit) return { ok: false, message: '未找到该商户号' };
        var check = canSwitchHuifuDefault(kind, entityId, target);
        if (!check.ok) return check;
        pack.defaultMerchantNo = target;
        pack.merchants.forEach(function (m) {
            m.isDefault = m.merchantNo === target;
        });
        writeHuifuMerchantPack(kind, entityId, pack);
        return { ok: true };
    }

    function saveHuifuMerchantBind(kind, entityId, merchant, entityName) {
        var m = normalizeHuifuMerchantItem(
            Object.assign({}, merchant || {}, { source: '已有商户号' })
        );
        if (!m) return { ok: false, message: '商户号无效' };
        var pack = getHuifuMerchantPack(kind, entityId);
        pack.entityName = String(entityName || pack.entityName || '');
        var exists = pack.merchants.some(function (x) {
            return x.merchantNo === m.merchantNo;
        });
        if (exists) return { ok: false, message: '该商户号已绑定' };
        m.isDefault = pack.merchants.length === 0;
        pack.merchants.push(m);
        if (m.isDefault) pack.defaultMerchantNo = m.merchantNo;
        writeHuifuMerchantPack(kind, entityId, pack);
        return { ok: true, merchant: m };
    }

    function removeHuifuMerchantBind(kind, entityId, merchantNo) {
        var pack = getHuifuMerchantPack(kind, entityId);
        var no = String(merchantNo || '').trim();
        if (!no) {
            /* 兼容旧调用：不传号则清空 */
            writeHuifuMerchantPack(kind, entityId, { merchants: [] });
            return;
        }
        var next = pack.merchants.filter(function (m) {
            return m.merchantNo !== no;
        });
        var removedDefault = pack.defaultMerchantNo === no;
        pack.merchants = next;
        if (removedDefault) {
            pack.defaultMerchantNo = next[0] ? next[0].merchantNo : '';
        }
        pack.merchants.forEach(function (m) {
            m.isDefault = m.merchantNo === pack.defaultMerchantNo;
        });
        writeHuifuMerchantPack(kind, entityId, pack);
    }

    /** 按汇付商户号查询（演示：目录命中或合法号合成） */
    function lookupHuifuMerchantByNo(merchantNo) {
        var no = String(merchantNo || '')
            .trim()
            .toUpperCase()
            .replace(/\s+/g, '');
        if (!no) return null;
        if (HUIFU_MERCHANT_DEMO_DIR[no]) {
            return Object.assign({}, HUIFU_MERCHANT_DEMO_DIR[no]);
        }
        var keys = Object.keys(HUIFU_MERCHANT_DEMO_DIR);
        var i;
        for (i = 0; i < keys.length; i++) {
            if (keys[i].toUpperCase() === no) {
                return Object.assign({}, HUIFU_MERCHANT_DEMO_DIR[keys[i]]);
            }
        }
        if (!/^HF[A-Z0-9_-]{4,}$/i.test(no)) return null;
        var tail = no.slice(-4);
        var seed = Math.abs(hashStr(no));
        return {
            merchantNo: no,
            merchantName: '汇付商户·' + tail,
            shortName: '商户' + tail,
            legalName: '法人' + tail,
            licenseCode: '91' + String(seed % 1e13).padStart(13, '0'),
            contactMobile:
                '1' +
                String(Math.abs(hashStr(no + 'm')) % 1e10)
                    .padStart(10, '0')
                    .replace(/^(\d{3})\d{4}/, '$1****'),
            status: '进件成功',
            channel: '汇付天下',
            openLicenseNo: 'J' + String(seed % 1e12).padStart(12, '0'),
            openLicensePic: true,
            accountName: '汇付商户·' + tail,
            cardNo: '6222' + String(seed % 1e15).padStart(15, '0'),
            bankName: '中国建设银行',
            bankBranch: '中国建设银行股份有限公司演示支行'
        };
    }

    function isArchiveOnboardSuccess(status) {
        var s = String(status || '').trim();
        return s === '进件成功' || s === '已进件' || s === '审核成功';
    }

    function maskHuifuCardNo(no) {
        var s = String(no || '').replace(/\s+/g, '');
        if (!s || s === '—') return '—';
        if (s.length <= 8) return s;
        return s.slice(0, 4) + ' **** **** ' + s.slice(-4);
    }

    function appendHuifuBindInfoGrid(host, title, pairs) {
        host.appendChild(el('div', 'mdm-huifu-bind__info-title', title));
        var grid = el('div', 'mdm-huifu-bind__info-grid');
        (pairs || []).forEach(function (pair) {
            var cell = el('div', 'mdm-huifu-bind__info-cell');
            cell.appendChild(el('div', 'mdm-huifu-bind__info-k', pair[0]));
            cell.appendChild(el('div', 'mdm-huifu-bind__info-v', pair[1] != null && pair[1] !== '' ? pair[1] : '—'));
            grid.appendChild(cell);
        });
        host.appendChild(grid);
    }

    function hashStr(s) {
        var h = 0;
        var str = String(s || '');
        var i;
        for (i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
        return h;
    }

    function closeHuifuBindModal() {
        document.querySelectorAll('[data-archive-huifu-bind="1"]').forEach(function (n) {
            n.remove();
        });
    }

    /**
     * 绑定汇付商户号弹框
     * @param {{ kind:string, entityId:string, entityName:string, onBound:Function }} opts
     */
    function openHuifuMerchantBindModal(opts) {
        opts = opts || {};
        closeHuifuBindModal();
        var backdrop = el(
            'div',
            'erp-modal-backdrop erp-modal-backdrop--over-drawer'
        );
        backdrop.setAttribute('data-archive-huifu-bind', '1');

        var modal = el('div', 'erp-modal erp-modal--huifu-bind');
        var header = el('div', 'erp-modal__header');
        header.appendChild(el('h2', 'erp-modal__title', '绑定商户号'));
        var acts = el('div', 'erp-modal__header-actions');
        var closeBtn = el('button', 'erp-modal__header-btn');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', '关闭');
        closeBtn.innerHTML = '&times;';
        acts.appendChild(closeBtn);
        header.appendChild(acts);

        var body = el('div', 'erp-modal__body');

        var row = el('div', 'mdm-huifu-bind__row');
        row.appendChild(el('div', 'mdm-huifu-bind__label', '汇付商户号'));
        var ctrl = el('div', 'mdm-huifu-bind__control');
        var input = el('input', 'erp-input');
        input.type = 'text';
        input.placeholder = '请输入汇付商户号';
        input.autocomplete = 'off';
        ctrl.appendChild(input);
        row.appendChild(ctrl);
        body.appendChild(row);

        var infoHost = el('div', 'mdm-huifu-bind__info');
        infoHost.hidden = true;
        body.appendChild(infoHost);

        var errEl = el('div', 'mdm-huifu-bind__err');
        errEl.hidden = true;
        body.appendChild(errEl);

        var footer = el('div', 'erp-modal__footer');
        var cancelBtn = mkBtn('取消', false);
        var okBtn = mkBtn('确认关联', true);
        okBtn.disabled = true;
        footer.appendChild(cancelBtn);
        footer.appendChild(okBtn);

        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        backdrop.appendChild(modal);

        var currentMerchant = null;
        var lookupTimer = null;

        function shut() {
            closeHuifuBindModal();
        }

        function setErr(msg) {
            if (!msg) {
                errEl.hidden = true;
                errEl.textContent = '';
                return;
            }
            errEl.hidden = false;
            errEl.textContent = msg;
        }

        function renderMerchantInfo(m) {
            empty(infoHost);
            if (!m) {
                infoHost.hidden = true;
                return;
            }
            infoHost.hidden = false;
            appendHuifuBindInfoGrid(infoHost, '商户信息', [
                ['汇付商户号', m.merchantNo],
                ['商户名称', m.merchantName],
                ['商户简称', m.shortName],
                ['法人姓名', m.legalName],
                ['营业执照号', m.licenseCode],
                ['联系人手机', m.contactMobile],
                ['进件状态', m.status],
                ['支付渠道', m.channel || '汇付天下']
            ]);
            /* 结算信息 = 开户许可相关信息（与统一进件「结算信息」对齐） */
            appendHuifuBindInfoGrid(infoHost, '结算信息', [
                ['开户许可证', m.openLicensePic ? '已上传' : '未上传'],
                ['开户许可证核准号', m.openLicenseNo],
                ['开户名', m.accountName],
                ['银行卡号', maskHuifuCardNo(m.cardNo)],
                ['开户银行', m.bankName],
                ['开户支行', m.bankBranch]
            ]);
        }

        function runLookup() {
            var no = String(input.value || '').trim();
            currentMerchant = null;
            okBtn.disabled = true;
            if (!no) {
                renderMerchantInfo(null);
                setErr('');
                return;
            }
            var found = lookupHuifuMerchantByNo(no);
            if (!found) {
                renderMerchantInfo(null);
                setErr('未查询到该汇付商户号，请核对后重试');
                return;
            }
            setErr('');
            currentMerchant = found;
            renderMerchantInfo(found);
            okBtn.disabled = false;
        }

        function scheduleLookup() {
            if (lookupTimer) clearTimeout(lookupTimer);
            lookupTimer = setTimeout(runLookup, 280);
        }

        backdrop.addEventListener('click', function (ev) {
            if (ev.target === backdrop) shut();
        });
        closeBtn.addEventListener('click', shut);
        cancelBtn.addEventListener('click', shut);
        input.addEventListener('input', scheduleLookup);
        input.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter') {
                ev.preventDefault();
                runLookup();
            }
        });
        okBtn.addEventListener('click', function () {
            if (!currentMerchant) {
                runLookup();
                if (!currentMerchant) {
                    if (typeof showToast === 'function') showToast('请先输入有效的汇付商户号', 'error');
                    return;
                }
            }
            var res = saveHuifuMerchantBind(
                opts.kind,
                opts.entityId,
                currentMerchant,
                opts.entityName
            );
            if (!res || !res.ok) {
                if (typeof showToast === 'function') {
                    showToast((res && res.message) || '绑定失败，请重试', 'error');
                }
                return;
            }
            shut();
            if (typeof showToast === 'function') {
                showToast('已关联汇付商户号 ' + currentMerchant.merchantNo, 'success');
            }
            if (typeof opts.onBound === 'function') opts.onBound(currentMerchant);
        });

        document.body.appendChild(backdrop);
        setTimeout(function () {
            input.focus();
        }, 0);
    }

    /**
     * 进件区操作栏：去进件旁「绑定商户号」（支持继续绑定多商户；解绑/设为默认在列表）
     */
    function mountHuifuBindActions(bar, opts) {
        opts = opts || {};
        var wrap = el('div', 'mdm-huifu-bind-actions');
        bar.appendChild(wrap);

        function refreshField() {
            empty(wrap);
            var bindBtn = mkBtn('绑定商户号', false, true);
            bindBtn.addEventListener('click', function () {
                openHuifuMerchantBindModal({
                    kind: opts.kind,
                    entityId: opts.entityId,
                    entityName: opts.entityName,
                    onBound: function (merchant) {
                        refreshField();
                        if (typeof opts.onChange === 'function') opts.onChange(merchant);
                    }
                });
            });
            wrap.appendChild(bindBtn);
        }
        refreshField();
        return { refresh: refreshField };
    }

    function nz(v) {
        if (v == null || v === '') return '—';
        return String(v);
    }

    function cellPlain(td) {
        if (!td) return '—';
        return td.textContent.replace(/\s+/g, ' ').trim() || '—';
    }

    function cellStatus(td) {
        if (!td) return '—';
        var s = td.querySelector('.status');
        return (s ? s.textContent : td.textContent).trim() || '—';
    }

    function readJsonStore(key) {
        try {
            var raw = localStorage.getItem(key);
            if (!raw) return {};
            var data = JSON.parse(raw);
            return data && typeof data === 'object' ? data : {};
        } catch (e) {
            return {};
        }
    }

    function readSupplierInboundWarehouseBinding(supplierId, supplierName) {
        var id = String(supplierId || '').trim();
        var name = String(supplierName || '').trim();
        var map = readJsonStore(SUPPLIER_INBOUND_WAREHOUSE_BIND_KEY);
        if (!map || typeof map !== 'object') return '—';
        if (id && map['id:' + id]) return String(map['id:' + id] || '').trim() || '—';
        if (name && map['name:' + name]) return String(map['name:' + name] || '').trim() || '—';
        return '—';
    }

    function removeArchiveDrawers() {
        document.querySelectorAll('[data-mdm-archive-drawer]').forEach(function (n) {
            n.remove();
        });
    }

    function sectionTitle(text) {
        return el('div', 'supplier-detail-section-title', text);
    }

    function sectionTitleWithAction(text, actionEl) {
        var head = el('div', 'supplier-detail-section-head');
        head.appendChild(sectionTitle(text));
        if (actionEl) {
            var acts = el('div', 'supplier-detail-section-head__actions');
            acts.appendChild(actionEl);
            head.appendChild(acts);
        }
        return head;
    }

    function blankable(v) {
        var s = String(v == null ? '' : v).trim();
        if (!s || s === '—') return '';
        return s;
    }

    function normalizeReceiveAddress(item, fallbackId) {
        return {
            id: String((item && item.id) || fallbackId || 'addr_' + Date.now()),
            receiverName: blankable(item && item.receiverName),
            receiverPhone: blankable(item && item.receiverPhone),
            region: blankable(item && item.region),
            detailAddress: blankable(item && item.detailAddress),
            isDefault: !!(item && item.isDefault)
        };
    }

    function listStoreReceiveAddresses(store) {
        if (window.MdmReceiveAddressStore) {
            return window.MdmReceiveAddressStore.syncStoreFromArchive({
                id: store && (store.storeId || store.id),
                name: store && store.name,
                contactName: store && store.contact,
                phone: store && store.phone,
                region: store && store.region,
                detailAddress: store && store.address,
                fulfillWarehouse: store && store.fulfillWarehouse
            });
        }
        var name = blankable(store && store.contact) || '—';
        var phone = blankable(store && store.phone) || '—';
        var region = blankable(store && store.region).replace(/\//g, ' / ') || '—';
        var detail = blankable(store && store.address) || '—';
        return [
            {
                id: 'archive_default',
                receiverName: name,
                receiverPhone: phone,
                region: region,
                detailAddress: detail,
                isDefault: true
            }
        ];
    }

    /** 业务侧读取门店默认收货地址（与档案门店地址同步） */
    function getStoreReceiveInfo(storeId, storeFallback) {
        if (window.MdmReceiveAddressStore) {
            return window.MdmReceiveAddressStore.getStoreReceiveInfo(storeId, storeFallback);
        }
        var list = listStoreReceiveAddresses(storeFallback || {});
        var i;
        for (i = 0; i < list.length; i++) {
            if (list[i].isDefault) return list[i];
        }
        return list[0] || {
            receiverName: '',
            receiverPhone: '',
            region: '',
            detailAddress: '',
            isDefault: false
        };
    }

    function supplierReceiveSeed(supplier) {
        return [
            normalizeReceiveAddress(
                {
                    id: 'seed_default',
                    receiverName: blankable(supplier && supplier.contactName) || blankable(supplier && supplier.name),
                    receiverPhone: blankable(supplier && supplier.phone),
                    region: blankable(supplier && supplier.region).replace(/\//g, ' / '),
                    detailAddress: blankable(supplier && supplier.detailAddress),
                    isDefault: true
                },
                'seed_default'
            )
        ];
    }

    function receiveLoad(kind, entityId, entity) {
        if (window.MdmReceiveAddressStore) {
            return window.MdmReceiveAddressStore.load(kind || 'supplier', entityId, entity);
        }
        return loadSupplierReceiveAddresses(entityId, entity);
    }

    function receiveSave(kind, entityId, list) {
        if (window.MdmReceiveAddressStore) {
            window.MdmReceiveAddressStore.save(kind || 'supplier', entityId, list);
            return;
        }
        saveSupplierReceiveAddresses(entityId, list);
    }

    function loadSupplierReceiveAddresses(supplierId, supplier) {
        var id = String(supplierId || '').trim();
        if (window.MdmReceiveAddressStore) {
            return window.MdmReceiveAddressStore.load('supplier', id, supplier);
        }
        var map = readJsonStore(SUPPLIER_RECEIVE_ADDR_KEY);
        if (id && Object.prototype.hasOwnProperty.call(map, id)) {
            var list = map[id];
            if (!Array.isArray(list)) return [];
            return list.map(function (it, idx) {
                return normalizeReceiveAddress(it, 'addr_' + idx);
            });
        }
        return supplierReceiveSeed(supplier);
    }

    function saveSupplierReceiveAddresses(supplierId, list) {
        var id = String(supplierId || '').trim();
        if (!id) return;
        if (window.MdmReceiveAddressStore) {
            window.MdmReceiveAddressStore.save('supplier', id, list);
            return;
        }
        var map = readJsonStore(SUPPLIER_RECEIVE_ADDR_KEY);
        map[id] = (list || []).map(function (it, idx) {
            return normalizeReceiveAddress(it, 'addr_' + idx);
        });
        try {
            localStorage.setItem(SUPPLIER_RECEIVE_ADDR_KEY, JSON.stringify(map));
        } catch (e) {}
    }

    function ensureOneDefaultReceive(list) {
        if (!list || !list.length) return list || [];
        var hasDefault = list.some(function (it) {
            return it.isDefault;
        });
        if (!hasDefault) list[0].isDefault = true;
        return list;
    }

    function getSupplierReceiveInfo(supplierId, supplierFallback) {
        if (window.MdmReceiveAddressStore) {
            return (
                window.MdmReceiveAddressStore.getDefault(
                    'supplier',
                    supplierId,
                    supplierFallback || {}
                ) || normalizeReceiveAddress({}, 'empty')
            );
        }
        var list = loadSupplierReceiveAddresses(supplierId, supplierFallback || {});
        var i;
        for (i = 0; i < list.length; i++) {
            if (list[i].isDefault) return list[i];
        }
        return list[0] || normalizeReceiveAddress({}, 'empty');
    }

    function getWarehouseReceiveInfo(warehouseId, warehouseFallback) {
        if (window.MdmReceiveAddressStore) {
            return window.MdmReceiveAddressStore.getWarehouseReceiveInfo(
                warehouseId,
                warehouseFallback
            );
        }
        return getSupplierReceiveInfo(warehouseId, warehouseFallback);
    }

    function buildReceiveFormCell(label, value, opts) {
        opts = opts || {};
        var cls = 'supplier-detail-cell';
        if (opts.span) cls += ' supplier-detail-cell--span' + opts.span;
        var c = el('div', cls);
        c.appendChild(el('div', 'supplier-detail-cell__label', label));
        var inp = document.createElement(opts.textarea ? 'textarea' : 'input');
        if (opts.textarea) {
            inp.className = 'erp-textarea store-receive-card__address';
            inp.rows = 1;
        } else {
            inp.type = 'text';
            inp.className = 'erp-input';
        }
        inp.value = value && value !== '—' ? value : '';
        if (opts.editable) {
            inp.readOnly = false;
            inp.disabled = false;
            inp.classList.add('store-receive-card__field--editable');
            if (opts.placeholder) inp.placeholder = opts.placeholder;
            else if (opts.textarea) inp.placeholder = '请输入详细地址';
            else if (label === '收货人') inp.placeholder = '请输入收货人';
            else if (label === '收货电话') inp.placeholder = '请输入收货电话';
        } else {
            inp.readOnly = true;
            inp.disabled = true;
        }
        var body = el('div', 'supplier-detail-cell__body');
        body.appendChild(inp);
        c.appendChild(body);
        return { cell: c, input: inp };
    }

    function buildReceiveRegionCell(value, editable) {
        var c = el('div', 'supplier-detail-cell');
        c.appendChild(el('div', 'supplier-detail-cell__label', '省市区'));
        var body = el('div', 'supplier-detail-cell__body');
        var fieldRef;
        if (
            window.MdmStoreRegionCascader &&
            typeof window.MdmStoreRegionCascader.create === 'function'
        ) {
            var cascader = window.MdmStoreRegionCascader.create(body, blankable(value) || '', {
                disabled: !editable
            });
            body.appendChild(cascader.wrap);
            fieldRef = {
                get value() {
                    return cascader.getValue();
                },
                set value(v) {
                    cascader.setValue(v);
                },
                getValue: function () {
                    return cascader.getValue();
                },
                cascader: cascader
            };
        } else {
            var inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'erp-input';
            inp.value = value && value !== '—' ? value : '';
            inp.readOnly = !editable;
            inp.disabled = !editable;
            if (editable) inp.classList.add('store-receive-card__field--editable');
            body.appendChild(inp);
            fieldRef = inp;
        }
        c.appendChild(body);
        return { cell: c, input: fieldRef };
    }

    function readReceiveFieldValue(field) {
        if (!field) return '';
        if (typeof field.getValue === 'function') return blankable(field.getValue());
        return blankable(field.value);
    }

    function buildReceiveAddressCard(item, idx, actions, editable) {
        var card = el('div', 'store-receive-card');
        if (editable) card.classList.add('store-receive-card--editing');
        var head = el('div', 'store-receive-card__head');
        var titleWrap = el('div', 'store-receive-card__title-wrap');
        titleWrap.appendChild(el('span', 'store-receive-card__title', '地址' + (idx + 1)));
        if (item.isDefault) {
            titleWrap.appendChild(el('span', 'mdm-detail-tag mdm-detail-tag--success', '默认'));
        }
        head.appendChild(titleWrap);
        if (actions) head.appendChild(actions);
        card.appendChild(head);

        var grid = el('div', 'supplier-detail-grid');
        var nameCell = buildReceiveFormCell('收货人', item.receiverName, { editable: editable });
        var phoneCell = buildReceiveFormCell('收货电话', item.receiverPhone, { editable: editable });
        var regionCell = buildReceiveRegionCell(item.region, editable);
        var defaultCell = buildReceiveFormCell('默认地址', item.isDefault ? '是' : '否', { editable: false });
        var addrCell = buildReceiveFormCell('详细地址', item.detailAddress, {
            textarea: true,
            span: 4,
            editable: editable
        });
        grid.appendChild(nameCell.cell);
        grid.appendChild(phoneCell.cell);
        grid.appendChild(regionCell.cell);
        grid.appendChild(defaultCell.cell);
        grid.appendChild(addrCell.cell);
        card.appendChild(grid);
        card._fields = {
            receiverName: nameCell.input,
            receiverPhone: phoneCell.input,
            region: regionCell.input,
            detailAddress: addrCell.input
        };
        return card;
    }

    function detailCell(label, value) {
        var c = el('div', 'supplier-detail-cell');
        c.appendChild(el('div', 'supplier-detail-cell__label', label));
        var b = el('div', 'supplier-detail-cell__body');
        b.textContent = nz(value);
        c.appendChild(b);
        return c;
    }

    function detailCellWarehouse(label, value) {
        var block = el('div', 'supplier-detail-cell supplier-detail-cell--span4');
        block.appendChild(el('div', 'supplier-detail-cell__label', label));
        var body = el('div', 'supplier-detail-cell__body');
        var wh = nz(value);
        body.textContent = wh;
        if (wh !== '—' && wh.indexOf('创建门店时选择的履约仓库') >= 0) {
            body.classList.add('store-detail-warehouse-red');
        }
        block.appendChild(body);
        return block;
    }

    /** 资源档案状态类字段 → 标签样式（与 ERP 语义色一致） */
    function archiveStatusVariant(text) {
        var s = String(text || '');
        if (/正常|启用|已进件|进件成功|已开通|营业|审核/.test(s)) return 'success';
        if (/冻结|停用|已拒绝|进件失败/.test(s)) return 'danger';
        if (/进件中|未进件|未提交|筹备|停业|打烊|休息中/.test(s)) return 'warning';
        return 'neutral';
    }

    function detailCellTagged(label, raw, preferTag) {
        var c = el('div', 'supplier-detail-cell');
        c.appendChild(el('div', 'supplier-detail-cell__label', label));
        var b = el('div', 'supplier-detail-cell__body');
        if (preferTag) {
            var sp = el('span', 'mdm-detail-tag mdm-detail-tag--' + archiveStatusVariant(raw));
            sp.textContent = nz(raw);
            b.appendChild(sp);
        } else {
            b.textContent = nz(raw);
        }
        c.appendChild(b);
        return c;
    }

    function resolvePaymentAgreementInfo(fields) {
        if (
            window.MdmUnifiedOnboardingUi &&
            typeof window.MdmUnifiedOnboardingUi.resolvePaymentAgreementInfo === 'function'
        ) {
            return window.MdmUnifiedOnboardingUi.resolvePaymentAgreementInfo(fields);
        }
        var f = fields || {};
        var pa = f.payment_agreement || {};
        return {
            signed: !!(f.payment_agreement_signed || pa.signed),
            type: String(pa.type || SUPPLIER_PAYMENT_AGREEMENT.type),
            name: String(pa.name || SUPPLIER_PAYMENT_AGREEMENT.name),
            url: String(pa.url || SUPPLIER_PAYMENT_AGREEMENT.url)
        };
    }

    function detailCellLink(label, linkText, href) {
        var c = el('div', 'supplier-detail-cell');
        c.appendChild(el('div', 'supplier-detail-cell__label', label));
        var b = el('div', 'supplier-detail-cell__body');
        var a = document.createElement('a');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = linkText;
        a.className = 'erp-link';
        b.appendChild(a);
        c.appendChild(b);
        return c;
    }

    function detailCellAgreementSigned(signed) {
        var c = el('div', 'supplier-detail-cell');
        c.appendChild(el('div', 'supplier-detail-cell__label', '协议签署'));
        var b = el('div', 'supplier-detail-cell__body');
        var sp = el('span', 'mdm-detail-tag mdm-detail-tag--' + (signed ? 'success' : 'warning'));
        sp.textContent = signed ? '已签署' : '未签署';
        b.appendChild(sp);
        c.appendChild(b);
        return c;
    }

    function paymentAgreementDetailCells(fields) {
        var info = resolvePaymentAgreementInfo(fields);
        return [
            detailCell('协议类型', info.type || SUPPLIER_PAYMENT_AGREEMENT.type || '—'),
            detailCellAgreementSigned(info.signed),
            detailCellLink('协议名称', '《' + info.name + '》', info.url)
        ];
    }

    function appendPaymentAgreementSection(container, fields) {
        container.appendChild(sectionTitle('签订协议'));
        var grid = el('div', 'supplier-detail-grid');
        paymentAgreementDetailCells(fields).forEach(function (cell) {
            grid.appendChild(cell);
        });
        container.appendChild(grid);
    }

    function dataTable(headers, rows) {
        var wrap = el('div', 'erp-table-scroll');
        var table = el('table', 'erp-table');
        var thead = el('thead');
        var trh = el('tr');
        headers.forEach(function (h) {
            trh.appendChild(el('th', '', h));
        });
        thead.appendChild(trh);
        var tbody = el('tbody');
        rows.forEach(function (cells) {
            var tr = el('tr');
            cells.forEach(function (cell) {
                var td = el('td', '');
                if (cell && typeof cell === 'object' && cell.node && cell.node.nodeType) {
                    td.appendChild(cell.node);
                } else if (cell && typeof cell === 'object' && typeof cell.html === 'string') {
                    td.innerHTML = cell.html;
                } else {
                    td.textContent = cell;
                }
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });
        table.appendChild(thead);
        table.appendChild(tbody);
        wrap.appendChild(table);
        return wrap;
    }

    function emptyNote(text) {
        return el('div', 'store-empty', text);
    }

    /** 汇总条：支持「标签：值」或 [label, value, actionEl?]，排版为上标签下数值（图一样式） */
    function summaryBar(spans) {
        var bar = el('div', 'store-summary-bar store-summary-bar--stats');
        (spans || []).forEach(function (t) {
            var item = el('div', 'store-summary-bar__item');
            var label = '';
            var value = '';
            var actionEl = null;
            if (Array.isArray(t)) {
                label = String(t[0] == null ? '' : t[0]);
                value = String(t[1] == null ? '—' : t[1]);
                if (t[2] && t[2].nodeType === 1) actionEl = t[2];
            } else {
                var s = String(t == null ? '' : t);
                var idx = s.indexOf('：');
                if (idx < 0) idx = s.indexOf(':');
                if (idx > 0) {
                    label = s.slice(0, idx).trim();
                    value = s.slice(idx + 1).trim() || '—';
                } else {
                    value = s || '—';
                }
            }
            if (label) item.appendChild(el('div', 'store-summary-bar__label', label));
            var valueWrap = el('div', 'store-summary-bar__value');
            if (actionEl) {
                valueWrap.classList.add('store-summary-bar__value--with-action');
                valueWrap.appendChild(el('span', 'store-summary-bar__value-text', value));
                valueWrap.appendChild(actionEl);
            } else {
                valueWrap.textContent = value;
            }
            item.appendChild(valueWrap);
            bar.appendChild(item);
        });
        return bar;
    }

    function toolbarFilters(labels, withActions) {
        var bar = el('div', 'erp-toolbar');
        labels.forEach(function (lab) {
            var grp = el('div', 'modal-form-group');
            grp.style.marginBottom = '0';
            grp.appendChild(el('label', '', lab));
            var inp = el('input', 'erp-input');
            inp.type = 'text';
            inp.placeholder = '—';
            inp.style.minWidth = '160px';
            grp.appendChild(inp);
            bar.appendChild(grp);
        });
        if (withActions) {
            var ta = el('div', 'erp-toolbar__actions');
            ta.appendChild(mkBtn('重置', false));
            ta.appendChild(mkBtn('查询', true));
            bar.appendChild(ta);
        }
        return bar;
    }

    function fakePagination() {
        return buildPaginationBar({ total: 0, page: 1, pageSize: 20 });
    }

    /** 底部分页：共 N 条 / 条每页 / 页码 / 前往（对齐列表页底栏） */
    function buildPaginationBar(opts) {
        opts = opts || {};
        var total = Number(opts.total) || 0;
        var page = Math.max(1, Number(opts.page) || 1);
        var pageSize = Number(opts.pageSize) || 20;
        var onPage = typeof opts.onPage === 'function' ? opts.onPage : null;
        var onPageSize = typeof opts.onPageSize === 'function' ? opts.onPageSize : null;
        var maxPage = Math.max(1, Math.ceil(total / pageSize) || 1);
        if (page > maxPage) page = maxPage;

        var bar = el('div', 'erp-pagination store-ledger-pagination');
        bar.appendChild(el('span', 'erp-pagination__total', '共 ' + total + ' 条'));

        var mid = el('div', 'erp-pagination__mid');
        var sizeSel = document.createElement('select');
        sizeSel.className = 'erp-pagination__size';
        [10, 20, 50].forEach(function (n) {
            var o = document.createElement('option');
            o.value = String(n);
            o.textContent = n + '条/页';
            if (n === pageSize) o.selected = true;
            sizeSel.appendChild(o);
        });
        if (onPageSize) {
            sizeSel.addEventListener('change', function () {
                onPageSize(Number(sizeSel.value) || 20);
            });
        } else {
            sizeSel.disabled = true;
        }
        mid.appendChild(sizeSel);

        var pages = el('div', 'erp-pagination__pages');
        var prev = el('button', 'erp-page-btn', '‹');
        prev.type = 'button';
        prev.disabled = page <= 1;
        if (onPage) {
            prev.addEventListener('click', function () {
                if (page > 1) onPage(page - 1);
            });
        }
        pages.appendChild(prev);
        var num = el('button', 'erp-page-btn is-active', String(page));
        num.type = 'button';
        pages.appendChild(num);
        var next = el('button', 'erp-page-btn', '›');
        next.type = 'button';
        next.disabled = page >= maxPage;
        if (onPage) {
            next.addEventListener('click', function () {
                if (page < maxPage) onPage(page + 1);
            });
        }
        pages.appendChild(next);
        mid.appendChild(pages);
        bar.appendChild(mid);

        var right = el('div', 'erp-pagination__right');
        right.appendChild(el('span', 'erp-pagination__goto-label', '前往'));
        var inp = document.createElement('input');
        inp.className = 'erp-pagination__goto-input';
        inp.type = 'number';
        inp.min = '1';
        inp.max = String(maxPage);
        inp.value = String(page);
        if (onPage) {
            inp.addEventListener('change', function () {
                var v = Math.min(maxPage, Math.max(1, Number(inp.value) || 1));
                onPage(v);
            });
        } else {
            inp.disabled = true;
        }
        right.appendChild(inp);
        right.appendChild(el('span', 'erp-pagination__goto-label', '页'));
        bar.appendChild(right);
        return bar;
    }

    function formatTs(ts) {
        if (!ts) return '—';
        var d = new Date(ts);
        if (isNaN(d.getTime())) return '—';
        return (
            d.getFullYear() +
            '-' +
            String(d.getMonth() + 1).padStart(2, '0') +
            '-' +
            String(d.getDate()).padStart(2, '0') +
            ' ' +
            String(d.getHours()).padStart(2, '0') +
            ':' +
            String(d.getMinutes()).padStart(2, '0')
        );
    }

    function onboardStatusText(st) {
        if (st === '待总监审核') return '待总监审核';
        if (st === '待财务审核') return '待财务审核';
        if (st === '待汇付审核') return '待汇付审核';
        if (st === '审核成功') return '审核成功';
        if (st === '审核失败') return '审核失败';
        if (st === 'rejected') return '审核失败';
        if (st === 'submitted') return '待BD审核';
        if (st === 'draft') return '未提交';
        return '未发起';
    }

    /* 档案列表/详情「进件状态」：与供应商档案四态一致 */
    function archiveOnboardEnum(summary, fallback) {
        var s = summary || {};
        if (
            window.MdmSupplierArchiveUi &&
            typeof window.MdmSupplierArchiveUi.resolveOnboardingDisplay === 'function'
        ) {
            return window.MdmSupplierArchiveUi.resolveOnboardingDisplay(
                s.recordKey || '',
                fallback
            );
        }
        if (s.auditStatus === '审核成功') return '进件成功';
        if (s.auditStatus === '审核失败') return '进件失败';
        if (s.status === 'submitted' || s.auditStatus) return '进件中';
        var fb = String(fallback || '').trim();
        if (fb === '已进件' || fb === '进件成功') return '进件成功';
        if (fb === '进件失败') return '进件失败';
        if (fb === '进件中' || fb === '审核中') return '进件中';
        if (!fb || fb === '—' || fb === '-' || fb === '--') return '未进件';
        return fb;
    }

    function onboardRecordKey(kind, id) {
        return 'archive::' + kind + '::' + String(id || '');
    }

    function getOnboardingSummary(recordKey, defaults) {
        if (
            window.MdmUnifiedOnboardingUi &&
            typeof window.MdmUnifiedOnboardingUi.getSummary === 'function'
        ) {
            return window.MdmUnifiedOnboardingUi.getSummary(recordKey, defaults || {});
        }
        return { status: '', submittedAt: null, updatedAt: null, fields: defaults || {} };
    }

    function maskMiddle(v) {
        var s = String(v || '').trim();
        if (!s) return '—';
        if (s.length <= 8) return s;
        return s.slice(0, 4) + '****' + s.slice(-4);
    }

    function maskBank(v) {
        var s = String(v || '').replace(/\s+/g, '');
        if (!s) return '—';
        if (s.length <= 8) return s;
        return s.slice(0, 4) + ' **** **** ' + s.slice(-4);
    }

    function endDateText(v) {
        var t = String(v == null ? '' : v).trim();
        if (!t) return '—';
        return /长期/.test(t) ? '长期有效' : t;
    }

    function addrParts(full, region, detail) {
        if (window.MdmOnboardAddress && typeof window.MdmOnboardAddress.splitAddress === 'function') {
            return window.MdmOnboardAddress.splitAddress(full, region, detail);
        }
        return {
            region: String(region || '').trim(),
            detail: String(detail || '').trim(),
            full: String(full || region || detail || '').trim()
        };
    }

    function auditStepText(node) {
        var n = String(node || '').trim();
        if (!n || n === '—') return '—';
        if (n === 'BD') return 'BD预审';
        if (n === 'BD总监') return 'BD总监审核';
        if (n === '财务') return '财务审核';
        if (n === '汇付') return '汇付审核';
        return n;
    }

    function flowStatusText(auditStatus, status) {
        if (auditStatus === '审核成功') return '成功';
        if (auditStatus === '审核失败') return '失败';
        if (auditStatus) return '审核中';
        if (status === 'draft') return '草稿';
        return '审核中';
    }

    function demoPhoto(label) {
        var text = String(label || '进件照片');
        var svg =
            '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="220" viewBox="0 0 360 220">' +
            '<defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1">' +
            '<stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#f8fafc"/></linearGradient></defs>' +
            '<rect width="360" height="220" rx="14" fill="url(#g)"/>' +
            '<rect x="24" y="24" width="312" height="130" rx="10" fill="#cbd5e1"/>' +
            '<text x="180" y="194" text-anchor="middle" font-size="15" font-family="Arial, sans-serif" fill="#334155">' +
            text +
            '</text></svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    function resolvePhotoSrc(v, label) {
        if (typeof v === 'string') {
            var s = v.trim();
            if (!s) return '';
            /* 真实地址直接用；占位文案（如「档案门头照」）用演示图 */
            if (
                /^(https?:|data:|blob:|\/|\.\/|\.\.\/)/i.test(s) ||
                /\.(png|jpe?g|gif|webp|svg)(\?|#|$)/i.test(s)
            ) {
                return s;
            }
            return demoPhoto(label || s);
        }
        if (v === true) return demoPhoto(label);
        return '';
    }

    function closePhotoLightbox() {
        document.querySelectorAll('[data-archive-photo-lightbox="1"]').forEach(function (n) {
            n.remove();
        });
    }

    /** 点击缩略图放大查看；kind=video 播视频 */
    function openPhotoLightbox(src, title, kind) {
        if (!src) return;
        closePhotoLightbox();
        var isVideo = kind === 'video';
        var backdrop = el(
            'div',
            'erp-modal-backdrop erp-modal-backdrop--over-drawer mdm-photo-lightbox'
        );
        backdrop.setAttribute('data-archive-photo-lightbox', '1');
        var box = el('div', 'mdm-photo-lightbox__box');
        var head = el('div', 'mdm-photo-lightbox__head');
        head.appendChild(el('div', 'mdm-photo-lightbox__title', title || (isVideo ? '查看视频' : '查看照片')));
        var closeBtn = el('button', 'erp-modal__header-btn');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', '关闭');
        closeBtn.innerHTML = '&times;';
        head.appendChild(closeBtn);
        var media;
        if (isVideo) {
            media = document.createElement('video');
            media.className = 'mdm-photo-lightbox__img mdm-photo-lightbox__video';
            media.src = src;
            media.controls = true;
            media.autoplay = true;
            media.playsInline = true;
        } else {
            media = document.createElement('img');
            media.className = 'mdm-photo-lightbox__img';
            media.src = src;
            media.alt = title || '照片';
        }
        box.appendChild(head);
        box.appendChild(media);
        backdrop.appendChild(box);
        function shut() {
            if (media && media.tagName === 'VIDEO') {
                try {
                    media.pause();
                } catch (err) {
                    /* ignore */
                }
            }
            closePhotoLightbox();
        }
        backdrop.addEventListener('click', function (ev) {
            if (ev.target === backdrop) shut();
        });
        closeBtn.addEventListener('click', shut);
        document.body.appendChild(backdrop);
    }

    /** 进件信息照片字段：已上传显示缩略图，可点击放大 */
    function detailCellPhoto(label, src) {
        var c = el('div', 'supplier-detail-cell');
        c.appendChild(el('div', 'supplier-detail-cell__label', label));
        var b = el('div', 'supplier-detail-cell__body');
        var url = resolvePhotoSrc(src, label);
        if (!url) {
            b.textContent = '待上传';
        } else {
            var tile = el('button', 'mdm-onboard-photo');
            tile.type = 'button';
            tile.title = '点击放大查看';
            var img = document.createElement('img');
            img.src = url;
            img.alt = label;
            img.onerror = function () {
                tile.classList.add('mdm-onboard-photo--fallback');
                tile.textContent = '已上传';
                tile.removeAttribute('title');
                tile.onclick = null;
            };
            tile.appendChild(img);
            tile.addEventListener('click', function () {
                openPhotoLightbox(url, label);
            });
            b.appendChild(tile);
        }
        c.appendChild(b);
        return c;
    }

    /**
     * 档案基础信息场地照：待上传可点上传；已上传可预览并重新上传（不回写进件成功后的进件照）
     * @param {{ kind: string, entityId: string, entityName?: string, fieldKey: string, required?: boolean }} opts
     */
    function detailCellArchiveVenuePhoto(label, src, opts) {
        opts = opts || {};
        var kind = opts.kind || '';
        var entityId = opts.entityId || '';
        var entityName = opts.entityName || '';
        var fieldKey = opts.fieldKey || '';
        var required = !!opts.required;
        var c = el('div', 'supplier-detail-cell');
        var lab = el('div', 'supplier-detail-cell__label');
        if (required) {
            var req = el('span', 'store-form__req', '*');
            lab.appendChild(req);
            lab.appendChild(document.createTextNode(label));
        } else {
            lab.textContent = label;
        }
        c.appendChild(lab);
        var b = el('div', 'supplier-detail-cell__body');
        var currentSrc = src;

        function persist(nextVal) {
            if (
                !window.MdmResourceArchiveForms ||
                typeof window.MdmResourceArchiveForms.writeVenuePhotos !== 'function'
            ) {
                return;
            }
            var patch = {};
            patch[fieldKey] = nextVal;
            if (entityId) {
                window.MdmResourceArchiveForms.writeVenuePhotos(kind, entityId, patch);
            }
            if (entityName) {
                window.MdmResourceArchiveForms.writeVenuePhotos(kind, 'name:' + entityName, patch);
            }
        }

        function render() {
            b.innerHTML = '';
            var url = resolvePhotoSrc(currentSrc, label);
            if (!url) {
                var pending = el('div', 'mdm-archive-venue-upload');
                pending.appendChild(
                    el(
                        'span',
                        'mdm-archive-venue-upload__status',
                        required ? '待上传（必填）' : '待上传'
                    )
                );
                var upBtn = mkBtn('上传', true);
                upBtn.addEventListener('click', function () {
                    currentSrc = '已上传';
                    persist(currentSrc);
                    if (typeof showToast === 'function') {
                        showToast('已上传' + label + '（演示）', 'success');
                    }
                    render();
                });
                pending.appendChild(upBtn);
                b.appendChild(pending);
                return;
            }
            var row = el('div', 'mdm-archive-venue-upload mdm-archive-venue-upload--done');
            var tile = el('button', 'mdm-onboard-photo');
            tile.type = 'button';
            tile.title = '点击放大查看';
            var img = document.createElement('img');
            img.src = url;
            img.alt = label;
            img.onerror = function () {
                tile.classList.add('mdm-onboard-photo--fallback');
                tile.textContent = '已上传';
                tile.removeAttribute('title');
                tile.onclick = null;
            };
            tile.appendChild(img);
            tile.addEventListener('click', function () {
                openPhotoLightbox(url, label);
            });
            row.appendChild(tile);
            var reBtn = mkBtn('重新上传', false);
            reBtn.addEventListener('click', function () {
                currentSrc = '已上传';
                persist(currentSrc);
                if (typeof showToast === 'function') {
                    showToast('已重新上传' + label + '（演示）', 'success');
                }
                render();
            });
            row.appendChild(reBtn);
            b.appendChild(row);
        }

        render();
        c.appendChild(b);
        return c;
    }

    function appendArchiveVenuePhotoCells(grid, kind, entityId, entityName, opts) {
        opts = opts || {};
        var venue = readArchiveVenuePhotos(kind, entityId, entityName);
        var specs = [
            { key: 'store_header_pic', label: '门头/场地照' },
            { key: 'store_indoor_pic', label: '内景/工作区域照' },
            { key: 'store_cashier_desk_pic', label: '收银台/前台照' }
        ];
        specs.forEach(function (spec) {
            grid.appendChild(
                detailCellArchiveVenuePhoto(spec.label, venue[spec.key], {
                    kind: kind,
                    entityId: entityId,
                    entityName: entityName,
                    fieldKey: spec.key,
                    /* 仅门店详情基础信息：门头/场地照必填 */
                    required: !!(opts.headerRequired && spec.key === 'store_header_pic')
                })
            );
        });
    }

    function openOnboardingDetailModal(meta) {
        var m = meta || {};
        var summary = getOnboardingSummary(m.recordKey, m.defaults || {});
        var ui =
            window.MdmUnifiedOnboardingUi && typeof window.MdmUnifiedOnboardingUi.getRecord === 'function' ?
                window.MdmUnifiedOnboardingUi :
                null;
        var rec = ui ? ui.getRecord(m.recordKey) || {} : {};
        var ext = rec.ext || {};
        var f = summary.fields || {};
        var card = f.card_info || {};
        var lic = f.license_info || {};
        var legal = f.legal_info || {};
        var auditStatus = summary.auditStatus || onboardStatusText(summary.status);
        var node = summary.nextAuditNode || rec.nextAuditNode || '';

        var backdrop = el('div', 'erp-modal-backdrop');
        var modal = el('div', 'erp-modal erp-modal--store-wide');
        var header = el('div', 'erp-modal__header');
        header.appendChild(el('h2', 'erp-modal__title', '进件详情'));
        var closeBtn = el('button', 'erp-modal__header-btn');
        closeBtn.type = 'button';
        closeBtn.innerHTML = '&times;';
        closeBtn.addEventListener('click', function () {
            backdrop.remove();
        });
        var acts = el('div', 'erp-modal__header-actions');
        acts.appendChild(closeBtn);
        header.appendChild(acts);

        var body = el('div', 'erp-modal__body');
        function appendSection(title, rows) {
            body.appendChild(sectionTitle(title));
            var grid = el('div', 'supplier-detail-grid');
            rows.forEach(function (it) {
                if (it[2] === 'image') {
                    grid.appendChild(detailCellPhoto(it[0], it[1]));
                } else {
                    grid.appendChild(detailCell(it[0], it[1]));
                }
            });
            body.appendChild(grid);
        }

        appendSection('基础信息', [
            ['商户名称', m.merchantName || ext.merchantName || '—'],
            ['汇付商户号', m.huifuMerchantNo || ext.huifuId || '—'],
            ['主体类型', m.subjectType || ext.subjectType || '—'],
            ['所属集团主体', m.groupName || ext.groupName || '—'],
            ['进件状态', flowStatusText(auditStatus, summary.status)],
            ['驳回原因', rec.rejectReason || ext.rejectReason || '—']
        ]);
        appendSection('进件流程信息', [
            ['审核环节', auditStepText(node)],
            ['进件渠道', rec.onboardingChannel || ext.onboardingChannel || '后台'],
            ['创建时间', formatTs(rec.createdAt || summary.submittedAt)],
            ['提交汇付时间', formatTs(summary.submittedAt)],
            ['汇付审核完成时间', formatTs(rec.completedAt || ext.completedAt)],
            ['MCC行业', rec.mccIndustry || ext.mccIndustry || '—'],
            ['请求流水号', rec.reqSeqId || ext.reqSeqId || '—'],
            ['外部商户号', rec.extMerId || ext.extMerId || '—'],
            ['创建人', rec.creator || ext.creator || '—'],
            ['备注', rec.remarks || ext.remarks || '—']
        ]);
        appendSection('主体关系信息', [
            ['上级汇付ID', rec.headHuifuId || ext.headHuifuId || '—'],
            ['结算主体类型', m.settlementSubject || rec.settlementBodyType || ext.settlementBodyType || '—']
        ]);
        appendSection('执照信息', [
            ['营业执照', f.license_pic, 'image'],
            ['商户名称', lic.name || rec.regName || ext.regName || '—'],
            ['证照编号', lic.code || rec.licenseCode || ext.licenseCode || '—'],
            ['证照有效期开始日期', lic.start_date || rec.licenseBeginDate || ext.licenseBeginDate || '—'],
            ['证照有效期截止日期', endDateText(lic.valid_date || rec.licenseEndDate || ext.licenseEndDate)],
            ['成立日期', lic.found_date || rec.foundDate || ext.foundDate || lic.start_date || '—'],
            ['省市区', addrParts(lic.address || rec.regDetail || ext.regDetail, lic.region, lic.address_detail).region || '—'],
            ['详细地址', addrParts(lic.address || rec.regDetail || ext.regDetail, lic.region, lic.address_detail).detail || '—']
        ]);
        appendSection('法人基本信息', [
            ['法人身份证人像面', f.legal_cert_front_pic, 'image'],
            ['法人身份证国徽面', f.legal_cert_back_pic, 'image'],
            ['法人证件类型', legal.cert_type || '身份证'],
            ['法人姓名', legal.legal_name || rec.legalName || ext.legalName || '—'],
            ['法人证件号码', legal.id_no || maskMiddle(rec.legalIdNo || ext.legalIdNo)],
            ['法人证件开始日期', legal.id_start_date || rec.legalCertBeginDate || ext.legalCertBeginDate || '—'],
            ['法人证件截止日期', endDateText(legal.id_valid_date || rec.legalCertEndDate || ext.legalCertEndDate)],
            ['省市区', addrParts(legal.legal_addr || rec.legalAddr || ext.legalAddr, legal.legal_region, legal.legal_addr_detail).region || '—'],
            ['详细地址', addrParts(legal.legal_addr || rec.legalAddr || ext.legalAddr, legal.legal_region, legal.legal_addr_detail).detail || '—']
        ]);
        appendSection('商户信息', [
            ['商户简称', f.short_name || '—'],
            ['小票名称', f.receipt_name || '—'],
            ['实际经营地址', f.detail_addr || '—'],
            ['法人手机号', f.legal_mobile_no || '—'],
            ['管理员姓名', f.contact_name || legal.legal_name || rec.legalName || '—'],
            ['管理员手机号', f.contact_mobile_no || m.contactMobile || '—'],
            ['管理员邮箱', f.contact_email || '—']
        ]);
        appendSection('结算信息', [
            ['开户许可证', f.open_license_pic || rec.openLicencePic || ext.openLicencePic || '', 'image'],
            ['开户名/结算户名', card.account_name || '—'],
            ['银行账号', maskBank(card.card_no)],
            ['开户银行', card.bank_name || '—'],
            ['开户支行', card.bank_branch || '—']
        ]);
        appendSection('门店场地', [
            ['经营场所名称', m.merchantName || rec.placeName || ext.placeName || '—'],
            ['门头/场地照', f.store_header_pic, 'image'],
            ['内景/工作区域照', f.store_indoor_pic, 'image'],
            ['收银台/前台照', f.store_cashier_desk_pic, 'image']
        ]);
        if (resolveOnboardingKind(m.title) === 'supplier') {
            appendPaymentAgreementSection(body, f);
        }

        var footer = el('div', 'erp-modal__footer');
        var ok = mkBtn('关闭', true);
        ok.addEventListener('click', function () {
            backdrop.remove();
        });
        footer.appendChild(ok);
        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        backdrop.appendChild(modal);
        backdrop.addEventListener('click', function (ev) {
            if (ev.target === backdrop) backdrop.remove();
        });
        document.body.appendChild(backdrop);
    }

    function resolveOnboardingKind(title, extraOpts) {
        if (extraOpts && extraOpts.onboardingKind) return extraOpts.onboardingKind;
        if (title === '供应商进件') return 'supplier';
        if (title === '贸易商进件') return 'trader';
        if (title === '直播间进件') return 'liveRoom';
        if (title === '承运商进件') return 'carrier';
        if (title === '门店进件') return 'store';
        return '';
    }

    function openOnboardResource(title, shortName, defaults, recordKey, extraOpts) {
        if (
            !window.MdmUnifiedOnboardingUi ||
            typeof window.MdmUnifiedOnboardingUi.openModal !== 'function'
        ) {
            if (typeof showToast === 'function') showToast('进件模块未加载', 'error');
            return;
        }
        extraOpts = extraOpts || {};
        var kind = resolveOnboardingKind(title, extraOpts);
        var modalOpts = {
            title: title,
            merchantShortNameDefault: shortName || '',
            fieldDefaults: defaults || {},
            recordKey: recordKey,
            variant: 'resource',
            onboardingKind: kind,
            forceView: !!extraOpts.forceView
        };
        modalOpts.onRecordChange = function (payload) {
            syncVenuePhotosIfOnboardingOpen(recordKey, payload);
            if (kind === 'supplier' && extraOpts.supplierId) {
                if (
                    window.MdmSupplierArchiveUi &&
                    typeof window.MdmSupplierArchiveUi.syncRow === 'function'
                ) {
                    var tr =
                        window.MdmSupplierArchiveUi.findRow &&
                        typeof window.MdmSupplierArchiveUi.findRow === 'function'
                            ? window.MdmSupplierArchiveUi.findRow(extraOpts.supplierId)
                            : null;
                    if (tr) window.MdmSupplierArchiveUi.syncRow(tr, payload);
                }
            }
            if (payload && payload.status === 'submitted') {
                var parsed = parseArchiveOnboardKey(recordKey);
                if (parsed) {
                    var fields = payload.fields || {};
                    var card = fields.card_info || {};
                    registerAutonomousHuifuMerchant(parsed.kind, parsed.entityId, {
                        merchantName: shortName || '',
                        shortName: fields.short_name || shortName || '',
                        contactMobile: fields.contact_mobile_no || '',
                        status: '进件中',
                        entityName: shortName || '',
                        accountName: card.account_name || '',
                        cardNo: card.card_no || '',
                        bankName: card.bank_name || '',
                        bankBranch: card.bank_branch || ''
                    });
                }
            }
            if (typeof extraOpts.onChange === 'function') extraOpts.onChange(payload);
        };
        window.MdmUnifiedOnboardingUi.openModal(modalOpts);
    }

    function openOnboardStore(shortName, defaults, recordKey, extraOpts) {
        if (
            window.MdmUnifiedOnboardingUi &&
            typeof window.MdmUnifiedOnboardingUi.openModal === 'function'
        ) {
            extraOpts = extraOpts || {};
            window.MdmUnifiedOnboardingUi.openModal({
                title: '门店进件',
                merchantShortNameDefault: shortName || '',
                fieldDefaults: defaults || {},
                recordKey: recordKey,
                variant: 'store',
                forceView: !!extraOpts.forceView,
                onRecordChange: function (payload) {
                    syncVenuePhotosIfOnboardingOpen(recordKey, payload);
                    if (payload && payload.status === 'submitted') {
                        var parsed = parseArchiveOnboardKey(recordKey);
                        if (parsed) {
                            var fields = payload.fields || {};
                            var card = fields.card_info || {};
                            registerAutonomousHuifuMerchant(parsed.kind, parsed.entityId, {
                                merchantName: shortName || '',
                                shortName: fields.short_name || shortName || '',
                                contactMobile: fields.contact_mobile_no || '',
                                status: '进件中',
                                entityName: shortName || '',
                                accountName: card.account_name || '',
                                cardNo: card.card_no || '',
                                bankName: card.bank_name || '',
                                bankBranch: card.bank_branch || ''
                            });
                        }
                    }
                    if (typeof extraOpts.onChange === 'function') extraOpts.onChange(payload);
                }
            });
        } else if (typeof showToast === 'function') {
            showToast('进件模块未加载', 'error');
        }
    }

    /* 供应商 / 直播间 / 承运商进件列表：保持原列，不套用门店钱包字段 */
    var ONBOARD_LIST_HEADERS = [
        '商户名称',
        '主体类型',
        '所属集团',
        '进件状态',
        '汇付商户号',
        '是否默认',
        '结算主体',
        '联系人手机号',
        '商户号来源',
        '操作时间',
        '操作'
    ];

    /* 仅门店进件（为门店钱包准备）：结算类型后接进件状态，再跟余额支付与渠道认证 */
    var STORE_ONBOARD_LIST_HEADERS = [
        '商户名称',
        '主体类型',
        '所属集团',
        '汇付商户号',
        '是否默认',
        '结算主体',
        '结算类型',
        '进件状态',
        '余额支付',
        '微信认证状态',
        '支付宝认证状态',
        '联系人手机号',
        '商户号来源',
        '操作时间',
        '操作'
    ];

    function isStoreOnboardList(meta) {
        var m = meta || {};
        return (
            m.bindKind === 'store' ||
            m.kind === 'store' ||
            m.title === '门店进件' ||
            m.subjectType === '门店'
        );
    }

    /* 微信 / 支付宝认证申请仅自主进件；已有商户号不发起、不展示认证操作 */
    function isStoreSelfOnboardAuth(meta) {
        var src = String((meta && (meta.merchantNoSource || meta.source)) || '自主进件').trim();
        return src === '自主进件';
    }

    /* 结算类型：对公 / 对私 */
    var ONBOARD_SETTLE_TYPES = ['对公', '对私'];
    /* 余额支付：已开通 / 待开通 */
    var ONBOARD_BALANCE_PAY_STATUS = ['已开通', '待开通'];
    /* 仅门店进件：微信 / 支付宝认证状态 */
    var ONBOARD_CHANNEL_AUTH_STATUS = ['未认证', '待确认', '待签约', '认证成功', '已作废'];

    function normalizeOnboardSettleType(val) {
        var s = String(val || '').trim();
        if (ONBOARD_SETTLE_TYPES.indexOf(s) !== -1) return s;
        if (s.indexOf('对私') !== -1) return '对私';
        if (s.indexOf('对公') !== -1) return '对公';
        return '';
    }

    function onboardAuditPhase(status) {
        var raw = String(status || '').trim();
        if (raw === '进件成功' || raw === '审核成功') return 'success';
        if (raw === '进件失败' || raw === '审核失败' || raw === 'rejected') return 'fail';
        if (raw === '进件中' || raw === 'submitted' || raw.indexOf('待') === 0) return 'pending';
        var t = onboardStatusText(status);
        if (t === '审核成功' || t === '进件成功') return 'success';
        if (t === '审核失败' || t === '进件失败') return 'fail';
        if (t === '未发起' || t === '未提交' || t === '未进件') return 'none';
        return 'pending';
    }

    function resolveOnboardBalancePayStatus(val) {
        return String(val || '').trim() === '已开通' ? '已开通' : '待开通';
    }

    /**
     * 认证展示：只认 5 态。未写入时按进件阶段给演示值
     * 进件中→待确认；进件成功微信常停在待签约，支付宝认证成功；失败→已作废
     */
    function resolveOnboardChannelAuth(channel, val, onboardStatus) {
        var s = String(val || '').trim();
        if (ONBOARD_CHANNEL_AUTH_STATUS.indexOf(s) !== -1) return { status: s };
        var phase = onboardAuditPhase(onboardStatus);
        if (phase === 'success') {
            if (channel === 'wx') return { status: '待签约' };
            return { status: '认证成功' };
        }
        if (phase === 'fail') return { status: '已作废' };
        if (phase === 'pending') return { status: '待确认' };
        return { status: '未认证' };
    }

    function resolveOnboardChannelAuthStatus(val, onboardStatus, channel) {
        return resolveOnboardChannelAuth(channel || 'wx', val, onboardStatus).status;
    }

    function makeOnboardAuthStatusCell(channel, auth, meta) {
        if (!isStoreSelfOnboardAuth(meta)) return '—';
        return (auth && auth.status) || '未认证';
    }

    /** 档案基础信息场地照（进件成功前可与进件互相同步） */
    function readArchiveVenuePhotos(kind, entityId, entityName) {
        var empty = {
            store_header_pic: '',
            store_indoor_pic: '',
            store_cashier_desk_pic: ''
        };
        if (
            !window.MdmResourceArchiveForms ||
            typeof window.MdmResourceArchiveForms.readVenuePhotos !== 'function'
        ) {
            return empty;
        }
        var byId = window.MdmResourceArchiveForms.readVenuePhotos(kind, entityId) || empty;
        if (
            (byId.store_header_pic || byId.store_indoor_pic || byId.store_cashier_desk_pic) &&
            entityId
        ) {
            return byId;
        }
        if (!entityName) return byId;
        var byName =
            window.MdmResourceArchiveForms.readVenuePhotos(kind, 'name:' + entityName) || empty;
        return {
            store_header_pic: byId.store_header_pic || byName.store_header_pic || '',
            store_indoor_pic: byId.store_indoor_pic || byName.store_indoor_pic || '',
            store_cashier_desk_pic:
                byId.store_cashier_desk_pic || byName.store_cashier_desk_pic || ''
        };
    }

    function isOnboardingAuditSuccess(summary, fallbackStatus) {
        if (summary && summary.auditStatus === '审核成功') return true;
        var st = archiveOnboardEnum(summary || {}, fallbackStatus || '');
        return st === '进件成功';
    }

    /** 进件成功前：场地照回写档案基础信息；成功后隔离，不再回传 */
    function syncVenuePhotosIfOnboardingOpen(recordKey, payload) {
        if (!payload || !payload.fields) return;
        if (payload.auditStatus === '审核成功') return;
        var parsed = parseArchiveOnboardKey(recordKey);
        if (!parsed) return;
        if (
            window.MdmResourceArchiveForms &&
            typeof window.MdmResourceArchiveForms.syncVenuePhotosFromOnboarding === 'function'
        ) {
            window.MdmResourceArchiveForms.syncVenuePhotosFromOnboarding(
                parsed.kind,
                parsed.entityId,
                payload.fields
            );
        }
    }

    function storeOnboardingDefaults(store) {
        var venue = readArchiveVenuePhotos('store', store && store.storeId, store && store.name);
        return {
            short_name: nz(store.name) === '—' ? '' : store.name,
            receipt_name: nz(store.name) === '—' ? '' : store.name,
            detail_addr: nz(store.address) === '—' ? '' : store.address,
            legal_mobile_no: '',
            contact_mobile_no: nz(store.phone) === '—' ? '' : store.phone,
            contact_email: '',
            card_info: {
                account_name: '',
                card_no: '',
                bank_name: '',
                bank_branch: ''
            },
            license_info: {},
            legal_info: {},
            license_pic: '',
            legal_cert_front_pic: '',
            legal_cert_back_pic: '',
            open_license_pic: '',
            store_header_pic: venue.store_header_pic || '',
            store_indoor_pic: venue.store_indoor_pic || '',
            store_cashier_desk_pic: venue.store_cashier_desk_pic || ''
        };
    }

    function resourceOnboardingDefaults(name, detailAddr, phone, entityId, kind) {
        var venue = { store_header_pic: '', store_indoor_pic: '', store_cashier_desk_pic: '' };
        if (kind === 'store' || kind === 'supplier') {
            venue = readArchiveVenuePhotos(kind, entityId, name);
        }
        return {
            short_name: nz(name) === '—' ? '' : name,
            receipt_name: nz(name) === '—' ? '' : name,
            detail_addr: nz(detailAddr) === '—' ? '' : detailAddr,
            legal_mobile_no: '',
            contact_mobile_no: nz(phone) === '—' ? '' : phone,
            contact_email: '',
            card_info: {
                account_name: '',
                card_no: '',
                bank_name: '',
                bank_branch: ''
            },
            license_info: {},
            legal_info: {},
            license_pic: '',
            legal_cert_front_pic: '',
            legal_cert_back_pic: '',
            open_license_pic: '',
            store_header_pic: venue.store_header_pic || '',
            store_indoor_pic: venue.store_indoor_pic || '',
            store_cashier_desk_pic: venue.store_cashier_desk_pic || ''
        };
    }

    function uploadedText(v) {
        return v ? '已上传' : '待上传';
    }

    function cloneObj(v) {
        if (!v || typeof v !== 'object') return v;
        try {
            return JSON.parse(JSON.stringify(v));
        } catch (e) {
            return v;
        }
    }

    function firstMissingOnboardingField(fields, kind) {
        var f = fields || {};
        var lic = f.license_info || {};
        var legal = f.legal_info || {};
        var checks = [
            { key: 'short_name', label: '商户简称' },
            { key: 'receipt_name', label: '小票名称' },
            { key: 'detail_addr', label: '实际经营地址' },
            { key: 'legal_mobile_no', label: '法人手机号' },
            { key: 'contact_mobile_no', label: '管理员手机号' },
            { key: 'contact_email', label: '管理员邮箱' },
            { key: 'license_pic', label: '营业执照(F07)' },
            { key: 'name', label: '商户名称', bucket: lic },
            { key: 'code', label: '证照编号', bucket: lic },
            { key: 'start_date', label: '证照有效期开始日期', bucket: lic },
            { key: 'valid_date', label: '证照有效期截止日期', bucket: lic },
            { key: 'found_date', label: '成立日期', bucket: lic },
            { key: 'address', label: '注册地址', bucket: lic },
            { key: 'legal_cert_front_pic', label: '法人身份证人像面(F02)' },
            { key: 'legal_cert_back_pic', label: '法人身份证国徽面(F03)' },
            { key: 'legal_name', label: '法人姓名', bucket: legal },
            { key: 'id_no', label: '法人证件号码', bucket: legal },
            { key: 'id_start_date', label: '法人证件开始日期', bucket: legal },
            { key: 'id_valid_date', label: '法人证件截止日期', bucket: legal },
            { key: 'legal_addr', label: '法人证件地址', bucket: legal },
            { key: 'contact_name', label: '管理员姓名' },
            { key: 'open_license_pic', label: '开户许可证' }
            /* 内景/收银台为选填；门头/场地照仅门店进件必填 */
        ];
        if (kind === 'store') {
            checks.push({ key: 'store_header_pic', label: '门头/场地照(F22)' });
        }
        var i;
        for (i = 0; i < checks.length; i++) {
            var check = checks[i];
            var val = check.bucket ? check.bucket[check.key] : f[check.key];
            if (!val || !String(val).trim()) return check.label;
        }
        var card = f.card_info || {};
        if (!card.account_name || !String(card.account_name).trim()) return '银行卡户名';
        if (!card.card_no || !String(card.card_no).trim()) return '银行卡号';
        if (!card.bank_name || !String(card.bank_name).trim()) return '开户行';
        if (!card.bank_branch || !String(card.bank_branch).trim()) return '开户支行';
        return '';
    }

    function parseArchiveOnboardKey(recordKey) {
        var parts = String(recordKey || '').split('::');
        if (parts.length < 3 || parts[0] !== 'archive') return null;
        if (parts[1] !== 'store' && parts[1] !== 'supplier') return null;
        return { kind: parts[1], entityId: parts.slice(2).join('::') };
    }

    /** 自主进件提交后写入多商户列表（每次提交生成新商户号，支持再次进件） */
    function registerAutonomousHuifuMerchant(kind, entityId, info) {
        info = info || {};
        if (!kind || !entityId) return { ok: false };
        var autoNo = 'HF' + String(Date.now()).slice(-12);
        return upsertHuifuMerchant(
            kind,
            entityId,
            {
                merchantNo: autoNo,
                merchantName: info.merchantName || info.shortName || '',
                shortName: info.shortName || '',
                contactMobile: info.contactMobile || '',
                status: info.status || '进件中',
                source: '自主进件',
                accountName: info.accountName || '',
                cardNo: info.cardNo || '',
                bankName: info.bankName || '',
                bankBranch: info.bankBranch || ''
            },
            info.entityName || info.merchantName || ''
        );
    }

    /**
     * 列表/提交共用：校验进件必填完整性（失败 toast，通过返回 fields）
     * @returns {{ ok: boolean, fields?: object }}
     */
    function validateOnboardingRecordReady(meta) {
        var ui = window.MdmUnifiedOnboardingUi;
        if (!ui || typeof ui.getRecord !== 'function') {
            if (typeof showToast === 'function') showToast('进件模块未加载', 'error');
            return { ok: false };
        }
        var recordKey = meta.recordKey;
        var fallbackDefaults = cloneObj(meta.defaults || {});
        var summary = getOnboardingSummary(recordKey, fallbackDefaults);
        var fields = summary.fields || fallbackDefaults;
        var missingKind =
            meta.title === '门店进件' ? 'store'
            : meta.title === '供应商进件' ? 'supplier'
            : meta.kind || '';
        var missing = firstMissingOnboardingField(fields, missingKind);
        if (missing) {
            if (typeof showToast === 'function') showToast('请先完善：' + missing, 'error');
            return { ok: false };
        }
        if (meta.title === '供应商进件') {
            var agreementInfo = resolvePaymentAgreementInfo(fields);
            if (!agreementInfo.signed) {
                if (typeof showToast === 'function') {
                    showToast('请先阅读并勾选《斗拱平台综合支付服务协议》', 'error');
                }
                return { ok: false };
            }
        }
        return { ok: true, fields: fields };
    }

    function submitOnboardingRecord(meta) {
        var ui = window.MdmUnifiedOnboardingUi;
        if (!ui || typeof ui.upsertRecord !== 'function' || typeof ui.getRecord !== 'function') {
            if (typeof showToast === 'function') showToast('进件模块未加载', 'error');
            return false;
        }
        var checked = validateOnboardingRecordReady(meta);
        if (!checked.ok) return false;
        var fields = checked.fields || {};
        var recordKey = meta.recordKey;
        var now = Date.now();
        var oldRec = ui.getRecord(recordKey) || {};
        var rec = {
            key: String(recordKey || ''),
            title: meta.title || oldRec.title || '',
            merchantShortName: meta.shortName || oldRec.merchantShortName || '',
            status: 'submitted',
            fields: cloneObj(fields),
            updatedAt: now,
            submittedAt: oldRec.submittedAt || now,
            auditChain: '门店 -> BD -> 财务 -> 汇付',
            nextAuditNode: 'BD'
        };
        ui.upsertRecord(recordKey, rec);
        var parsed = parseArchiveOnboardKey(recordKey);
        if (parsed) {
            var card = (fields && fields.card_info) || {};
            registerAutonomousHuifuMerchant(parsed.kind, parsed.entityId, {
                merchantName: meta.merchantName || meta.shortName || '',
                shortName: (fields && fields.short_name) || meta.shortName || '',
                contactMobile: (fields && fields.contact_mobile_no) || meta.contactMobile || '',
                status: '进件中',
                entityName: meta.merchantName || meta.shortName || '',
                accountName: card.account_name || '',
                cardNo: card.card_no || '',
                bankName: card.bank_name || '',
                bankBranch: card.bank_branch || ''
            });
        }
        if (typeof showToast === 'function') showToast('已提交上级审核', 'success');
        return true;
    }

    /**
     * 列表「查看」用：对齐详情页「进件信息」字段；用绑定商户/汇付目录补全空值
     */
    function buildOnboardViewFields(meta) {
        var m = meta || {};
        var summary = getOnboardingSummary(m.recordKey, m.defaults || {});
        var fields = cloneObj(summary.fields || m.defaults || {}) || {};
        var no = String(m.huifuMerchantNo || '').trim();
        var packItem = null;
        if (m.bindKind && m.bindEntityId && no && no !== '—') {
            packItem =
                listHuifuMerchants(m.bindKind, m.bindEntityId).find(function (it) {
                    return it.merchantNo === no;
                }) || null;
        }
        var looked = no && no !== '—' ? lookupHuifuMerchantByNo(no) : null;
        var src = Object.assign({}, looked || {}, packItem || {});
        if (!fields.short_name) {
            fields.short_name = src.shortName || m.shortName || m.merchantName || '';
        }
        if (!fields.receipt_name) fields.receipt_name = fields.short_name || '';
        if (!fields.contact_mobile_no) {
            fields.contact_mobile_no = src.contactMobile || m.contactMobile || '';
        }
        if (!fields.legal_mobile_no && src.contactMobile) {
            fields.legal_mobile_no = src.contactMobile;
        }
        fields.card_info = fields.card_info || {};
        if (!fields.card_info.account_name && src.accountName) {
            fields.card_info.account_name = src.accountName;
        }
        if (!fields.card_info.card_no && src.cardNo) fields.card_info.card_no = src.cardNo;
        if (!fields.card_info.bank_name && src.bankName) fields.card_info.bank_name = src.bankName;
        if (!fields.card_info.bank_branch && src.bankBranch) {
            fields.card_info.bank_branch = src.bankBranch;
        }
        if (!fields.open_license_pic && src.openLicensePic) fields.open_license_pic = true;
        fields.license_info = fields.license_info || {};
        if (!fields.license_info.code && src.licenseCode) {
            fields.license_info.code = src.licenseCode;
        }
        if (!fields.license_info.name && src.merchantName) {
            fields.license_info.name = src.merchantName;
        }
        fields.legal_info = fields.legal_info || {};
        if (!fields.legal_info.legal_name && src.legalName) {
            fields.legal_info.legal_name = src.legalName;
        }
        var payStatus = '—';
        var st = src.status || '';
        if (st === '进件成功') payStatus = '已开通';
        else if (m.merchantNoSource === '已有商户号' && no && no !== '—') payStatus = '已开通';
        var onboardStatus = archiveOnboardEnum(
            Object.assign({}, summary, { recordKey: m.recordKey }),
            onboardStatusText(m.onboardStatus)
        );
        if (st === '进件成功') onboardStatus = '进件成功';
        else if (st === '进件中') onboardStatus = '进件中';
        return {
            fields: fields,
            merchantNo: no && no !== '—' ? no : '—',
            shortName: fields.short_name || m.shortName || m.merchantName || '—',
            payStatus: payStatus,
            onboardStatus: onboardStatus
        };
    }

    function resolveOnboardViewKind(meta) {
        var m = meta || {};
        if (m.bindKind === 'store' || m.title === '门店进件' || m.subjectType === '门店') {
            return 'store';
        }
        if (m.bindKind === 'supplier' || m.title === '供应商进件' || m.subjectType === '供应商') {
            return 'supplier';
        }
        return 'store';
    }

    /** 进件列表「查看」：字段与详情页「进件信息」一致 */
    function openOnboardListViewModal(meta) {
        var m = meta || {};
        var kind = resolveOnboardViewKind(m);
        var view = buildOnboardViewFields(m);
        document.querySelectorAll('[data-archive-onboard-view="1"]').forEach(function (n) {
            n.remove();
        });
        var backdrop = el(
            'div',
            'erp-modal-backdrop erp-modal-backdrop--over-drawer'
        );
        backdrop.setAttribute('data-archive-onboard-view', '1');

        var modal = el('div', 'erp-modal erp-modal--store-wide');
        var header = el('div', 'erp-modal__header');
        header.appendChild(el('h2', 'erp-modal__title', '进件信息'));
        var acts = el('div', 'erp-modal__header-actions');
        var closeBtn = el('button', 'erp-modal__header-btn');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', '关闭');
        closeBtn.innerHTML = '&times;';
        acts.appendChild(closeBtn);
        header.appendChild(acts);

        var body = el('div', 'erp-modal__body');
        var viewFields = view.fields;
        if (kind === 'supplier') {
            viewFields = ensureSupplierOnboardingFieldsForDisplay(viewFields, {
                onboard: view.onboardStatus || m.onboardStatus,
                shortName: view.shortName || m.shortName,
                name: m.merchantName || view.shortName,
                detailAddress: (m.defaults && m.defaults.detail_addr) || '',
                phone: m.contactMobile || '',
                contactName: ''
            });
            appendGroupedSupplierOnboardingDetail(body, viewFields, {
                shortName: view.shortName,
                merchantName: m.merchantName || view.shortName,
                placeName: m.merchantName || view.shortName || m.shortName,
                merchantNo: view.merchantNo,
                payStatus: view.payStatus,
                onboardStatus: view.onboardStatus
            });
        } else {
            var grid = el('div', 'supplier-detail-grid');
            onboardingDetailCells(viewFields, kind, {
                shortName: view.shortName,
                merchantNo: view.merchantNo,
                payStatus: view.payStatus,
                onboardStatus: view.onboardStatus,
                hideVenuePhotos: undefined
            }).forEach(function (cell) {
                grid.appendChild(cell);
            });
            body.appendChild(grid);
        }

        var footer = el('div', 'erp-modal__footer');
        var okBtn = mkBtn('关闭', true);
        footer.appendChild(okBtn);

        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        backdrop.appendChild(modal);

        function shut() {
            backdrop.remove();
        }
        backdrop.addEventListener('click', function (ev) {
            if (ev.target === backdrop) shut();
        });
        closeBtn.addEventListener('click', shut);
        okBtn.addEventListener('click', shut);
        document.body.appendChild(backdrop);
    }

    function appendSetDefaultAction(wrap, opBtn, meta, refresh) {
        var m = meta || {};
        var no = String(m.huifuMerchantNo || '').trim();
        if (!m.bindKind || !m.bindEntityId || !no || no === '—') return;
        if (m.isDefault) return;
        if (!m.multiMerchant) return;
        wrap.appendChild(
            opBtn('设为默认', function () {
                var check = canSwitchHuifuDefault(m.bindKind, m.bindEntityId, m.huifuMerchantNo);
                if (!check.ok) {
                    if (typeof showToast === 'function') {
                        showToast(check.message || '暂不支持切换默认商户', 'error');
                    }
                    return;
                }
                openWarmConfirmModal(
                    '确认将「' + m.huifuMerchantNo + '」设为默认商户？',
                    function () {
                        var seed =
                            m.merchantNoSource === '自主进件'
                                ? {
                                      merchantNo: m.huifuMerchantNo,
                                      merchantName: m.merchantName,
                                      shortName: m.shortName,
                                      contactMobile: m.contactMobile,
                                      status: '进件成功',
                                      source: '自主进件'
                                  }
                                : null;
                        var res = setDefaultHuifuMerchant(
                            m.bindKind,
                            m.bindEntityId,
                            m.huifuMerchantNo,
                            seed
                        );
                        if (!res || !res.ok) {
                            if (typeof showToast === 'function') {
                                showToast((res && res.message) || '设置失败', 'error');
                            }
                            return;
                        }
                        if (typeof showToast === 'function') showToast('已设为默认商户', 'success');
                        if (typeof refresh === 'function') refresh();
                    },
                    { title: '设为默认商户', okText: '确认' }
                );
            })
        );
    }

    function makeOnboardActionCell(meta, refresh) {
        var m = meta || {};
        var wrap = el('div', 'action-links');
        function opBtn(label, onClick) {
            var btn = el('button', 'erp-link-like-btn', label);
            btn.type = 'button';
            btn.style.border = 'none';
            btn.style.background = 'transparent';
            btn.style.color = '#1677ff';
            btn.style.cursor = 'pointer';
            btn.style.padding = '0';
            btn.style.marginRight = '10px';
            btn.style.fontSize = '12px';
            btn.addEventListener('click', function (ev) {
                ev.preventDefault();
                onClick();
            });
            return btn;
        }

        /* 所有来源均支持「查看」当前行进件信息（弹窗） */
        wrap.appendChild(
            opBtn('查看', function () {
                openOnboardListViewModal(m);
            })
        );

        /*
         * 解绑规则：仅「已有商户号」可解绑；「自主进件」不可解绑（不展示解绑）
         * 已有商户号：查看 / 解绑 /（多商户非默认）设为默认
         */
        if (m.merchantNoSource === '已有商户号') {
            wrap.appendChild(
                opBtn('解绑', function () {
                    var merchantNo = m.huifuMerchantNo || '';
                    openWarmConfirmModal(
                        '确认解绑商户号「' + (merchantNo || '—') + '」？',
                        function () {
                            if (m.bindKind && m.bindEntityId) {
                                removeHuifuMerchantBind(m.bindKind, m.bindEntityId, merchantNo);
                            }
                            if (typeof showToast === 'function') showToast('已解绑商户号', 'success');
                            if (typeof refresh === 'function') refresh();
                        },
                        { title: '解绑商户号', okText: '确认解绑' }
                    );
                })
            );
            appendSetDefaultAction(wrap, opBtn, m, refresh);
            return { node: wrap };
        }

        /* 自主进件：查看 + 原进件操作；不可解绑；多商户非默认可设为默认 */
        var status = m.onboardStatus;
        var editable =
            status !== 'submitted' &&
            status !== '待BD审核' &&
            status !== '待总监审核' &&
            status !== '待财务审核' &&
            status !== '待汇付审核' &&
            status !== '审核成功';
        var submitLabel = status === '审核失败' || status === 'rejected' ? '重新提交' : '提交进件';
        if (editable) {
            wrap.appendChild(
                opBtn('删除', function () {
                    /* 进件信息列表：删除需二次确认 */
                    openWarmConfirmModal(
                        '确认删除该进件草稿？删除后不可恢复。',
                        function () {
                            if (
                                window.MdmUnifiedOnboardingUi &&
                                typeof window.MdmUnifiedOnboardingUi.removeRecord === 'function'
                            ) {
                                window.MdmUnifiedOnboardingUi.removeRecord(m.recordKey);
                                if (typeof showToast === 'function') {
                                    showToast('已删除进件草稿', 'success');
                                }
                                refresh();
                            }
                        },
                        { title: '删除进件', okText: '确认删除' }
                    );
                })
            );
            wrap.appendChild(
                opBtn('编辑', function () {
                    m.openModal(false);
                })
            );
            wrap.appendChild(
                opBtn(submitLabel, function () {
                    if (status === '审核失败' || status === 'rejected') {
                        m.openModal(false);
                        return;
                    }
                    /* 列表：先校验必填完整性，通过后再二次确认 */
                    if (!validateOnboardingRecordReady(m).ok) return;
                    openWarmConfirmModal(
                        '确认提交进件？提交后将进入审核。',
                        function () {
                            if (submitOnboardingRecord(m)) refresh();
                        },
                        { title: '提交进件', okText: '确认提交' }
                    );
                })
            );
        }
        appendSetDefaultAction(wrap, opBtn, m, refresh);
        return { node: wrap };
    }

    function buildOnboardListRow(meta, refresh) {
        var m = meta || {};
        var source = m.merchantNoSource || '自主进件';
        var defaultText = m.isDefault ? '是' : '否';
        var actionCell = makeOnboardActionCell(m, refresh);
        if (!isStoreOnboardList(m)) {
            return [
                nz(m.merchantName),
                nz(m.subjectType),
                nz(m.groupName),
                onboardStatusText(m.onboardStatus),
                nz(m.huifuMerchantNo),
                nz(defaultText),
                nz(m.settlementSubject),
                nz(m.contactMobile),
                nz(source),
                nz(m.submitTime),
                actionCell
            ];
        }
        var selfOnboard = isStoreSelfOnboardAuth(m);
        var wxAuth = selfOnboard
            ? resolveOnboardChannelAuth('wx', m.wxAuthStatus, m.onboardStatus)
            : { status: '' };
        var aliAuth = selfOnboard
            ? resolveOnboardChannelAuth('ali', m.aliAuthStatus, m.onboardStatus)
            : { status: '' };
        return [
            nz(m.merchantName),
            nz(m.subjectType),
            nz(m.groupName),
            nz(m.huifuMerchantNo),
            nz(defaultText),
            nz(m.settlementSubject),
            nz(m.settleType || normalizeOnboardSettleType(m.settlementSubject) || '—'),
            onboardStatusText(m.onboardStatus),
            resolveOnboardBalancePayStatus(m.balancePayStatus),
            makeOnboardAuthStatusCell('wx', wxAuth, m),
            makeOnboardAuthStatusCell('ali', aliAuth, m),
            nz(m.contactMobile),
            nz(source),
            nz(m.submitTime),
            actionCell
        ];
    }

    /**
     * 组装进件列表行：多商户包；尚无记录时展示一条自主进件占位行
     */
    function buildEntityOnboardListRows(opts, refresh) {
        opts = opts || {};
        var kind = opts.kind;
        var entityId = opts.entityId;
        var bound = listHuifuMerchants(kind, entityId);
        var items = bound.map(function (bm) {
            var st = bm.status || '';
            var onboardStatus = opts.onboardStatus;
            if (st === '进件成功') onboardStatus = '审核成功';
            else if (st === '进件中') onboardStatus = 'submitted';
            return {
                merchantNo: bm.merchantNo,
                contactMobile: bm.contactMobile || opts.contactMobile,
                source: bm.source || '已有商户号',
                isDefault: !!bm.isDefault,
                onboardStatus: onboardStatus,
                submitTime: bm.boundAt ? formatTs(bm.boundAt) : opts.submitTime
            };
        });
        if (!items.length) {
            items.push({
                merchantNo: String(opts.fallbackMerchantNo || '').trim() || '—',
                contactMobile: opts.contactMobile,
                source: '自主进件',
                isDefault: true,
                onboardStatus: opts.onboardStatus,
                submitTime: opts.submitTime
            });
        }
        var multi = items.length > 1;
        var refreshAll = function () {
            if (typeof refresh === 'function') refresh();
        };
        return items.map(function (it) {
            return buildOnboardListRow(
                {
                    merchantName: opts.merchantName,
                    subjectType: opts.subjectType,
                    groupName: opts.groupName,
                    onboardStatus: it.onboardStatus,
                    huifuMerchantNo: it.merchantNo,
                    isDefault: !!it.isDefault,
                    multiMerchant: multi,
                    settlementSubject: opts.settlementSubject,
                    settleType:
                        kind === 'store'
                            ? opts.settleType || normalizeOnboardSettleType(opts.settlementSubject)
                            : '',
                    balancePayStatus: kind === 'store' ? opts.balancePayStatus : '',
                    wxAuthStatus: kind === 'store' ? opts.wxAuthStatus : '',
                    aliAuthStatus: kind === 'store' ? opts.aliAuthStatus : '',
                    contactMobile: it.contactMobile,
                    merchantNoSource: it.source,
                    bindKind: kind,
                    bindEntityId: entityId,
                    submitTime: it.submitTime,
                    recordKey: opts.recordKey,
                    defaults: opts.defaults,
                    title: opts.title,
                    shortName: opts.shortName,
                    openModal: opts.openModal
                },
                refreshAll
            );
        });
    }

    /**
     * 进件信息字段（门店 / 供应商档案对齐）
     * 与统一进件表单 collectFields 对齐：执照/法人/商户/结算/场地照/协议；现有字段保留并补齐拆分项
     * @param {object} fields
     * @param {string} [kind] store | supplier
     * @param {object} [meta] { shortName, merchantNo, payStatus, onboardStatus, hideVenuePhotos, placeName }
     */
    function onboardingDetailCells(fields, kind, meta) {
        var f = fields || {};
        var m = meta || {};
        var card = f.card_info || {};
        var lic = f.license_info || {};
        var legal = f.legal_info || {};
        var shortName = f.short_name || m.shortName || '—';
        var merchantNo = m.merchantNo != null && m.merchantNo !== '' ? m.merchantNo : '—';
        var payStatus = m.payStatus != null && m.payStatus !== '' ? m.payStatus : '—';
        var onboardStatus =
            m.onboardStatus != null && m.onboardStatus !== '' ? m.onboardStatus : '未进件';
        var placeName =
            m.placeName ||
            f.place_name ||
            f.short_name ||
            m.shortName ||
            m.merchantName ||
            '—';
        var cells = [
            detailCell('商户简称', shortName),
            detailCell('汇付商户号', merchantNo),
            detailCell('余额支付', payStatus),
            detailCell('进件状态', onboardStatus),
            detailCell('小票名称', f.receipt_name || '—'),
            detailCell('实际经营地址', f.detail_addr || '—'),
            detailCell('法人手机号', f.legal_mobile_no || '—'),
            detailCell('管理员姓名', f.contact_name || legal.legal_name || '—'),
            detailCell('管理员手机号', f.contact_mobile_no || '—'),
            detailCell('管理员邮箱', f.contact_email || '—'),
            detailCellPhoto('营业执照(F07)', f.license_pic),
            detailCell('商户名称', lic.name || '—'),
            detailCell('证照编号', lic.code || '—'),
            detailCell('证照有效期开始日期', lic.start_date || '—'),
            detailCell('证照有效期截止日期', endDateText(lic.valid_date)),
            detailCell('成立日期', lic.found_date || lic.start_date || '—'),
            detailCell('省市区', addrParts(lic.address, lic.region, lic.address_detail).region || '—'),
            detailCell('详细地址', addrParts(lic.address, lic.region, lic.address_detail).detail || '—'),
            detailCellPhoto('法人身份证人像面(F02)', f.legal_cert_front_pic),
            detailCellPhoto('法人身份证国徽面(F03)', f.legal_cert_back_pic),
            detailCell('法人证件类型', legal.cert_type || '身份证'),
            detailCell('法人姓名', legal.legal_name || '—'),
            detailCell('法人证件号码', legal.id_no || '—'),
            detailCell('法人证件开始日期', legal.id_start_date || '—'),
            detailCell('法人证件截止日期', endDateText(legal.id_valid_date)),
            detailCell('省市区', addrParts(legal.legal_addr, legal.legal_region, legal.legal_addr_detail).region || '—'),
            detailCell('详细地址', addrParts(legal.legal_addr, legal.legal_region, legal.legal_addr_detail).detail || '—'),
            detailCellPhoto('开户许可证', f.open_license_pic),
            /* 与进件结算 OCR 字段对齐 */
            detailCell('开户名', card.account_name || '—'),
            detailCell('银行卡号', card.card_no || '—'),
            detailCell('开户银行', card.bank_name || '—'),
            detailCell('开户支行', card.bank_branch || '—')
        ];
        /*
         * 场地三照：供应商进件信息始终展示（对齐进件表单）；
         * 门店在进件成功后可由 hideVenuePhotos 隐藏（改到基础信息）
         */
        var showVenuePhotos = kind === 'supplier' || !m.hideVenuePhotos;
        if (showVenuePhotos) {
            cells = cells.concat([
                detailCell('经营场所名称', placeName),
                detailCellPhoto('门头/场地照(F22)', f.store_header_pic),
                detailCellPhoto('内景/工作区域照(F24)', f.store_indoor_pic),
                detailCellPhoto('收银台/前台照(F105)', f.store_cashier_desk_pic)
            ]);
        }
        /* 门店 / 供应商进件信息统一展示签订协议 */
        if (kind === 'store' || kind === 'supplier') {
            cells = cells.concat(paymentAgreementDetailCells(f));
        }
        return cells;
    }

    /**
     * 供应商进件信息：按进件表单分区展示，便于核对是否遗漏
     * 顺序对齐表单：执照 → 法人 → 商户 → 结算 → 场地 → 协议
     */
    function appendGroupedSupplierOnboardingDetail(container, fields, meta) {
        var f = fields || {};
        var m = meta || {};
        var card = f.card_info || {};
        var lic = f.license_info || {};
        var legal = f.legal_info || {};
        var shortName = f.short_name || m.shortName || '—';
        var placeName =
            m.placeName || f.place_name || f.short_name || m.shortName || m.merchantName || '—';

        function addSection(title, cells) {
            container.appendChild(sectionTitle(title));
            var grid = el('div', 'supplier-detail-grid');
            (cells || []).forEach(function (cell) {
                grid.appendChild(cell);
            });
            container.appendChild(grid);
        }

        addSection('执照信息', [
            detailCellPhoto('营业执照(F07)', f.license_pic),
            detailCell('商户名称', lic.name || '—'),
            detailCell('证照编号', lic.code || '—'),
            detailCell('证照有效期开始日期', lic.start_date || '—'),
            detailCell('证照有效期截止日期', endDateText(lic.valid_date)),
            detailCell('成立日期', lic.found_date || lic.start_date || '—'),
            detailCell('省市区', addrParts(lic.address, lic.region, lic.address_detail).region || '—'),
            detailCell('详细地址', addrParts(lic.address, lic.region, lic.address_detail).detail || '—')
        ]);
        addSection('法人信息', [
            detailCellPhoto('法人身份证人像面(F02)', f.legal_cert_front_pic),
            detailCellPhoto('法人身份证国徽面(F03)', f.legal_cert_back_pic),
            detailCell('法人证件类型', legal.cert_type || '身份证'),
            detailCell('法人姓名', legal.legal_name || '—'),
            detailCell('法人证件号码', legal.id_no || '—'),
            detailCell('法人证件开始日期', legal.id_start_date || '—'),
            detailCell('法人证件截止日期', endDateText(legal.id_valid_date)),
            detailCell('省市区', addrParts(legal.legal_addr, legal.legal_region, legal.legal_addr_detail).region || '—'),
            detailCell('详细地址', addrParts(legal.legal_addr, legal.legal_region, legal.legal_addr_detail).detail || '—')
        ]);
        addSection('商户信息', [
            detailCell('商户简称', shortName),
            detailCell('汇付商户号', m.merchantNo != null && m.merchantNo !== '' ? m.merchantNo : '—'),
            detailCell('余额支付', m.payStatus != null && m.payStatus !== '' ? m.payStatus : '—'),
            detailCell(
                '进件状态',
                m.onboardStatus != null && m.onboardStatus !== '' ? m.onboardStatus : '未进件'
            ),
            detailCell('小票名称', f.receipt_name || '—'),
            detailCell('实际经营地址', f.detail_addr || '—'),
            detailCell('法人手机号', f.legal_mobile_no || '—'),
            detailCell('管理员姓名', f.contact_name || legal.legal_name || '—'),
            detailCell('管理员手机号', f.contact_mobile_no || '—'),
            detailCell('管理员邮箱', f.contact_email || '—')
        ]);
        addSection('结算信息', [
            detailCellPhoto('开户许可证', f.open_license_pic),
            detailCell('开户名', card.account_name || '—'),
            detailCell('银行卡号', card.card_no || '—'),
            detailCell('开户银行', card.bank_name || '—'),
            detailCell('开户支行', card.bank_branch || '—')
        ]);
        addSection('门店场地', [
            detailCell('经营场所名称', placeName),
            detailCellPhoto('门头/场地照(F22)', f.store_header_pic),
            detailCellPhoto('内景/工作区域照(F24)', f.store_indoor_pic),
            detailCellPhoto('收银台/前台照(F105)', f.store_cashier_desk_pic)
        ]);
        addSection('签订协议', paymentAgreementDetailCells(f));
    }

    function rowToStore(tr) {
        var c = tr.querySelectorAll('td');
        if (c.length < 16) return null;
        var name = cellPlain(c[2]);
        var partner = cellPlain(c[3]);
        if (partner === '生鲜店' || partner === '同行店') partner = '加盟店';
        if (partner === '合作店') partner = '联营店';
        var isFP =
            partner === '加盟店' ||
            partner === '联营店' ||
            partner === '直营店' ||
            partner === '合作店' ||
            partner === '生鲜店';
        var settleType = cellPlain(c[13]);
        function attr(key, fallback) {
            var v = tr.getAttribute(key);
            if (v == null || v === '') return fallback != null ? fallback : '—';
            return v;
        }
        return {
            name: name,
            storeId: cellPlain(c[0]),
            orgId: cellPlain(c[1]),
            subjectName: cellPlain(c[1]),
            contact: cellPlain(c[6]),
            phone: cellPlain(c[7]),
            shortName:
                (window.MdmStoreSiteSlot &&
                    window.MdmStoreSiteSlot.getShortName(cellPlain(c[0]), name)) ||
                attr('data-short-name', '') ||
                name ||
                '—',
            partnerDivision: partner,
            storeType: cellPlain(c[4]),
            bd: cellPlain(c[5]),
            fulfillWarehouse: cellPlain(c[8]),
            region: attr('data-region', '—'),
            address: attr('data-address', '—'),
            latlng: attr('data-latlng', '—'),
            withdrawPhone: attr('data-withdraw', '—'),
            opStatus: cellPlain(c[9]),
            businessHours: cellPlain(c[10]),
            onboardStatus: cellPlain(c[11]),
            balancePay: cellPlain(c[12]),
            settleType: settleType,
            settleCycle: attr('data-settle-cycle', '—'),
            splitService: attr('data-split', '—'),
            storeStatus: cellStatus(c[14]),
            storeStatusSource: tr.dataset.storeStatusSource || cellStatus(c[14]),
            createTime: cellPlain(c[15]),
            onboardChannelGuess: settleType !== '—' ? '支付宝/微信（演示）' : '—',
            hasRefrigerator: false,
            hasFreezer: false,
            detailTags: [],
            isFranchiseOrPartner: isFP
        };
    }

    function storeHeroTags(store) {
        var tags = [];
        var st = store.storeStatus;
        if (st === '已启用' || st === '正常') tags.push({ kind: 'green', label: '已启用' });
        else if (['已冻结', '冻结', '已禁用', '停用'].indexOf(st) !== -1) {
            tags.push({ kind: 'gray', label: '已冻结' });
        }
        if (store.opStatus && store.opStatus !== '—') {
            tags.push({ kind: 'gray', label: store.opStatus });
        }
        return tags;
    }

    /* 详情只读展示。证照与结算的修改走右上角「编辑」，详情里不再放保存按钮。 */
    function appendEntryMaterialsSection(panel, kind, businessName) {
        panel.appendChild(sectionTitle('证照与结算'));
        var materials = window.MdmEntryMaterials;
        var saved = null;
        if (materials) {
            saved = typeof materials.loadForArchive === 'function'
                ? materials.loadForArchive(kind, businessName)
                : materials.load(kind, businessName);
        }
        var grid = el('div', 'supplier-detail-grid');
        var rows = materials && typeof materials.pairs === 'function' ? materials.pairs(saved) : [];
        if (!rows.length) {
            grid.appendChild(detailCell('证照与结算', '未填写'));
        } else {
            rows.forEach(function (pair) {
                if (pair.photo && materials && typeof materials.viewPhoto === 'function') {
                    var cell = el('div', 'supplier-detail-cell');
                    cell.appendChild(el('div', 'supplier-detail-cell__label', pair.label));
                    var body = el('div', 'supplier-detail-cell__body');
                    body.appendChild(materials.viewPhoto(pair.label, pair.uploaded));
                    cell.appendChild(body);
                    grid.appendChild(cell);
                    return;
                }
                grid.appendChild(detailCell(pair.label, pair.value));
            });
        }
        panel.appendChild(grid);
    }

    function panelStoreBase(store) {
        var p = el('div', 'supplier-detail-tab');
        p.appendChild(sectionTitle('基础信息'));

        var grid = el('div', 'supplier-detail-grid');
        var regionDisp = store.region ? store.region.replace(/\//g, ' / ') : '—';

        grid.appendChild(detailCell('门店编码', store.storeId));
        grid.appendChild(detailCell('主体名称', store.subjectName));
        grid.appendChild(detailCell('联系人', store.contact));
        grid.appendChild(detailCell('手机号码', store.phone));

        grid.appendChild(detailCell('门店名称', store.name));
        grid.appendChild(detailCell('门店简称', store.shortName));
        grid.appendChild(detailCell('门店合作类型', store.partnerDivision));
        grid.appendChild(detailCell('门店类型', store.storeType));

        grid.appendChild(detailCell('绑定BD', store.bd));
        grid.appendChild(detailCell('配送仓库', store.fulfillWarehouse));
        grid.appendChild(detailCell('省市区', regionDisp));
        grid.appendChild(detailCell('详细地址', store.address));

        grid.appendChild(detailCell('经纬度', store.latlng));
        grid.appendChild(detailCell('运营状态', store.opStatus));
        grid.appendChild(detailCellStoreHours(store.storeId));
        grid.appendChild(detailCell('进件状态', archiveOnboardEnum({}, store.onboardStatus)));
        grid.appendChild(detailCell('余额支付', store.balancePay));

        grid.appendChild(detailCell('结算类型', store.settleType));
        grid.appendChild(detailCell('结算周期', store.settleCycle));
        grid.appendChild(detailCell('分账服务', store.splitService));
        grid.appendChild(detailCellTagged('门店状态', store.storeStatus, true));
        grid.appendChild(detailCell('可提现手机号', store.withdrawPhone));

        appendArchiveVenuePhotoCells(grid, 'store', store.storeId, store.name, {
            headerRequired: true
        });

        grid.appendChild(detailCellWarehouse('门店仓库', store.fulfillWarehouse));

        var fr = el('div', 'supplier-detail-cell');
        fr.appendChild(el('div', 'supplier-detail-cell__label', '冷藏柜 / 冷冻柜'));
        var frRow = el('div', 'store-detail-fridge-row');
        frRow.appendChild(el('span', 'store-detail-yesno', '无'));
        fr.appendChild(frRow);
        grid.appendChild(fr);

        if (store.isFranchiseOrPartner) {
            grid.appendChild(detailCell('门店面积（㎡）', '—'));
            grid.appendChild(detailCell('门店楼层', '—'));
            grid.appendChild(detailCell('店门口口述视频', '—'));
            grid.appendChild(detailCell('店内口述视频', '—'));
            grid.appendChild(detailCell('门店方圆500米入住户数', '—'));
            grid.appendChild(detailCell('日均客单量', '—'));
            grid.appendChild(detailCell('店内工作人员总数', '—'));
            grid.appendChild(detailCell('实际经营者对直播业务的理解', '—'));
            grid.appendChild(detailCell('门店日常运营服务理解与配合', '—'));
            grid.appendChild(detailCell('私域直播投入产出期望', '—'));
            grid.appendChild(detailCell('私域直播/社区团购熟悉程度', '—'));
            grid.appendChild(detailCell('周边小区及居住人群描述', '—'));
            grid.appendChild(detailCell('拉到1000人信心说明', '—'));
            grid.appendChild(detailCell('特殊情况说明', '—'));
            grid.appendChild(detailCell('特殊情况配图', '—'));
        }

        grid.appendChild(detailCell('创建时间', store.createTime));
        p.appendChild(grid);
        appendEntryMaterialsSection(p, 'store', store.name);

        appendStoreReceiveSection(p, store);
        return p;
    }

    function appendStoreReceiveSection(panel, store) {
        panel.appendChild(sectionTitle('收货信息'));
        var list = listStoreReceiveAddresses(store);
        var wrap = el('div', 'store-receive-list');
        list.forEach(function (item, idx) {
            wrap.appendChild(buildReceiveAddressCard(item, idx));
        });
        panel.appendChild(wrap);
    }

    function appendSupplierReceiveSection(panel, supplier, kind) {
        var receiveKind = kind || 'supplier';
        var supplierId = supplier.id || 'unknown';
        var addBtn = mkBtn('新增地址', true);
        panel.appendChild(sectionTitleWithAction('收货地址', addBtn));

        var wrap = el('div', 'store-receive-list');
        panel.appendChild(wrap);
        var editingId = null;
        var draftItem = null;

        function persistAndRender(list) {
            ensureOneDefaultReceive(list);
            receiveSave(receiveKind, supplierId, list);
            editingId = null;
            draftItem = null;
            render();
        }

        function displayList() {
            var list = receiveLoad(receiveKind, supplierId, supplier).slice();
            if (draftItem) {
                var exists = list.some(function (it) {
                    return it.id === draftItem.id;
                });
                if (!exists) list.push(draftItem);
            }
            return list;
        }

        function readCardFields(card, baseItem) {
            var f = card._fields || {};
            return normalizeReceiveAddress(
                {
                    id: baseItem.id,
                    receiverName:
                        f.receiverName != null
                            ? readReceiveFieldValue(f.receiverName)
                            : baseItem.receiverName,
                    receiverPhone:
                        f.receiverPhone != null
                            ? readReceiveFieldValue(f.receiverPhone)
                            : baseItem.receiverPhone,
                    region: f.region != null ? readReceiveFieldValue(f.region) : baseItem.region,
                    detailAddress:
                        f.detailAddress != null
                            ? readReceiveFieldValue(f.detailAddress)
                            : baseItem.detailAddress,
                    isDefault: !!baseItem.isDefault
                },
                baseItem.id
            );
        }

        function validateReceiveFields(data) {
            if (!data.receiverName || !data.receiverPhone || !data.region || !data.detailAddress) {
                if (typeof showToast === 'function') showToast('收货信息不完整，请填写全部必填项', 'error');
                return false;
            }
            return true;
        }

        function render() {
            empty(wrap);
            var list = displayList();
            if (!list.length) {
                wrap.appendChild(emptyNote('暂无收货地址'));
                return;
            }
            list.forEach(function (item, idx) {
                var isDraft = !!(draftItem && draftItem.id === item.id);
                var isEditing = editingId === item.id || isDraft;
                var savedCount = receiveLoad(receiveKind, supplierId, supplier).length;
                var actions = el('div', 'store-receive-card__actions');
                var editOrSave = el(
                    'button',
                    'store-receive-card__link' + (isEditing ? ' store-receive-card__link--save' : ''),
                    isEditing ? '保存' : '编辑'
                );
                editOrSave.type = 'button';
                actions.appendChild(editOrSave);

                if (isDraft) {
                    var cancelLink = el('button', 'store-receive-card__link', '取消');
                    cancelLink.type = 'button';
                    cancelLink.addEventListener('click', function () {
                        draftItem = null;
                        editingId = null;
                        render();
                    });
                    actions.appendChild(cancelLink);
                } else {
                    if (!item.isDefault && !isEditing) {
                        var setDefault = el('button', 'store-receive-card__link', '设为默认');
                        setDefault.type = 'button';
                        setDefault.addEventListener('click', function () {
                            var next = receiveLoad(receiveKind, supplierId, supplier).map(function (it) {
                                it.isDefault = it.id === item.id;
                                return it;
                            });
                            persistAndRender(next);
                            if (typeof showToast === 'function') showToast('已设为默认地址', 'success');
                        });
                        actions.appendChild(setDefault);
                    }
                    if (!isEditing && !item.isDefault && savedCount > 1) {
                        var delLink = el('button', 'store-receive-card__link store-receive-card__link--danger', '删除');
                        delLink.type = 'button';
                        delLink.addEventListener('click', function () {
                            var current = receiveLoad(receiveKind, supplierId, supplier);
                            var target = null;
                            current.forEach(function (it) {
                                if (it.id === item.id) target = it;
                            });
                            if (target && target.isDefault) {
                                if (typeof showToast === 'function') showToast('默认地址不可删除', 'error');
                                return;
                            }
                            if (current.length <= 1) {
                                if (typeof showToast === 'function') showToast('至少保留一个收货地址', 'error');
                                return;
                            }
                            if (!window.confirm('确认删除该收货地址吗？')) return;
                            var next = current.filter(function (it) {
                                return it.id !== item.id;
                            });
                            persistAndRender(next);
                            if (typeof showToast === 'function') showToast('收货地址已删除', 'success');
                        });
                        actions.appendChild(delLink);
                    }
                }

                var card = buildReceiveAddressCard(item, idx, actions, isEditing);

                editOrSave.addEventListener('click', function () {
                    if (!isEditing) {
                        if (editingId || draftItem) {
                            if (typeof showToast === 'function') showToast('请先保存当前正在编辑的地址', 'error');
                            return;
                        }
                        editingId = item.id;
                        render();
                        return;
                    }
                    var data = readCardFields(card, item);
                    if (!validateReceiveFields(data)) return;

                    var next = receiveLoad(receiveKind, supplierId, supplier);
                    if (isDraft) {
                        if (data.isDefault || !next.length) {
                            next.forEach(function (it) {
                                it.isDefault = false;
                            });
                            data.isDefault = true;
                        }
                        next.push(data);
                        persistAndRender(next);
                        if (typeof showToast === 'function') showToast('收货地址已新增', 'success');
                        return;
                    }
                    next = next.map(function (it) {
                        return it.id === item.id ? data : it;
                    });
                    persistAndRender(next);
                    if (typeof showToast === 'function') showToast('地址更新成功', 'success');
                });

                wrap.appendChild(card);
                if (isEditing && card._fields && card._fields.receiverName) {
                    setTimeout(function () {
                        card._fields.receiverName.focus();
                    }, 0);
                }
            });
        }

        addBtn.addEventListener('click', function () {
            if (editingId || draftItem) {
                if (typeof showToast === 'function') showToast('请先保存当前正在编辑的地址', 'error');
                return;
            }
            var saved = receiveLoad(receiveKind, supplierId, supplier);
            draftItem = normalizeReceiveAddress(
                {
                    id: 'draft_' + Date.now(),
                    receiverName: '',
                    receiverPhone: '',
                    region: '',
                    detailAddress: '',
                    isDefault: saved.length === 0
                },
                'draft_' + Date.now()
            );
            editingId = draftItem.id;
            render();
        });

        render();
    }

    function storeHuifuAccountMeta(store) {
        /* 与供应商进件信息一致：优先绑定商户号，余额支付取列表口径 */
        var bind = getHuifuMerchantBind('store', store && store.storeId);
        if (bind && bind.merchantNo) {
            return {
                merchantNo: bind.merchantNo,
                payStatus:
                    bind.status === '进件成功'
                        ? '已开通'
                        : store && store.balancePay
                          ? store.balancePay
                          : '—',
                bound: true
            };
        }
        var id = store && store.storeId ? String(store.storeId).replace(/\s+/g, '') : '';
        var pay = store && store.balancePay != null ? String(store.balancePay).trim() : '';
        if (!pay || pay === '—' || pay === '-') pay = '未开通';
        var snap =
            window.StoreWalletDemo && typeof window.StoreWalletDemo.snapshot === 'function'
                ? window.StoreWalletDemo.snapshot()
                : null;
        return {
            merchantNo: (snap && snap.merchantNo) || (id ? 'HF-' + id : '—'),
            payStatus: pay,
            bound: false
        };
    }

    function panelStoreOnboarding(store) {
        var p = el('div', 'supplier-detail-tab');
        var recordKey = onboardRecordKey('store', store.storeId);
        var onboardingDefaults = storeOnboardingDefaults(store);

        p.appendChild(sectionTitle('进件信息'));
        var onboardingGrid = el('div', 'supplier-detail-grid');
        function renderOnboardingInfo() {
            var huifuMeta = storeHuifuAccountMeta(store);
            onboardingGrid.innerHTML = '';
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            onboardingSummary.recordKey = recordKey;
            onboardingDetailCells(onboardingSummary.fields, 'store', {
                shortName: store.shortName && store.shortName !== '—' ? store.shortName : store.name,
                merchantNo: huifuMeta.merchantNo,
                payStatus: huifuMeta.payStatus,
                onboardStatus: archiveOnboardEnum(onboardingSummary, store.onboardStatus),
                hideVenuePhotos: isOnboardingAuditSuccess(
                    onboardingSummary,
                    store.onboardStatus
                )
            }).forEach(function (cell) {
                onboardingGrid.appendChild(cell);
            });
        }
        renderOnboardingInfo();
        p.appendChild(onboardingGrid);

        p.appendChild(sectionTitle('商户进件'));
        var onboardBlock = el('div', 'store-onboard-section store-onboard-section--white');
        var bar = el('div', 'erp-actions-row supplier-detail-onboard-actions');
        var bindActions = null;
        function refreshList() {
            renderOnboardingInfo();
            renderOnboardingTable();
            if (bindActions && typeof bindActions.refresh === 'function') bindActions.refresh();
        }
        var go = mkBtn('去进件', true);
        go.addEventListener('click', function () {
            openOnboardStore(
                store.name,
                storeOnboardingDefaults(store),
                recordKey,
                {
                    onChange: refreshList
                }
            );
        });
        bar.appendChild(go);
        bindActions = mountHuifuBindActions(bar, {
            kind: 'store',
            entityId: store.storeId,
            entityName: store.name,
            onChange: refreshList
        });
        onboardBlock.appendChild(bar);
        var tableWrap = el('div');
        function renderOnboardingTable() {
            var huifuMeta = storeHuifuAccountMeta(store);
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            tableWrap.innerHTML = '';
            tableWrap.appendChild(
                dataTable(
                    STORE_ONBOARD_LIST_HEADERS,
                    buildEntityOnboardListRows(
                        {
                            kind: 'store',
                            entityId: store.storeId,
                            merchantName: store.name,
                            subjectType: '门店',
                            groupName: store.subjectName,
                            onboardStatus:
                                onboardingSummary.auditStatus ||
                                onboardingSummary.status ||
                                store.onboardStatus,
                            fallbackMerchantNo: huifuMeta.merchantNo,
                            settlementSubject: store.settleType,
                            settleType: normalizeOnboardSettleType(store.settleType),
                            balancePayStatus: store.balancePay,
                            contactMobile: store.phone,
                            submitTime: formatTs(onboardingSummary.submittedAt),
                            recordKey: recordKey,
                            defaults: onboardingDefaults,
                            title: '门店进件',
                            shortName: store.name,
                            openModal: function (forceView) {
                                openOnboardStore(store.name, storeOnboardingDefaults(store), recordKey, {
                                    forceView: !!forceView,
                                    onChange: refreshList
                                });
                            }
                        },
                        refreshList
                    )
                )
            );
        }
        renderOnboardingTable();
        onboardBlock.appendChild(tableWrap);
        onboardBlock.appendChild(
            el(
                'p',
                'erp-page__note mdm-detail-note',
                '无论是否已有汇付商户号，均可再次「去进件」或「绑定商户号」。进件审核流程：门店 → BD → 财务 → 汇付（审核操作在审核中心，MDM仅发起与保存）。'
            )
        );
        p.appendChild(onboardBlock);
        return p;
    }

    function panelStoreCustomers() {
        var root = el('div', 'supplier-detail-tab');
        root.appendChild(
            toolbarFilters(['用户ID', '手机号码'], true)
        );
        root.appendChild(
            dataTable(
                [
                    '用户ID',
                    '用户昵称',
                    '用户头像',
                    '手机号码',
                    '下单次数',
                    '累计下单金额',
                    '观看时长',
                    '用户等级',
                    '用户当前积分'
                ],
                []
            )
        );
        root.appendChild(emptyNote('暂无数据'));
        root.appendChild(fakePagination());
        return root;
    }

    /**
     * 门店档案 · 佣金明细（经营中心清分/分佣数据转 PC 档案展示）
     * 结算规则：用户支付后即生成清分（门店明细）；结算未配置门店佣金比例则不生成
     * 数据源：StoreAppBizOrders.listStoreClearing + 钱包可提现余额
     */
    function panelStoreCommission(store) {
        var root = el('div', 'supplier-detail-tab');
        var biz = window.StoreAppBizOrders;
        var orders =
            biz && typeof biz.listStoreClearing === 'function'
                ? biz.listStoreClearing()
                : ((biz && biz.list) || []).filter(function (o) {
                      return biz && typeof biz.hasStoreClearing === 'function'
                          ? biz.hasStoreClearing(o)
                          : Number(o.commission) > 0;
                  });
        var money =
            window.StoreWalletDemo && typeof window.StoreWalletDemo.money === 'function'
                ? window.StoreWalletDemo.money
                : function (n) {
                      return '¥' + Number(n || 0).toFixed(2);
                  };
        var moneyPlain = function (n) {
            return Number(n || 0).toFixed(2);
        };
        var snap =
            window.StoreWalletDemo && typeof window.StoreWalletDemo.snapshot === 'function'
                ? window.StoreWalletDemo.snapshot()
                : null;
        var withdrawable = snap ? snap.withdrawable : 0;

        /* 与经营中心同一套口径：下单日期=预到账，入账日期=实际到账 */
        function earnedOf(o) {
            return biz && typeof biz.earnedCommission === 'function'
                ? biz.earnedCommission(o)
                : Number(o.commission) || 0;
        }
        function parseDay(str) {
            var m = String(str || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (!m) return null;
            return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        }
        /* 列表时段筛选与经营中心同一天 */
        var DEMO_TODAY = (biz && biz.DEMO_TODAY) || '2026-08-03';
        var todayD = parseDay(DEMO_TODAY);
        var yestD = todayD ? new Date(todayD.getTime() - 86400000) : null;
        var weekStart = todayD ? new Date(todayD.getTime() - 6 * 86400000) : null;
        function commissionPack(dim) {
            if (biz && typeof biz.summarizeCommission === 'function') {
                return biz.summarizeCommission(orders, dim);
            }
            return {
                kind: dim === 'credit' ? '实际到账佣金' : '预到账佣金',
                totalLabel: dim === 'credit' ? '累计实际到账佣金' : '累计预到账佣金',
                periodSuffix: dim === 'credit' ? '到账' : '预到账',
                total: { amt: 0, cnt: 0 },
                today: { amt: 0, cnt: 0 },
                yest: { amt: 0, cnt: 0 },
                week: { amt: 0, cnt: 0 },
                month: { amt: 0, cnt: 0 }
            };
        }
        function periodText(sum) {
            return money(sum.amt) + ' / ' + sum.cnt + '单';
        }
        var commDim = 'order';
        var dimSwitch = el('div', 'store-comm-dim');
        dimSwitch.setAttribute('role', 'tablist');
        [
            ['order', '下单日期'],
            ['credit', '入账时间']
        ].forEach(function (item) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'store-comm-dim__btn' + (item[0] === commDim ? ' is-active' : '');
            btn.setAttribute('data-dim', item[0]);
            btn.textContent = item[1];
            dimSwitch.appendChild(btn);
        });
        var dimHint = el('div', 'store-comm-dim__hint', '预到账佣金');
        var summaryHost = el('div', 'store-comm-summary');
        function paintCommissionSummary() {
            var pack = commissionPack(commDim);
            dimHint.textContent = pack.kind;
            summaryHost.innerHTML = '';
            summaryHost.appendChild(
                summaryBar([
                    ['可提现账户余额', money(withdrawable)],
                    [pack.totalLabel, money(pack.total.amt)],
                    ['单数', String(pack.total.cnt) + ' 单']
                ])
            );
            var suffix = pack.periodSuffix;
            summaryHost.appendChild(
                summaryBar([
                    ['今日' + suffix, periodText(pack.today)],
                    ['昨日' + suffix, periodText(pack.yest)],
                    ['本周' + suffix, periodText(pack.week)],
                    ['本月' + suffix, periodText(pack.month)]
                ])
            );
        }
        function syncCommDim(dim) {
            commDim = dim === 'credit' ? 'credit' : 'order';
            state.dateField = commDim;
            dimSwitch.querySelectorAll('.store-comm-dim__btn').forEach(function (node) {
                node.classList.toggle('is-active', node.getAttribute('data-dim') === commDim);
            });
            paintCommissionSummary();
            state.page = 1;
            render();
        }
        dimSwitch.addEventListener('click', function (e) {
            var btn = e.target.closest('[data-dim]');
            if (!btn || btn.getAttribute('data-dim') === commDim) return;
            syncCommDim(btn.getAttribute('data-dim'));
        });
        paintCommissionSummary();
        root.appendChild(dimSwitch);
        root.appendChild(dimHint);
        root.appendChild(summaryHost);

        /* 结算状态：待结算 | 结算中 | 已结算 | 结算失败 | 已取消；无清分展示 — */
        var COMM_HEADERS = [
            '订单编号',
            '下单日期',
            '联系人',
            '手机号',
            '会员码',
            '履约方式',
            '购买商品',
            '实付金额',
            '退款金额',
            '所得佣金',
            '订单状态',
            '结算状态',
            '支付时间',
            '配送时间',
            '完成时间',
            '结算时间',
            '备注'
        ];

        /* dateField：按下单/支付/配送/完成/结算日期做时段筛选；custom 用自定义起止日 */
        var state = {
            dateField: 'order',
            range: '30d',
            dateStart: '',
            dateEnd: '',
            status: 'all',
            keyword: '',
            page: 1,
            pageSize: 20
        };

        function ledgerFilterField(labelText, control) {
            var grp = el('div', 'store-ledger-filter__field');
            if (labelText) {
                grp.appendChild(el('label', 'store-ledger-filter__label', labelText));
            }
            grp.appendChild(control);
            return grp;
        }
        function ledgerSelect(options, minWidth) {
            var sel = document.createElement('select');
            sel.className = 'store-ledger-filter__control';
            if (minWidth) sel.style.minWidth = minWidth;
            (options || []).forEach(function (opt) {
                var o = document.createElement('option');
                o.value = opt[0];
                o.textContent = opt[1];
                sel.appendChild(o);
            });
            return sel;
        }
        function ledgerIconBtn(label, primary, svgPath) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className =
                'store-ledger-filter__btn' + (primary ? ' store-ledger-filter__btn--primary' : '');
            btn.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
                svgPath +
                '</svg><span>' +
                label +
                '</span>';
            return btn;
        }

        var filterPanel = el('div', 'store-ledger-filter');
        var filterRow = el('div', 'store-ledger-filter__row');
        /* 组合筛：日期字段 + 时段枚举 + 日期区间（区间随枚举联动） */
        var dateCombo = el('div', 'store-comm-date-combo');
        var rangeSelect = ledgerSelect(
            [
                ['all', '全部'],
                ['today', '今天'],
                ['yesterday', '昨天'],
                ['7d', '近7天'],
                ['30d', '近1个月'],
                ['6m', '6个月'],
                ['1y', '近一年'],
                ['custom', '自定义时间范围']
            ],
            '130px'
        );
        rangeSelect.value = state.range;
        rangeSelect.setAttribute('aria-label', '时段');
        dateCombo.appendChild(rangeSelect);

        var dateRange = el('div', 'store-ledger-daterange store-comm-date-combo__range');
        dateRange.innerHTML =
            '<svg class="store-ledger-daterange__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
            '<rect x="3" y="5" width="18" height="16" rx="2"/>' +
            '<path d="M3 10h18M8 3v4M16 3v4"/>' +
            '</svg>';
        var dateStart = document.createElement('input');
        dateStart.type = 'date';
        dateStart.className = 'store-ledger-daterange__input';
        dateStart.setAttribute('aria-label', '开始日期');
        var dateSep = el('span', 'store-ledger-daterange__sep', '—');
        var dateEnd = document.createElement('input');
        dateEnd.type = 'date';
        dateEnd.className = 'store-ledger-daterange__input';
        dateEnd.setAttribute('aria-label', '结束日期');
        dateRange.appendChild(dateStart);
        dateRange.appendChild(dateSep);
        dateRange.appendChild(dateEnd);
        dateCombo.appendChild(dateRange);
        filterRow.appendChild(dateCombo);

        var statusSelect = ledgerSelect(
            [
                ['all', '全部'],
                ['pending_ship', '待发货'],
                ['store_receive', '待收货'],
                ['user_fulfill', '待提货/待收货'],
                ['done', '已完成'],
                ['failed', '已关闭']
            ],
            '160px'
        );
        filterRow.appendChild(ledgerFilterField('订单状态', statusSelect));

        var kwInput = document.createElement('input');
        kwInput.type = 'text';
        kwInput.className = 'store-ledger-filter__control';
        kwInput.placeholder = '手机号/订单号/会员码/昵称/商品';
        kwInput.style.minWidth = '220px';
        filterRow.appendChild(ledgerFilterField('关键词', kwInput));

        var actions = el('div', 'store-ledger-filter__actions');
        var searchBtn = ledgerIconBtn(
            '查询',
            true,
            '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5" stroke-linecap="round"/>'
        );
        var resetBtn = ledgerIconBtn(
            '重置',
            false,
            '<path d="M4 4v6h6" stroke-linecap="round" stroke-linejoin="round"/>' +
                '<path d="M20 20v-6h-6" stroke-linecap="round" stroke-linejoin="round"/>' +
                '<path d="M5 19A9 9 0 0019 6.3" stroke-linecap="round"/>' +
                '<path d="M19 5A9 9 0 005 17.7" stroke-linecap="round"/>'
        );
        actions.appendChild(searchBtn);
        actions.appendChild(resetBtn);
        filterPanel.appendChild(filterRow);
        filterPanel.appendChild(actions);
        root.appendChild(filterPanel);

        var tableHost = el('div', 'store-wallet-ledger-host');
        root.appendChild(tableHost);
        var emptyHost = el('div');
        root.appendChild(emptyHost);
        var pageHost = el('div', 'store-ledger-page-host');
        root.appendChild(pageHost);

        function daysAgo(n) {
            if (!todayD) return null;
            return new Date(todayD.getTime() - n * 86400000);
        }
        function monthsAgo(n) {
            if (!todayD) return null;
            return new Date(todayD.getFullYear(), todayD.getMonth() - n, todayD.getDate());
        }
        function orderDateByField(order) {
            if (state.dateField === 'credit') {
                if (!order || order.settleStatus !== '已结算') return null;
                return parseDay(order.settleTime);
            }
            return parseDay(order.date || order.dayKey || order.payTime);
        }
        function dayKeyStr(d) {
            if (!d) return '';
            var y = d.getFullYear();
            var m = String(d.getMonth() + 1);
            var day = String(d.getDate());
            if (m.length < 2) m = '0' + m;
            if (day.length < 2) day = '0' + day;
            return y + '-' + m + '-' + day;
        }
        /** 时段枚举 → 起止日期（演示基准日 DEMO_TODAY） */
        function boundsForRange(rangeKey) {
            if (!todayD) return { start: '', end: '' };
            var end = todayD;
            var start = todayD;
            if (rangeKey === 'all') return { start: '', end: '' };
            if (rangeKey === 'today') {
                start = todayD;
                end = todayD;
            } else if (rangeKey === 'yesterday') {
                start = yestD || todayD;
                end = yestD || todayD;
            } else if (rangeKey === '7d') {
                start = weekStart || daysAgo(6);
                end = todayD;
            } else if (rangeKey === '30d') {
                start = daysAgo(29);
                end = todayD;
            } else if (rangeKey === '6m') {
                start = monthsAgo(6);
                end = todayD;
            } else if (rangeKey === '1y') {
                start = monthsAgo(12);
                end = todayD;
            } else if (rangeKey === 'custom') {
                /* 自定义：清空区间，由用户手动选择 */
                return { start: '', end: '' };
            }
            return { start: dayKeyStr(start), end: dayKeyStr(end) };
        }
        function applyRangePreset() {
            var b = boundsForRange(rangeSelect.value);
            if (!b) return;
            dateStart.value = b.start;
            dateEnd.value = b.end;
            state.dateStart = b.start;
            state.dateEnd = b.end;
        }
        rangeSelect.addEventListener('change', function () {
            applyRangePreset();
        });
        function onManualDateEdit() {
            if (rangeSelect.value !== 'custom') {
                rangeSelect.value = 'custom';
                state.range = 'custom';
            }
        }
        dateStart.addEventListener('change', onManualDateEdit);
        dateEnd.addEventListener('change', onManualDateEdit);
        applyRangePreset();

        function inRange(order) {
            var d = orderDateByField(order);
            if (state.dateField === 'credit' && !d) return false;
            var start = String(state.dateStart || '').trim();
            var end = String(state.dateEnd || '').trim();
            if (!start && !end) return true;
            if (!d) return false;
            var key = dayKeyStr(d);
            if (start && key < start) return false;
            if (end && key > end) return false;
            return true;
        }
        function matchStatus(order) {
            var api = window.StoreAppBizOrders || {};
            if (state.status === 'all') return true;
            if (state.status === 'store_receive') {
                return typeof api.isStoreReceiveOrder === 'function'
                    ? api.isStoreReceiveOrder(order)
                    : order.status === 'store_receive';
            }
            if (state.status === 'user_fulfill') {
                return typeof api.isUserFulfillOrder === 'function'
                    ? api.isUserFulfillOrder(order)
                    : order.status === 'pending_pickup' || order.status === 'pending_receipt';
            }
            return order.status === state.status;
        }
        function matchKeyword(order) {
            var kw = String(state.keyword || '').trim().toLowerCase();
            if (!kw) return true;
            var hay = [
                order.phone,
                order.id,
                order.verifyCode,
                order.nick,
                order.contact,
                order.goods
            ].join(' ');
            return hay.toLowerCase().indexOf(kw) >= 0;
        }
        function filteredOrders() {
            return orders.filter(function (o) {
                return inRange(o) && matchStatus(o) && matchKeyword(o);
            });
        }

        function render() {
            empty(tableHost);
            empty(emptyHost);
            empty(pageHost);
            var list = filteredOrders();
            var total = list.length;
            var maxPage = Math.max(1, Math.ceil(total / state.pageSize) || 1);
            if (state.page > maxPage) state.page = maxPage;
            var startIdx = (state.page - 1) * state.pageSize;
            var pageList = list.slice(startIdx, startIdx + state.pageSize);
            var headers = COMM_HEADERS.slice();
            headers[1] = state.dateField === 'credit' ? '入账时间' : '下单日期';
            var rows = pageList.map(function (o) {
                var dateCell =
                    state.dateField === 'credit'
                        ? o.settleTime || '—'
                        : o.date || o.dayKey || '—';
                return [
                    o.id,
                    dateCell,
                    o.contact || '—',
                    o.phone || '—',
                    o.verifyCode || '—',
                    o.shipMode || '—',
                    o.goods || '—',
                    moneyPlain(o.paid),
                    moneyPlain(o.refund),
                    moneyPlain(earnedOf(o)),
                    (window.StoreAppBizOrders &&
                    typeof window.StoreAppBizOrders.orderStatusText === 'function'
                        ? window.StoreAppBizOrders.orderStatusText(o)
                        : o.statusText) || '—',
                    o.settleStatus || '—',
                    o.payTime || '—',
                    o.deliveryTime || '—',
                    o.finishTime || '—',
                    o.settleTime || '—',
                    o.remark || '—'
                ];
            });
            tableHost.appendChild(dataTable(headers, rows));
            if (!total) {
                var box = el('div', 'store-empty store-empty--illus');
                var emptyText = state.dateField === 'credit' ? '暂无已入账佣金' : '暂无清分数据';
                var emptyHint =
                    state.dateField === 'credit'
                        ? '仅已结算并写入结算时间的订单计入实际到账'
                        : '结算未配置门店佣金比例时，支付后不会生成门店明细';
                box.innerHTML =
                    '<div class="store-empty__icon" aria-hidden="true"></div>' +
                    '<div class="store-empty__text">' +
                    emptyText +
                    '</div>' +
                    '<div class="store-empty__hint">' +
                    emptyHint +
                    '</div>';
                emptyHost.appendChild(box);
            }
            pageHost.appendChild(
                buildPaginationBar({
                    total: total,
                    page: state.page,
                    pageSize: state.pageSize,
                    onPage: function (p) {
                        state.page = p;
                        render();
                    },
                    onPageSize: function (size) {
                        state.pageSize = size;
                        state.page = 1;
                        render();
                    }
                })
            );
        }

        searchBtn.addEventListener('click', function () {
            state.dateField = commDim;
            state.range = rangeSelect.value || '30d';
            state.dateStart = dateStart.value || '';
            state.dateEnd = dateEnd.value || '';
            state.status = statusSelect.value || 'all';
            state.keyword = kwInput.value || '';
            state.page = 1;
            render();
        });
        resetBtn.addEventListener('click', function () {
            commDim = 'order';
            state.dateField = 'order';
            state.range = '30d';
            state.status = 'all';
            state.keyword = '';
            state.page = 1;
            dimSwitch.querySelectorAll('.store-comm-dim__btn').forEach(function (node) {
                node.classList.toggle('is-active', node.getAttribute('data-dim') === 'order');
            });
            paintCommissionSummary();
            rangeSelect.value = '30d';
            applyRangePreset();
            statusSelect.value = 'all';
            kwInput.value = '';
            render();
        });
        render();
        return root;
    }

    /** 门店档案 · 账户信息（口径对齐门店 APP「我的钱包」） */
    function panelStoreAccount(store) {
        var root = el('div', 'supplier-detail-tab');
        var money =
            window.StoreWalletDemo && typeof window.StoreWalletDemo.money === 'function'
                ? window.StoreWalletDemo.money
                : function (n) {
                      return '¥' + Number(n || 0).toFixed(2);
                  };

        function resolveRule() {
            if (
                window.StoreAccountConfig &&
                typeof window.StoreAccountConfig.resolve === 'function'
            ) {
                return window.StoreAccountConfig.resolve(store && store.storeId);
            }
            return null;
        }

        function render() {
            empty(root);
            var snap =
                window.StoreWalletDemo && typeof window.StoreWalletDemo.snapshot === 'function'
                    ? window.StoreWalletDemo.snapshot()
                    : null;
            var rule = resolveRule();

            var account =
                window.StoreAccountConfig &&
                typeof window.StoreAccountConfig.depositStatus === 'function'
                    ? window.StoreAccountConfig.depositStatus(store && store.storeId, store && store.name)
                    : null;
            var depositActual = account ? account.depositActual : snap ? snap.depositActual : 2000;
            var depositRequired = account ? account.depositRequired : snap ? snap.depositRequired : 2000;
            var depositGap = account ? account.depositGap : snap ? snap.depositGap : 0;
            var available = snap ? snap.available : 0;
            var goodsQuota = snap ? snap.goodsQuota : 0;
            var goodsPaid = snap ? snap.goodsQuotaPaid : goodsQuota;
            var goodsRequired =
                snap && snap.goodsQuotaRequired != null
                    ? snap.goodsQuotaRequired
                    : rule
                      ? rule.goodsQuotaRequired
                      : 8000;
            var goodsNeedFill =
                snap && snap.goodsNeedFill != null
                    ? snap.goodsNeedFill
                    : Math.max(0, Number(goodsRequired) - Number(goodsPaid));
            var withdrawable = snap ? snap.withdrawable : 0;
            var pending = snap ? snap.pending : 0;
            /* 与门店 APP 钱包一致：总金额 = 保证金余额 + 余额账户余额；保证金可提款固定 0 */
            var totalAmount = Number(depositActual || 0) + Number(available || 0);
            var depositWithdrawable = 0;

            var storeDisabled =
                store &&
                (store.storeStatusSource === '已禁用' || store.storeStatusSource === '停用');
            function mkManualAdjustBtn(accountType) {
                var btn = el('button', 'store-summary-bar__action-btn', '手动调账');
                btn.type = 'button';
                btn.addEventListener('click', function () {
                    openManualAdjustModal(accountType, money, function () {
                        render();
                        refreshOpenStoreLedgerPanel();
                    }, store);
                });
                return btn;
            }
            var unfreezeBtn = el('button', 'store-summary-bar__action-btn', '解冻');
            unfreezeBtn.type = 'button';
            if (!storeDisabled) {
                unfreezeBtn.disabled = true;
                unfreezeBtn.title = '仅符合保证金解冻条件的冻结门店可操作';
            } else if (!(Number(depositActual) > 0)) {
                unfreezeBtn.disabled = true;
                unfreezeBtn.title = '暂无保证金余额可解冻';
            }
            unfreezeBtn.addEventListener('click', function () {
                if (!storeDisabled) {
                    if (typeof showToast === 'function') {
                        showToast('该门店不符合保证金解冻条件', 'error');
                    }
                    return;
                }
                if (!(Number(depositActual) > 0)) return;
                var tip = '确认将保证金余额 ' + money(depositActual) + ' 解冻为可提现？';
                openWarmConfirmModal(tip, function () {
                    if (
                        !window.StoreWalletDemo ||
                        typeof window.StoreWalletDemo.unfreezeDeposit !== 'function'
                    ) {
                        if (typeof showToast === 'function') showToast('解冻能力未就绪', 'error');
                        return;
                    }
                    var ownDeposit =
                        window.StoreAccountConfig &&
                        typeof window.StoreAccountConfig.isWalletStore === 'function' &&
                        !window.StoreAccountConfig.isWalletStore(store && store.storeId, store && store.name);
                    if (ownDeposit && typeof window.StoreAccountConfig.saveStoreOverride === 'function') {
                        window.StoreAccountConfig.saveStoreOverride(store.storeId, { depositActual: 0 });
                        if (typeof showToast === 'function') {
                            showToast('已解冻本店保证金 ' + money(depositActual), 'success');
                        }
                        render();
                        if (window.MdmErpLists && typeof window.MdmErpLists.repaintStoreCommerce === 'function') {
                            window.MdmErpLists.repaintStoreCommerce();
                        }
                        return;
                    }
                    var result = window.StoreWalletDemo.unfreezeDeposit(depositActual, {
                        remark: '门店档案·已禁用门店解冻保证金至可提现'
                    });
                    if (!result || !result.ok) {
                        if (typeof showToast === 'function') {
                            showToast((result && result.message) || '解冻失败', 'error');
                        }
                        return;
                    }
                    if (typeof showToast === 'function') {
                        showToast(
                            '已解冻 ' + money(result.amount) + ' 至可提现',
                            'success'
                        );
                    }
                    render();
                    if (window.MdmErpLists && typeof window.MdmErpLists.repaintStoreCommerce === 'function') {
                        window.MdmErpLists.repaintStoreCommerce();
                    }
                }, { okText: '确认解冻' });
            });

            var cfgEntryBtn = el('button', 'store-account-cfg-entry', '账户配置');
            cfgEntryBtn.type = 'button';
            cfgEntryBtn.addEventListener('click', function () {
                openStoreAccountConfigModal(store, money, function () {
                    render();
                });
            });
            root.appendChild(sectionTitleWithAction('账户总计', cfgEntryBtn));
            root.appendChild(
                summaryBar([
                    ['总金额', money(totalAmount)],
                    ['可提现金额', money(withdrawable)]
                ])
            );

            var depositActions = el('div', 'store-summary-bar__actions');
            depositActions.appendChild(unfreezeBtn);
            depositActions.appendChild(mkManualAdjustBtn('保证金账户'));

            root.appendChild(sectionTitle('保证金账户'));
            root.appendChild(
                summaryBar([
                    ['余额', money(depositActual), depositActions],
                    ['可提款', money(depositWithdrawable)],
                    ['应保有', money(depositRequired)],
                    ['需补金额', money(depositGap)]
                ])
            );

            root.appendChild(sectionTitle('余额账户'));
            root.appendChild(
                summaryBar([
                    ['余额', money(available), mkManualAdjustBtn('余额账户')],
                    ['货款', money(goodsQuota)],
                    ['可提款', money(withdrawable)],
                    ['在途', money(pending)]
                ])
            );
            root.appendChild(
                summaryBar([
                    ['货款应缴', money(goodsRequired)],
                    ['货款已缴', money(goodsPaid)],
                    ['货款需补', money(goodsNeedFill)]
                ])
            );
        }

        render();
        return root;
    }

    function closeStoreAccountConfigModal() {
        document.querySelectorAll('[data-archive-account-cfg="1"]').forEach(function (n) {
            n.remove();
        });
    }

    function closeManualAdjustModal() {
        document.querySelectorAll('[data-archive-manual-adjust="1"]').forEach(function (n) {
            n.remove();
        });
    }

    var storeLedgerPanelRef = null;

    function refreshOpenStoreLedgerPanel() {
        if (storeLedgerPanelRef && typeof storeLedgerPanelRef.refreshStoreLedger === 'function') {
            storeLedgerPanelRef.refreshStoreLedger();
        }
    }

    /**
     * 手动调账原因：账户 × 调账方向 对应账变类型（与账变记录枚举对齐）+「其他」
     * 余额增加≈收入/划拨入；余额减少≈支出/划拨出；保证金额外只保留本账户会落账的类型
     */
    var MANUAL_ADJUST_REASONS = {
        余额账户: {
            增加: ['首次充值', '佣金结算', '充值', '提现回退', '退款', '保证金解冻'],
            减少: ['提现', '进货支付', '售后/责任类扣款', '佣金回退', '保证金补缴']
        },
        保证金账户: {
            增加: ['保证金入账', '保证金补缴'],
            减少: ['售后/责任类扣款', '保证金解冻']
        }
    };

    function bindManualAdjustMedia(host) {
        var images = [];
        var video = null;
        var listEl = el('div', 'store-adjust-upload__list');
        var addBtn = el('button', 'store-adjust-upload__add');
        addBtn.type = 'button';
        addBtn.innerHTML = '<span>+</span><em>上传</em>';
        var fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = 'image/jpeg,image/png,image/gif,image/webp,video/mp4,video/quicktime';
        fileInput.multiple = true;
        fileInput.className = 'store-adjust-upload__file';
        var countEl = el('div', 'store-adjust-upload__count', '图片 0/9 · 视频 0/1');
        var tip = el(
            'div',
            'store-adjust-upload__tip',
            '图片支持 jpg、png、gif、webp，单张不超过 2MB；视频支持 mp4、mov，不超过 20MB'
        );
        var IMAGE_MAX = 2 * 1024 * 1024;
        var VIDEO_MAX = 20 * 1024 * 1024;

        function fileExt(name) {
            var m = String(name || '')
                .toLowerCase()
                .match(/\.([a-z0-9]+)$/);
            return m ? m[1] : '';
        }
        function isAllowedImage(file) {
            var ext = fileExt(file && file.name);
            return (
                /image\/(jpeg|png|gif|webp)/i.test((file && file.type) || '') ||
                /^(jpe?g|png|gif|webp)$/.test(ext)
            );
        }
        function isAllowedVideo(file) {
            var ext = fileExt(file && file.name);
            return (
                /video\/(mp4|quicktime|x-m4v)/i.test((file && file.type) || '') ||
                /^(mp4|mov|m4v)$/.test(ext)
            );
        }

        function revoke(item) {
            if (item && item.url && String(item.url).indexOf('blob:') === 0) {
                try {
                    URL.revokeObjectURL(item.url);
                } catch (err) {
                    /* ignore */
                }
            }
        }

        function snapshot() {
            var list = images.slice();
            if (video) list.push(video);
            return list;
        }

        function render() {
            empty(listEl);
            images.forEach(function (item, idx) {
                var thumb = el('div', 'store-adjust-upload__item');
                var img = document.createElement('img');
                img.src = item.url;
                img.alt = item.name || '';
                thumb.appendChild(img);
                thumb.title = '点击放大查看';
                thumb.addEventListener('click', function (ev) {
                    if (ev.target.closest('.store-adjust-upload__remove')) return;
                    openPhotoLightbox(item.url, item.name || '查看图片', 'image');
                });
                var rm = el('button', 'store-adjust-upload__remove', '×');
                rm.type = 'button';
                rm.setAttribute('aria-label', '删除图片');
                rm.addEventListener('click', function () {
                    revoke(item);
                    images.splice(idx, 1);
                    render();
                });
                thumb.appendChild(rm);
                listEl.appendChild(thumb);
            });
            if (video) {
                var vThumb = el('div', 'store-adjust-upload__item is-video');
                var v = document.createElement('video');
                v.src = video.url;
                v.muted = true;
                vThumb.appendChild(v);
                vThumb.appendChild(el('span', 'store-adjust-upload__badge', '视频'));
                vThumb.title = '点击放大查看';
                vThumb.addEventListener('click', function (ev) {
                    if (ev.target.closest('.store-adjust-upload__remove')) return;
                    openPhotoLightbox(video.url, video.name || '查看视频', 'video');
                });
                var vRm = el('button', 'store-adjust-upload__remove', '×');
                vRm.type = 'button';
                vRm.setAttribute('aria-label', '删除视频');
                vRm.addEventListener('click', function () {
                    revoke(video);
                    video = null;
                    render();
                });
                vThumb.appendChild(vRm);
                listEl.appendChild(vThumb);
            }
            addBtn.style.display = images.length >= 9 && video ? 'none' : '';
            listEl.appendChild(addBtn);
            countEl.textContent =
                '图片 ' + images.length + '/9 · 视频 ' + (video ? 1 : 0) + '/1';
        }

        addBtn.addEventListener('click', function () {
            fileInput.value = '';
            fileInput.click();
        });
        fileInput.addEventListener('change', function () {
            Array.prototype.forEach.call(fileInput.files || [], function (file) {
                if (isAllowedImage(file)) {
                    if (images.length >= 9) {
                        if (typeof showToast === 'function') showToast('图片最多 9 张', 'error');
                        return;
                    }
                    if (file.size > IMAGE_MAX) {
                        if (typeof showToast === 'function') showToast('单张图片不能超过 2MB', 'error');
                        return;
                    }
                    images.push({
                        kind: 'image',
                        name: file.name,
                        size: file.size,
                        url: URL.createObjectURL(file)
                    });
                    return;
                }
                if (isAllowedVideo(file)) {
                    if (video) {
                        if (typeof showToast === 'function') showToast('视频只能上传 1 个', 'error');
                        return;
                    }
                    if (file.size > VIDEO_MAX) {
                        if (typeof showToast === 'function') showToast('视频不能超过 20MB', 'error');
                        return;
                    }
                    video = {
                        kind: 'video',
                        name: file.name,
                        size: file.size,
                        url: URL.createObjectURL(file)
                    };
                    return;
                }
                if (typeof showToast === 'function') {
                    showToast('仅支持 jpg/png/gif/webp 图片或 mp4/mov 视频', 'error');
                }
            });
            render();
        });

        host.appendChild(listEl);
        host.appendChild(fileInput);
        host.appendChild(countEl);
        host.appendChild(tip);
        render();
        return {
            snapshot: snapshot,
            destroy: function () {
                images.forEach(revoke);
                revoke(video);
                images = [];
                video = null;
            }
        };
    }

    function currentBackendOperator() {
        var user = typeof getCurrentUser === 'function' ? getCurrentUser() : null;
        if (user) {
            var name = user.name || user.realName || user.nickname || user.username || '';
            var account = user.account || user.username || user.loginName || user.id || '';
            if (name && account && String(name) !== String(account)) return name + ' / ' + account;
            if (name) return name;
            if (account) return account;
        }
        return '超级管理员 / admin';
    }

    function renderLedgerRemarkCell(row) {
        var wrap = el('div', 'store-ledger-remark');
        var text = String(row.remark || '').trim();
        var media = row.media || [];
        if (text) wrap.appendChild(el('div', 'store-ledger-remark__text', text));
        if (media.length) {
            var rowEl = el('div', 'store-ledger-remark__media');
            media.forEach(function (m) {
                var item = el(
                    'span',
                    'store-ledger-remark__thumb' + (m.kind === 'video' ? ' is-video' : '')
                );
                if (m.kind === 'video') {
                    if (m.url) {
                        var v = document.createElement('video');
                        v.src = m.url;
                        v.muted = true;
                        item.appendChild(v);
                    }
                    item.appendChild(el('em', '', '视频'));
                } else if (m.url) {
                    var img = document.createElement('img');
                    img.src = m.url;
                    img.alt = m.name || '';
                    item.appendChild(img);
                } else {
                    item.appendChild(el('em', '', '图'));
                }
                if (m.url) {
                    item.setAttribute('role', 'button');
                    item.tabIndex = 0;
                    item.title = '点击放大查看';
                    item.addEventListener('click', function () {
                        openPhotoLightbox(
                            m.url,
                            m.name || (m.kind === 'video' ? '查看视频' : '查看图片'),
                            m.kind === 'video' ? 'video' : 'image'
                        );
                    });
                    item.addEventListener('keydown', function (ev) {
                        if (ev.key !== 'Enter' && ev.key !== ' ') return;
                        ev.preventDefault();
                        item.click();
                    });
                }
                rowEl.appendChild(item);
            });
            wrap.appendChild(rowEl);
        }
        if (!text && !media.length) wrap.appendChild(el('div', 'store-ledger-remark__text', '—'));
        return { node: wrap };
    }

    function openManualAdjustModal(presetAccount, moneyFn, onDone, store) {
        closeManualAdjustModal();
        var money =
            typeof moneyFn === 'function'
                ? moneyFn
                : function (n) {
                      return '¥' + Number(n || 0).toFixed(2);
                  };
        var account =
            presetAccount === '保证金账户' || presetAccount === '余额账户'
                ? presetAccount
                : '余额账户';
        var direction = '增加';

        var backdrop = el('div', 'erp-modal-backdrop erp-modal-backdrop--over-drawer');
        backdrop.setAttribute('data-archive-manual-adjust', '1');

        var modal = el('div', 'erp-modal erp-modal--account-cfg erp-modal--manual-adjust');
        var header = el('div', 'erp-modal__header');
        header.appendChild(el('h2', 'erp-modal__title', '手动调账'));
        var acts = el('div', 'erp-modal__header-actions');
        var closeBtn = el('button', 'erp-modal__header-btn');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', '关闭');
        closeBtn.innerHTML = '&times;';
        acts.appendChild(closeBtn);
        header.appendChild(acts);

        var body = el('div', 'erp-modal__body');
        body.appendChild(
            el(
                'div',
                'store-account-cfg__banner',
                '调账金额为平台基本户与所选门店账户之间划拨：增加由平台基本户划入，减少由所选账户出账到平台基本户。'
            )
        );

        function fieldRow(labelText, required) {
            var row = el('div', 'store-account-cfg__row store-adjust__row');
            var lab = el('div', 'store-account-cfg__label');
            if (required) {
                var star = el('span', 'store-adjust__required', '*');
                lab.appendChild(star);
            }
            lab.appendChild(document.createTextNode(labelText));
            row.appendChild(lab);
            var ctrl = el('div', 'store-account-cfg__control store-adjust__control');
            row.appendChild(ctrl);
            body.appendChild(row);
            return ctrl;
        }

        function mkRadio(name, value, label, checked) {
            var lab = el('label', 'store-adjust__radio');
            var inp = document.createElement('input');
            inp.type = 'radio';
            inp.name = name;
            inp.value = value;
            if (checked) inp.checked = true;
            lab.appendChild(inp);
            lab.appendChild(document.createTextNode(label));
            return lab;
        }

        function selectedValue(name) {
            var n = backdrop.querySelector('input[name="' + name + '"]:checked');
            return n ? n.value : '';
        }

        var acctCtrl = fieldRow('账户', true);
        var acctRadios = el('div', 'store-adjust__radios');
        acctRadios.appendChild(mkRadio('store-adjust-acct', '余额账户', '余额账户', account === '余额账户'));
        acctRadios.appendChild(mkRadio('store-adjust-acct', '保证金账户', '保证金账户', account === '保证金账户'));
        acctCtrl.appendChild(acctRadios);

        var dirCtrl = fieldRow('调账方向', true);
        var dirRadios = el('div', 'store-adjust__radios');
        dirRadios.appendChild(mkRadio('store-adjust-dir', '增加', '增加', true));
        dirRadios.appendChild(mkRadio('store-adjust-dir', '减少', '减少', false));
        dirCtrl.appendChild(dirRadios);

        var amtCtrl = fieldRow('调账金额', true);
        var amtWrap = el('div', 'store-adjust__amount');
        amtWrap.appendChild(el('span', 'store-adjust__amount-prefix', '¥'));
        var amtInput = el('input', 'erp-input');
        amtInput.type = 'number';
        amtInput.min = '0.01';
        amtInput.step = '0.01';
        amtInput.placeholder = '请输入调账金额';
        amtWrap.appendChild(amtInput);
        amtCtrl.appendChild(amtWrap);
        var pathHint = el('div', 'store-adjust__path', '划拨路径：平台基本户 → 余额账户（入账）');
        amtCtrl.appendChild(pathHint);

        var reasonCtrl = fieldRow('调账原因', true);
        var reasonRadios = el('div', 'store-adjust__radios');
        reasonCtrl.appendChild(reasonRadios);
        var reasonExtra = el('input', 'erp-input store-adjust__reason-extra');
        reasonExtra.type = 'text';
        reasonExtra.placeholder = '请写明具体调账原因';
        reasonExtra.style.display = 'none';
        reasonCtrl.appendChild(reasonExtra);

        var remarkCtrl = fieldRow('备注', false);
        var remarkInput = el('input', 'erp-input');
        remarkInput.type = 'text';
        remarkInput.maxLength = 100;
        remarkInput.placeholder = '选填，最多 100 个字符';
        remarkCtrl.appendChild(remarkInput);
        var remarkCount = el('div', 'store-adjust__count', '0/100');
        remarkCtrl.appendChild(remarkCount);
        remarkInput.addEventListener('input', function () {
            if (remarkInput.value.length > 100) remarkInput.value = remarkInput.value.slice(0, 100);
            remarkCount.textContent = String(remarkInput.value.length) + '/100';
        });

        var mediaCtrl = fieldRow('图片/视频', false);
        var mediaBind = bindManualAdjustMedia(mediaCtrl);

        function fillReasons() {
            var acctNow = selectedValue('store-adjust-acct') || account;
            var dirNow = selectedValue('store-adjust-dir') || direction;
            var prev = selectedValue('store-adjust-reason');
            var list =
                (MANUAL_ADJUST_REASONS[acctNow] && MANUAL_ADJUST_REASONS[acctNow][dirNow]) || [];
            empty(reasonRadios);
            var keep = prev && (list.indexOf(prev) >= 0 || prev === '其他');
            list.forEach(function (name, i) {
                reasonRadios.appendChild(
                    mkRadio('store-adjust-reason', name, name, keep ? prev === name : i === 0)
                );
            });
            reasonRadios.appendChild(
                mkRadio('store-adjust-reason', '其他', '其他', keep && prev === '其他')
            );
            toggleReasonExtra();
        }

        function toggleReasonExtra() {
            var isOther = selectedValue('store-adjust-reason') === '其他';
            reasonExtra.style.display = isOther ? '' : 'none';
            if (!isOther) reasonExtra.value = '';
        }

        function syncPathHint() {
            var acctNow = selectedValue('store-adjust-acct') || account;
            var dirNow = selectedValue('store-adjust-dir') || direction;
            var path =
                dirNow === '减少'
                    ? '划拨路径：' + acctNow + ' → 平台基本户（出账）'
                    : '划拨路径：平台基本户 → ' + acctNow + '（入账）';
            pathHint.textContent =
                acctNow === '余额账户' && dirNow === '减少'
                    ? path + '。已冻结金额不能调出。'
                    : path;
        }

        acctRadios.addEventListener('change', function () {
            fillReasons();
            syncPathHint();
        });
        dirRadios.addEventListener('change', function () {
            fillReasons();
            syncPathHint();
        });
        reasonRadios.addEventListener('change', toggleReasonExtra);
        fillReasons();
        syncPathHint();

        var footer = el('div', 'erp-modal__footer');
        var cancelBtn = mkBtn('取消', false);
        var okBtn = mkBtn('确认', true);
        footer.appendChild(cancelBtn);
        footer.appendChild(okBtn);

        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        backdrop.appendChild(modal);

        function shut(keepMedia) {
            if (!keepMedia && mediaBind && typeof mediaBind.destroy === 'function') {
                mediaBind.destroy();
            }
            closeManualAdjustModal();
        }
        backdrop.addEventListener('click', function (ev) {
            if (ev.target === backdrop) shut();
        });
        closeBtn.addEventListener('click', shut);
        cancelBtn.addEventListener('click', shut);
        okBtn.addEventListener('click', function () {
            var acctNow = selectedValue('store-adjust-acct');
            var dirNow = selectedValue('store-adjust-dir');
            var reason = selectedValue('store-adjust-reason');
            var amt = Number(amtInput.value);
            if (!acctNow) {
                if (typeof showToast === 'function') showToast('请选择账户', 'error');
                return;
            }
            if (!dirNow) {
                if (typeof showToast === 'function') showToast('请选择调账方向', 'error');
                return;
            }
            if (!(amt > 0) || Number.isNaN(amt)) {
                if (typeof showToast === 'function') showToast('请输入正确的调账金额', 'error');
                return;
            }
            if (!reason) {
                if (typeof showToast === 'function') showToast('请选择调账原因', 'error');
                return;
            }
            var reasonDetail = String(reasonExtra.value || '').trim();
            if (reason === '其他' && !reasonDetail) {
                if (typeof showToast === 'function') showToast('请写明具体调账原因', 'error');
                return;
            }
            var ownDeposit =
                acctNow === '保证金账户' &&
                store &&
                window.StoreAccountConfig &&
                typeof window.StoreAccountConfig.isWalletStore === 'function' &&
                !window.StoreAccountConfig.isWalletStore(store.storeId, store.name) &&
                typeof window.StoreAccountConfig.adjustDeposit === 'function';
            if (ownDeposit) {
                var adjusted = window.StoreAccountConfig.adjustDeposit(
                    store.storeId,
                    store.name,
                    dirNow === '减少' ? -amt : amt
                );
                if (!adjusted || !adjusted.ok) {
                    if (typeof showToast === 'function') {
                        showToast((adjusted && adjusted.message) || '调账失败', 'error');
                    }
                    return;
                }
                shut(true);
                if (typeof showToast === 'function') {
                    showToast('已' + dirNow + money(amt) + '（保证金账户）', 'success');
                }
                if (window.MdmErpLists && typeof window.MdmErpLists.repaintStoreCommerce === 'function') {
                    window.MdmErpLists.repaintStoreCommerce();
                }
                if (typeof onDone === 'function') onDone();
                return;
            }
            if (
                !window.StoreWalletDemo ||
                typeof window.StoreWalletDemo.applyManualAdjust !== 'function'
            ) {
                if (typeof showToast === 'function') showToast('调账能力未就绪', 'error');
                return;
            }
            var result = window.StoreWalletDemo.applyManualAdjust(acctNow, dirNow, amt, {
                reason: reason,
                reasonDetail: reasonDetail,
                remark: String(remarkInput.value || '').trim().slice(0, 100),
                operator: currentBackendOperator(),
                media: mediaBind && typeof mediaBind.snapshot === 'function' ? mediaBind.snapshot() : []
            });
            if (!result || !result.ok) {
                if (typeof showToast === 'function') {
                    showToast((result && result.message) || '调账失败', 'error');
                }
                return;
            }
            shut(true);
            if (typeof showToast === 'function') {
                showToast(
                    '已' + dirNow + money(result.amount) + '（' + acctNow + '）',
                    'success'
                );
            }
            if (acctNow === '保证金账户' && window.MdmErpLists && typeof window.MdmErpLists.repaintStoreCommerce === 'function') {
                window.MdmErpLists.repaintStoreCommerce();
            }
            if (typeof onDone === 'function') onDone();
        });

        document.body.appendChild(backdrop);
        setTimeout(function () {
            amtInput.focus();
        }, 0);
    }

    /** 门店个性化账户配置弹框（优先于平台通用配置） */
    function openStoreAccountConfigModal(store, moneyFn, onDone) {
        closeStoreAccountConfigModal();
        var money =
            typeof moneyFn === 'function'
                ? moneyFn
                : function (n) {
                      return '¥' + Number(n || 0).toFixed(2);
                  };
        var snap =
            window.StoreWalletDemo && typeof window.StoreWalletDemo.snapshot === 'function'
                ? window.StoreWalletDemo.snapshot()
                : null;
        var rule =
            window.StoreAccountConfig && typeof window.StoreAccountConfig.resolve === 'function'
                ? window.StoreAccountConfig.resolve(store && store.storeId)
                : null;
        var depositState =
            window.StoreAccountConfig &&
            typeof window.StoreAccountConfig.depositStatus === 'function'
                ? window.StoreAccountConfig.depositStatus(store && store.storeId, store && store.name)
                : null;
        var depositRequired = depositState
            ? depositState.depositRequired
            : snap
              ? snap.depositRequired
              : 2000;
        var goodsRequired =
            snap && snap.goodsQuotaRequired != null
                ? snap.goodsQuotaRequired
                : rule
                  ? rule.goodsQuotaRequired
                  : 8000;
        var goodsPaid = snap ? snap.goodsQuotaPaid : 0;
        var depSource = depositState && depositState.depositSource === 'store' ? '本店个性化' : '平台通用';
        var goodsSource = rule && rule.goodsSource === 'store' ? '本店个性化' : '平台通用';

        var backdrop = el(
            'div',
            'erp-modal-backdrop erp-modal-backdrop--over-drawer'
        );
        backdrop.setAttribute('data-archive-account-cfg', '1');

        var modal = el('div', 'erp-modal erp-modal--account-cfg');
        var header = el('div', 'erp-modal__header');
        header.appendChild(el('h2', 'erp-modal__title', '账户配置'));
        var acts = el('div', 'erp-modal__header-actions');
        var closeBtn = el('button', 'erp-modal__header-btn');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', '关闭');
        closeBtn.innerHTML = '&times;';
        acts.appendChild(closeBtn);
        header.appendChild(acts);

        var body = el('div', 'erp-modal__body');
        body.appendChild(
            el('div', 'store-account-cfg__banner', '个性化账户配置（优先于平台通用配置）')
        );

        var depRow = el('div', 'store-account-cfg__row');
        depRow.appendChild(el('div', 'store-account-cfg__label', '保证金应保有'));
        var depCtrl = el('div', 'store-account-cfg__control');
        var depInput = el('input', 'erp-input');
        depInput.type = 'number';
        depInput.min = '0';
        depInput.step = '0.01';
        depInput.value = String(depositRequired);
        depCtrl.appendChild(depInput);
        depCtrl.appendChild(el('span', 'store-account-cfg__unit', '元'));
        depCtrl.appendChild(
            el(
                'span',
                'store-account-cfg__meta',
                '当前来源：' +
                    depSource +
                    '；余额 ' +
                    money(depositState ? depositState.depositActual : snap ? snap.depositActual : 0) +
                    (depositState && depositState.released ? '，已达到应保有' : '，未达到应保有')
            )
        );
        depRow.appendChild(depCtrl);
        body.appendChild(depRow);

        var goodsRow = el('div', 'store-account-cfg__row');
        goodsRow.appendChild(el('div', 'store-account-cfg__label', '货款应缴'));
        var goodsCtrl = el('div', 'store-account-cfg__control');
        var goodsInput = el('input', 'erp-input');
        goodsInput.type = 'number';
        goodsInput.min = '0';
        goodsInput.step = '0.01';
        goodsInput.value = String(goodsRequired);
        goodsCtrl.appendChild(goodsInput);
        goodsCtrl.appendChild(el('span', 'store-account-cfg__unit', '元'));
        goodsCtrl.appendChild(
            el(
                'span',
                'store-account-cfg__meta',
                '当前来源：' + goodsSource + '；已缴 ' + money(goodsPaid)
            )
        );
        goodsRow.appendChild(goodsCtrl);
        body.appendChild(goodsRow);

        body.appendChild(
            el(
                'div',
                'store-account-cfg__tip',
                '重置应保有后，按新应保有补足保证金（需补=应保有−余额）。重置货款后，需补足=货款应缴−已缴。'
            )
        );

        var footer = el('div', 'erp-modal__footer');
        var cancelBtn = mkBtn('取消', false);
        var okBtn = mkBtn('确认重置', true);
        footer.appendChild(cancelBtn);
        footer.appendChild(okBtn);

        modal.appendChild(header);
        modal.appendChild(body);
        modal.appendChild(footer);
        backdrop.appendChild(modal);

        function shut() {
            closeStoreAccountConfigModal();
        }
        backdrop.addEventListener('click', function (ev) {
            if (ev.target === backdrop) shut();
        });
        closeBtn.addEventListener('click', shut);
        cancelBtn.addEventListener('click', shut);
        okBtn.addEventListener('click', function () {
            var depV = Number(depInput.value);
            var goodsV = Number(goodsInput.value);
            if (!(depV >= 0) || Number.isNaN(depV)) {
                if (typeof showToast === 'function') showToast('请输入有效应保有金额', 'error');
                return;
            }
            if (!(goodsV >= 0) || Number.isNaN(goodsV)) {
                if (typeof showToast === 'function') showToast('请输入有效货款应缴金额', 'error');
                return;
            }
            if (
                window.StoreAccountConfig &&
                typeof window.StoreAccountConfig.saveStoreOverride === 'function'
            ) {
                window.StoreAccountConfig.saveStoreOverride(store.storeId, {
                    depositRequired: depV,
                    goodsQuotaRequired: goodsV
                });
            }
            var walletStore =
                window.StoreAccountConfig &&
                typeof window.StoreAccountConfig.isWalletStore === 'function' &&
                window.StoreAccountConfig.isWalletStore(store && store.storeId, store && store.name);
            if (walletStore) {
                var depResult =
                    window.StoreWalletDemo &&
                    typeof window.StoreWalletDemo.applyStoreDepositRequired === 'function'
                        ? window.StoreWalletDemo.applyStoreDepositRequired(depV)
                        : { ok: false, message: '钱包能力未就绪' };
                if (!depResult.ok) {
                    if (typeof showToast === 'function') {
                        showToast(depResult.message || '应保有重置失败', 'error');
                    }
                    return;
                }
            }
            var goodsResult =
                window.StoreWalletDemo &&
                typeof window.StoreWalletDemo.applyStoreGoodsQuotaRequired === 'function'
                    ? window.StoreWalletDemo.applyStoreGoodsQuotaRequired(goodsV)
                    : { ok: false, message: '钱包能力未就绪' };
            if (!goodsResult.ok) {
                if (typeof showToast === 'function') {
                    showToast(goodsResult.message || '货款重置失败', 'error');
                }
                return;
            }
            shut();
            var after =
                window.StoreAccountConfig &&
                typeof window.StoreAccountConfig.depositStatus === 'function'
                    ? window.StoreAccountConfig.depositStatus(store.storeId, store.name)
                    : null;
            var commerce =
                window.LfLowMargin && typeof window.LfLowMargin.commerceLabel === 'function'
                    ? window.LfLowMargin.commerceLabel({ storeId: store.storeId, name: store.name })
                    : null;
            if (typeof showToast === 'function') {
                showToast(
                    '已重置：保证金' +
                        (after && after.released
                            ? '已达到应保有'
                            : '未达应保有，需补 ' + money(after ? after.depositGap : 0)) +
                        (commerce && commerce.text === '正常' ? '，经营限制状态正常' : '，经营限制状态为受限') +
                        '，货款需补足 ' +
                        money(goodsResult.needFill),
                    'success'
                );
            }
            if (window.MdmErpLists && typeof window.MdmErpLists.repaintStoreCommerce === 'function') {
                window.MdmErpLists.repaintStoreCommerce();
            }
            if (typeof onDone === 'function') onDone();
        });

        document.body.appendChild(backdrop);
    }

    /**
     * 门店 APP 钱包·账户明细 → MDM 账变记录
     * 账户类型只记本方【余额账户】【保证金账户】，按该账户增减落账。
     * 资金方向 = 收入 / 支出 / 划拨；资金来源/去向 = 门店 APP「交易方」（收入看来源，支出看去向）。
     * 资金划拨仍按原链路出双分录，不改生成规则。
     */
    function mapStoreLedgerCorpBank(item) {
        var bank = String((item && (item.bankName || item.settleBankName)) || '').trim();
        var tail = String((item && (item.bankTail || item.cardTail || item.settleCardTail)) || '').trim();
        if (!bank || !tail) {
            var snap =
                window.StoreWalletDemo && typeof window.StoreWalletDemo.snapshot === 'function'
                    ? window.StoreWalletDemo.snapshot()
                    : null;
            var settle = (snap && snap.settleAccount) || {};
            if (!bank) bank = String(settle.bankName || '').trim();
            if (!tail) tail = String(settle.cardTail || '').trim();
        }
        if (bank && tail) return bank + '(' + tail + ')';
        if (bank) return bank;
        return '';
    }

    function mapStoreLedgerBizType(rawType) {
        var t = String(rawType || '');
        var map = {
            保证金划拨入账: '保证金入账',
            保证金补齐: '保证金补缴',
            平台佣金: '佣金结算',
            佣金入账: '佣金结算',
            订单佣金: '佣金结算',
            提现申请: '提现',
            售后问责: '售后/责任类扣款',
            售后赔付: '售后/责任类扣款',
            保证金出账: '售后/责任类扣款',
            保证金划拨出账: '售后/责任类扣款',
            余额支付: '进货支付',
            进货退款: '退款'
        };
        var mapped = map[t] || t || '—';
        if (mapped.indexOf('其他') === 0 && mapped !== '其他' && mapped.charAt(2) !== '(') {
            return '其他(' + mapped.slice(2) + ')';
        }
        return mapped;
    }

    function mapStoreLedgerDirection(item) {
        /* 手动调账：平台基本户 ↔ 所选门店账户划拨，资金方向一律记划拨 */
        if (item && item.manualAdjust) return '划拨';
        var biz = mapStoreLedgerBizType(item && item.type);
        if (biz === '保证金补缴' || (item && item.dir === 'lock')) {
            /* 双分录：余额出账=支出，保证金进账=划拨 */
            if (mapStoreLedgerAccountType(item) === '余额账户') return '支出';
            return '划拨';
        }
        if (biz === '保证金解冻' || (item && item.dir === 'unlock')) {
            return '划拨';
        }
        if (item && item.dir === 'in') return '收入';
        if (item && item.dir === 'out') return '支出';
        return '—';
    }

    /** 本方记账主体：只落余额账户 / 保证金账户 */
    function mapStoreLedgerAccountType(item) {
        var a = String((item && item.account) || '').trim();
        var pay = String((item && (item.payMethod || item.channel)) || '').trim();
        var type = String((item && item.type) || '');
        var biz = mapStoreLedgerBizType(type);
        if (a.indexOf('保证金') >= 0 && a.indexOf('余额') < 0) return '保证金账户';
        if (a.indexOf('余额') >= 0) return '余额账户';
        if (pay === '保证金账户' || (pay.indexOf('保证金') >= 0 && pay.indexOf('余额') < 0)) {
            return '保证金账户';
        }
        if (pay === '余额账户' || pay.indexOf('余额') >= 0) return '余额账户';
        if (biz === '保证金入账' || type === '保证金划拨入账' || biz === '保证金补缴') {
            return '保证金账户';
        }
        return '余额账户';
    }

    /** 资金来源（收入 / 划拨）：渠道、商户、本方划出钱包 */
    function mapStoreLedgerFundSource(item) {
        var m = String((item && (item.payMethod || item.channel)) || '').trim();
        if (
            m === '平台' ||
            m === '余额账户' ||
            m === '保证金账户' ||
            m === '余额账户/保证金账户'
        ) {
            return m;
        }
        if (m) return m;
        var no = String((item && item.channelNo) || '');
        if (/^WX/i.test(no)) return '微信';
        if (/^ALI|ZFB/i.test(no)) return '支付宝';
        var corp = mapStoreLedgerCorpBank(item);
        if (corp) return corp;
        return '—';
    }

    /** 资金去向（支出）：平台 / 商户 / 到账银行 */
    function mapStoreLedgerFundDest(item) {
        var biz = mapStoreLedgerBizType(item && item.type);
        if (biz === '提现' || biz === '提现回退') {
            var bank = mapStoreLedgerCorpBank(item);
            if (bank) return bank;
            var wa = String((item && item.account) || '').trim();
            if (wa && wa.indexOf('资金到账') < 0 && wa.indexOf('余额') < 0 && wa.indexOf('保证金') < 0) {
                return wa;
            }
            return '—';
        }
        var a = String((item && item.account) || '').trim();
        if (a && a.indexOf('余额') < 0 && a.indexOf('保证金') < 0 && a.indexOf('资金到账') < 0) {
            return a;
        }
        if (biz === '佣金回退' && a) return a;
        if (biz === '保证金补缴') return '保证金账户';
        return '平台';
    }

    /** 资金来源/去向：与门店 APP「交易方」同值 */
    function mapStoreLedgerPayWay(item) {
        if (item && item.manualAdjust) return '平台基本户';
        var biz = mapStoreLedgerBizType(item && item.type);
        var dir = mapStoreLedgerDirection(item);
        if (biz === '提现' || dir === '支出') return mapStoreLedgerFundDest(item);
        return mapStoreLedgerFundSource(item);
    }

    /** 本方账户实际增减，仅用于推算变前 / 变后 */
    function mapStoreLedgerChangeDir(item) {
        if (item && item.manualAdjust) {
            return item.dir === 'out' ? '减少' : '增加';
        }
        var bizDir = mapStoreLedgerDirection(item);
        if (bizDir === '支出') return '减少';
        if (bizDir === '收入') return '增加';
        var accountType = mapStoreLedgerAccountType(item);
        if (item && item.dir === 'unlock') {
            return accountType === '保证金账户' ? '减少' : '增加';
        }
        if (item && item.dir === 'lock') {
            return accountType === '保证金账户' ? '增加' : '减少';
        }
        if (item && item.dir === 'out') return '减少';
        return '增加';
    }

    function mapStoreLedgerOperator(item) {
        if (item && item.operator) return String(item.operator);
        var biz = mapStoreLedgerBizType(item && item.type);
        var dir = mapStoreLedgerDirection(item);
        if (dir === '划拨') return '系统';
        if (
            biz === '售后/责任类扣款' ||
            biz === '保证金入账' ||
            biz === '保证金补缴' ||
            biz === '佣金结算' ||
            biz === '提现回退' ||
            biz === '退款'
        ) {
            return '系统';
        }
        return '门店管理员';
    }

    /**
     * 账变状态：成功 / 处理中 / 失败
     * 提现一经发起不可撤销，无「已撤销」态
     */
    function mapStoreLedgerStatus(item) {
        var raw = item && (item.ledgerStatus || item.status);
        if (raw === '已撤销') return '失败';
        if (raw === '成功' || raw === '处理中' || raw === '失败') return raw;
        var ws = item && item.withdrawStatus;
        if (ws === 'pending' || ws === 'processing') return '处理中';
        if (ws === 'failed' || ws === 'fail') return '失败';
        if (ws === 'success' || ws === 'done') return '成功';
        var biz = mapStoreLedgerBizType(item && item.type);
        var remark = String((item && item.remark) || '');
        if (biz === '提现' || (item && item.type === '提现申请')) {
            if (/失败/.test(remark)) return '失败';
            if (/已完成|成功到账/.test(remark)) return '成功';
            return '处理中';
        }
        if (item && item.type === '余额支付' && item.payStatus === 'pending') return '处理中';
        if (/充值失败|提现失败/.test(remark)) return '失败';
        return '成功';
    }

    function storeLedgerAffectsBalance(status) {
        return status === '成功' || status === '处理中';
    }

    function formatStoreLedgerAmount(changeDir, amount, moneyFn) {
        var n = Number(amount) || 0;
        var body = moneyFn(n);
        if (changeDir === '减少') return '-' + body;
        if (changeDir === '增加') return '+' + body;
        return body;
    }

    /** 按时间正序推算各钱包账户变前 / 变后余额 */
    function enrichStoreLedgerRows(ledgers, moneyFn) {
        var list = (ledgers || []).slice().sort(function (a, b) {
            return String(a.time || '').localeCompare(String(b.time || ''));
        });
        var bal = { 余额账户: 0, 保证金账户: 0 };
        return list.map(function (item) {
            var accountType = mapStoreLedgerAccountType(item);
            var payWay = mapStoreLedgerPayWay(item);
            var bizType = mapStoreLedgerBizType(item.type);
            var dir = mapStoreLedgerDirection(item);
            var changeDir = mapStoreLedgerChangeDir(item);
            var status = mapStoreLedgerStatus(item);
            var amt = Number(item.amount) || 0;
            var before = bal[accountType] || 0;
            var after = before;
            if (storeLedgerAffectsBalance(status)) {
                after = changeDir === '减少' ? before - amt : before + amt;
                bal[accountType] = after;
            }
            return {
                accountType: accountType,
                payWay: payWay,
                time: item.time || '—',
                bizType: bizType,
                direction: dir,
                beforeText: moneyFn(before),
                amountText: formatStoreLedgerAmount(changeDir, amt, moneyFn),
                afterText: moneyFn(after),
                status: status,
                bizNo: item.bizNo || '—',
                channelNo: item.channelNo || '—',
                operator: mapStoreLedgerOperator(item),
                remark: item.remark || '—',
                media: Array.isArray(item.media) ? item.media : []
            };
        });
    }

    /** 门店档案 · 账变记录（一级 Tab，位于账户信息右侧） */
    function panelStoreLedger() {
        var root = el('div', 'supplier-detail-tab');
        root.setAttribute('data-store-ledger-panel', '1');
        storeLedgerPanelRef = root;
        var money =
            window.StoreWalletDemo && typeof window.StoreWalletDemo.money === 'function'
                ? window.StoreWalletDemo.money
                : function (n) {
                      return '¥' + Number(n || 0).toFixed(2);
                  };

        var enriched = [];
        function reloadLedgerData() {
            var snap =
                window.StoreWalletDemo && typeof window.StoreWalletDemo.snapshot === 'function'
                    ? window.StoreWalletDemo.snapshot()
                    : null;
            enriched = enrichStoreLedgerRows(snap && snap.ledgers ? snap.ledgers : [], money);
            /* 列表默认新在前 */
            enriched.sort(function (a, b) {
                return String(b.time || '').localeCompare(String(a.time || ''));
            });
        }
        reloadLedgerData();

        var LEDGER_HEADERS = [
            '账户类型',
            '资金方向',
            '资金来源/去向',
            '账变类型',
            '变前金额',
            '变动金额',
            '变后余额',
            '发生时间',
            '状态',
            '业务单号',
            '交易流水',
            '操作人',
            '说明'
        ];

        /* 资金方向 → 账变类型枚举（与门店 APP 钱包账户明细对齐） */
        var LEDGER_BIZ_TYPES_BY_DIR = {
            /* 收入无「支付退回」：支付失败整笔状态为失败，未入账则无回退 */
            收入: ['首次充值', '保证金入账', '佣金结算', '充值', '提现回退', '退款', '异议补款', '异议退回', '异议补差', '其他'],
            支出: ['提现', '进货支付', '售后/责任类扣款', '佣金回退', '异议冲减', '保证金补缴', '其他'],
            划拨: ['保证金补缴', '保证金解冻', '其他']
        };
        var LEDGER_BIZ_TYPES_ALL = [];
        ['收入', '支出', '划拨'].forEach(function (dirKey) {
            LEDGER_BIZ_TYPES_BY_DIR[dirKey].forEach(function (name) {
                if (LEDGER_BIZ_TYPES_ALL.indexOf(name) < 0) LEDGER_BIZ_TYPES_ALL.push(name);
            });
        });

        /* 筛选排版对齐参考图：标签+控件横排，日期区间带日历图标，查询/重置右下角带图标 */
        function ledgerFilterField(labelText, control) {
            var grp = el('div', 'store-ledger-filter__field');
            grp.appendChild(el('label', 'store-ledger-filter__label', labelText));
            grp.appendChild(control);
            return grp;
        }
        function ledgerSelect(options, minWidth) {
            var sel = document.createElement('select');
            sel.className = 'store-ledger-filter__control';
            if (minWidth) sel.style.minWidth = minWidth;
            (options || []).forEach(function (opt) {
                var o = document.createElement('option');
                o.value = opt[0];
                o.textContent = opt[1];
                sel.appendChild(o);
            });
            return sel;
        }
        function ledgerIconBtn(label, primary, svgPath) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className =
                'store-ledger-filter__btn' + (primary ? ' store-ledger-filter__btn--primary' : '');
            btn.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
                svgPath +
                '</svg><span>' +
                label +
                '</span>';
            return btn;
        }

        var filterPanel = el('div', 'store-ledger-filter');
        var filterRow = el('div', 'store-ledger-filter__row');

        var acctSelect = ledgerSelect(
            [
                ['', '全部'],
                ['余额账户', '余额账户'],
                ['保证金账户', '保证金账户']
            ],
            '160px'
        );
        filterRow.appendChild(ledgerFilterField('账户类型', acctSelect));

        var dateRange = el('div', 'store-ledger-daterange');
        dateRange.innerHTML =
            '<svg class="store-ledger-daterange__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
            '<rect x="3" y="5" width="18" height="16" rx="2"/>' +
            '<path d="M3 10h18M8 3v4M16 3v4"/>' +
            '</svg>';
        var dateStart = document.createElement('input');
        dateStart.type = 'date';
        dateStart.className = 'store-ledger-daterange__input';
        dateStart.setAttribute('aria-label', '开始日期');
        var dateSep = el('span', 'store-ledger-daterange__sep', '—');
        var dateEnd = document.createElement('input');
        dateEnd.type = 'date';
        dateEnd.className = 'store-ledger-daterange__input';
        dateEnd.setAttribute('aria-label', '结束日期');
        dateRange.appendChild(dateStart);
        dateRange.appendChild(dateSep);
        dateRange.appendChild(dateEnd);
        filterRow.appendChild(ledgerFilterField('选择日期', dateRange));

        var dirSelect = ledgerSelect(
            [
                ['', '全部'],
                ['收入', '收入'],
                ['支出', '支出'],
                ['划拨', '划拨']
            ],
            '100px'
        );
        filterRow.appendChild(ledgerFilterField('资金方向', dirSelect));

        var payWayOpts = [['', '全部']];
        var payWaySeen = {};
        ['余额账户', '保证金账户', '平台', '平台基本户', '支付宝', '微信'].forEach(function (name) {
            payWaySeen[name] = true;
            payWayOpts.push([name, name]);
        });
        enriched.forEach(function (row) {
            var name = String(row.payWay || '').trim();
            if (!name || name === '—' || payWaySeen[name]) return;
            payWaySeen[name] = true;
            payWayOpts.push([name, name]);
        });
        var payWaySelect = ledgerSelect(payWayOpts, '140px');
        filterRow.appendChild(ledgerFilterField('资金来源/去向', payWaySelect));

        var typeSelect = ledgerSelect([], '160px');
        filterRow.appendChild(ledgerFilterField('账变类型', typeSelect));

        function fillBizTypeOptions(dir, keepValue) {
            var prev = keepValue ? String(typeSelect.value || '') : '';
            var list = dir && LEDGER_BIZ_TYPES_BY_DIR[dir] ? LEDGER_BIZ_TYPES_BY_DIR[dir] : LEDGER_BIZ_TYPES_ALL;
            typeSelect.innerHTML = '';
            var allOpt = document.createElement('option');
            allOpt.value = '';
            allOpt.textContent = '全部';
            typeSelect.appendChild(allOpt);
            list.forEach(function (name) {
                var o = document.createElement('option');
                o.value = name;
                o.textContent = name;
                typeSelect.appendChild(o);
            });
            if (prev && list.indexOf(prev) >= 0) typeSelect.value = prev;
            else typeSelect.value = '';
        }
        fillBizTypeOptions('', false);
        dirSelect.addEventListener('change', function () {
            fillBizTypeOptions(dirSelect.value, false);
        });

        var statusSelect = ledgerSelect(
            [
                ['', '全部'],
                ['成功', '成功'],
                ['处理中', '处理中'],
                ['失败', '失败']
            ],
            '100px'
        );
        filterRow.appendChild(ledgerFilterField('状态', statusSelect));

        var bizInput = document.createElement('input');
        bizInput.type = 'text';
        bizInput.className = 'store-ledger-filter__control';
        bizInput.placeholder = '请输入';
        bizInput.style.minWidth = '140px';
        filterRow.appendChild(ledgerFilterField('业务单号', bizInput));

        var actions = el('div', 'store-ledger-filter__actions');
        var searchBtn = ledgerIconBtn(
            '查询',
            true,
            '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5" stroke-linecap="round"/>'
        );
        var resetBtn = ledgerIconBtn(
            '重置',
            false,
            '<path d="M4 4v6h6" stroke-linecap="round" stroke-linejoin="round"/>' +
                '<path d="M20 20v-6h-6" stroke-linecap="round" stroke-linejoin="round"/>' +
                '<path d="M5 19A9 9 0 0019 6.3" stroke-linecap="round"/>' +
                '<path d="M19 5A9 9 0 005 17.7" stroke-linecap="round"/>'
        );
        actions.appendChild(searchBtn);
        actions.appendChild(resetBtn);

        filterPanel.appendChild(filterRow);
        filterPanel.appendChild(actions);
        root.appendChild(filterPanel);

        var tableHost = el('div', 'store-wallet-ledger-host');
        root.appendChild(tableHost);
        var emptyHost = el('div');
        root.appendChild(emptyHost);
        var pageHost = el('div', 'store-ledger-page-host');
        root.appendChild(pageHost);

        var pageState = { page: 1, pageSize: 20 };

        function rowDate(timeStr) {
            var m = String(timeStr || '').match(/^(\d{4}-\d{2}-\d{2})/);
            return m ? m[1] : '';
        }

        function renderLedgerEmpty() {
            var box = el('div', 'store-empty store-empty--illus');
            box.innerHTML =
                '<div class="store-empty__icon" aria-hidden="true"></div>' +
                '<div class="store-empty__text">暂无数据</div>';
            return box;
        }

        function filteredLedgerRows() {
            var start = (dateStart.value || '').trim();
            var end = (dateEnd.value || '').trim();
            var acctKw = (acctSelect.value || '').trim();
            var payWayKw = (payWaySelect.value || '').trim();
            var typeKw = (typeSelect.value || '').trim();
            var dirKw = (dirSelect.value || '').trim();
            var statusKw = (statusSelect.value || '').trim();
            var bizKw = (bizInput.value || '').trim();
            return enriched.filter(function (row) {
                var d = rowDate(row.time);
                if (acctKw && row.accountType !== acctKw) return false;
                if (payWayKw && row.payWay !== payWayKw) return false;
                if (start && d && d < start) return false;
                if (end && d && d > end) return false;
                if (dirKw && row.direction !== dirKw) return false;
                if (typeKw) {
                    if (typeKw === '其他') {
                        if (String(row.bizType || '').indexOf('其他') !== 0) return false;
                    } else if (row.bizType !== typeKw) {
                        return false;
                    }
                }
                if (statusKw && row.status !== statusKw) return false;
                if (bizKw && String(row.bizNo || '').indexOf(bizKw) < 0) return false;
                return true;
            });
        }

        function renderLedgerTable() {
            empty(tableHost);
            empty(emptyHost);
            empty(pageHost);
            var filtered = filteredLedgerRows();
            var total = filtered.length;
            var maxPage = Math.max(1, Math.ceil(total / pageState.pageSize) || 1);
            if (pageState.page > maxPage) pageState.page = maxPage;
            var startIdx = (pageState.page - 1) * pageState.pageSize;
            var pageRows = filtered.slice(startIdx, startIdx + pageState.pageSize);
            var rows = pageRows.map(function (row) {
                return [
                    row.accountType,
                    row.direction,
                    row.payWay,
                    row.bizType,
                    row.beforeText,
                    row.amountText,
                    row.afterText,
                    row.time,
                    row.status,
                    row.bizNo,
                    row.channelNo,
                    row.operator,
                    renderLedgerRemarkCell(row)
                ];
            });
            tableHost.appendChild(dataTable(LEDGER_HEADERS, rows));
            if (!total) emptyHost.appendChild(renderLedgerEmpty());
            pageHost.appendChild(
                buildPaginationBar({
                    total: total,
                    page: pageState.page,
                    pageSize: pageState.pageSize,
                    onPage: function (p) {
                        pageState.page = p;
                        renderLedgerTable();
                    },
                    onPageSize: function (size) {
                        pageState.pageSize = size;
                        pageState.page = 1;
                        renderLedgerTable();
                    }
                })
            );
        }

        searchBtn.addEventListener('click', function () {
            pageState.page = 1;
            renderLedgerTable();
        });
        resetBtn.addEventListener('click', function () {
            acctSelect.value = '';
            dateStart.value = '';
            dateEnd.value = '';
            dirSelect.value = '';
            payWaySelect.value = '';
            fillBizTypeOptions('', false);
            statusSelect.value = '';
            bizInput.value = '';
            pageState.page = 1;
            renderLedgerTable();
        });
        renderLedgerTable();
        root.refreshStoreLedger = function () {
            reloadLedgerData();
            renderLedgerTable();
        };
        return root;
    }

    /**
     * 门店档案 · 银行卡（同步门店 APP 银行卡数据，仅查看不可修改）
     * 数据源：StoreBindCardDemo.listCards（与 store-app/h5/bank-cards.html 同源）
     */
    function panelStoreBankCards() {
        var root = el('div', 'supplier-detail-tab');
        var api = window.StoreBindCardDemo;
        var cards =
            api && typeof api.listCards === 'function' ? api.listCards() : [];

        function purposeTag(card) {
            if (api && typeof api.purposeLabel === 'function') return api.purposeLabel(card);
            return card && card.purpose === 'withdraw' ? '默认提现' : '快捷支付';
        }
        function moneyLimit(n) {
            var v = Number(n) || 0;
            if (v <= 0) return '—';
            return '¥' + v.toLocaleString('zh-CN');
        }
        function maskPhone(phone) {
            var s = String(phone || '').replace(/\s/g, '');
            if (s.length < 7) return s || '—';
            return s.slice(0, 3) + '****' + s.slice(-4);
        }

        if (!cards.length) {
            var empty = el('div', 'store-empty store-empty--illus');
            empty.innerHTML =
                '<div class="store-empty__icon" aria-hidden="true"></div>' +
                '<div class="store-empty__text">暂无绑定的银行卡</div>';
            root.appendChild(empty);
            return root;
        }

        var rows = cards.map(function (c) {
            var isWithdraw =
                api && typeof api.isWithdrawCard === 'function'
                    ? api.isWithdrawCard(c)
                    : c.purpose === 'withdraw';
            return [
                purposeTag(c),
                c.bankName || '—',
                c.cardType || (isWithdraw ? '企业账户' : '储蓄卡'),
                api && typeof api.maskedCardNo === 'function'
                    ? api.maskedCardNo(c)
                    : '****' + (c.cardTail || '----'),
                maskPhone(c.phone),
                moneyLimit(c.single),
                moneyLimit(c.daily)
            ];
        });
        root.appendChild(
            dataTable(
                [
                    '用途',
                    '开户银行',
                    '卡类型',
                    '卡号',
                    '预留手机',
                    '单笔限额',
                    '日累计限额'
                ],
                rows
            )
        );
        return root;
    }

    function panelCommProdPerf(kind) {
        var root = el('div', 'supplier-detail-tab');
        if (kind === 'comm') {
            root.appendChild(summaryBar(['累计分佣：¥—', '订单数：—', '商品销售数：—']));
            root.appendChild(toolbarFilters(['商品名称', '订单ID'], true));
            var dr = el('div', 'erp-toolbar');
            dr.appendChild(el('label', '', '下单时间'));
            var inp = el('input', 'erp-input');
            inp.placeholder = '开始日期 — 结束日期';
            dr.appendChild(inp);
            root.appendChild(dr);
            root.appendChild(
                dataTable(
                    [
                        '订单ID',
                        '下单时间',
                        '商品信息',
                        '实付金额',
                        '买家信息',
                        '佣金',
                        '交易状态',
                        '分佣比例'
                    ],
                    []
                )
            );
        } else if (kind === 'prod') {
            /* 占位：门店/承运商仍走空表；供应商详情见 panelSupplierProductStats */
            root.appendChild(
                summaryBar([
                    '商品成交金额：¥—',
                    '商品退款金额：¥—',
                    '商品销量：—',
                    '待履约：—',
                    '已履约：—',
                    '已过期：—',
                    '已退款：—',
                    '退款中：—'
                ])
            );
            root.appendChild(toolbarFilters(['商品名称', '商品编码', '商品类目'], true));
            root.appendChild(
                dataTable(
                    [
                        '商品编码',
                        '商品条形码',
                        '商品信息',
                        '商品类目',
                        '售卖渠道',
                        '成交金额',
                        '退款金额',
                        '销量',
                        '待履约',
                        '已履约',
                        '自提待核销',
                        '自提已核销',
                        '快递在途',
                        '快递已完成',
                        '已过期',
                        '已退款'
                    ],
                    []
                )
            );
        } else {
            root.appendChild(
                summaryBar([
                    '总成交订单数：—',
                    '总成交金额：¥—',
                    '总退款订单数：—',
                    '总退款金额：¥—'
                ])
            );
            root.appendChild(toolbarFilters(['选择日期'], true));
            root.appendChild(
                dataTable(['日期', '成交订单数', '成交金额', '退款订单数', '退款金额'], [])
            );
        }
        root.appendChild(emptyNote('暂无数据'));
        return root;
    }

    function loadStoreOrderSettings(storeId) {
        var key = 'lf_store_order_config_' + storeId;
        var defaults = { storeQueue: 'on', pendingShipmentVerify: 'on' };
        try {
            var raw = localStorage.getItem(key);
            if (!raw) return defaults;
            return Object.assign({}, defaults, JSON.parse(raw));
        } catch (e) {
            return defaults;
        }
    }

    function panelStoreOrderConfig(store) {
        var storeId = store.storeId || 'unknown';
        var settings = loadStoreOrderSettings(storeId);
        var root = el('div', 'supplier-detail-tab store-order-config');
        var ui = window.OrderConfigUi;
        var copy = ui ? ui.STORE_DETAIL_COPY : {};

        if (ui) {
            ui.appendOrderConfigItem({
                root: root,
                fieldKey: 'storeQueue',
                label: '门店排队',
                settings: settings,
                nameSuffix: '_' + storeId,
                required: true,
                onHint: copy.storeQueueOn
            });
            ui.appendOrderConfigItem({
                root: root,
                fieldKey: 'pendingShipmentVerify',
                label: '待发货订单核销',
                settings: settings,
                nameSuffix: '_' + storeId,
                required: true,
                staticHint: copy.pendingVerifyDesc,
                warnTip: copy.pendingVerifyWarn,
                warnTipAlways: true
            });
        }

        var saveBar = el('div', 'store-order-config__footer');
        var saveBtn = mkBtn('保存', true);
        saveBtn.addEventListener('click', function () {
            var storeQueueInput = root.querySelector('input[name="storeOrder_storeQueue_' + storeId + '"]:checked');
            var pendingInput = root.querySelector('input[name="storeOrder_pendingShipmentVerify_' + storeId + '"]:checked');
            var data = {
                storeQueue: storeQueueInput ? storeQueueInput.value : 'on',
                pendingShipmentVerify: pendingInput ? pendingInput.value : 'on'
            };
            localStorage.setItem('lf_store_order_config_' + storeId, JSON.stringify(data));
            if (typeof showToast === 'function') showToast('订单配置已保存（演示）', 'success');
        });
        saveBar.appendChild(saveBtn);
        root.appendChild(saveBar);
        return root;
    }

    /** 门店详情：可编辑营业时间（标题行 / 基础信息共用） */
    function mountStoreBusinessHoursHost(container, storeId, hostClass) {
        var api = window.MdmStoreBusinessHours;
        if (!container || !storeId || !api || typeof api.renderCellHtml !== 'function') return null;
        var host = el('span', hostClass || 'store-drawer__hours');
        host.setAttribute('data-store-hours-host', String(storeId));
        function paintOne(node) {
            if (!node) return;
            node.innerHTML = api.renderCellHtml(storeId);
        }
        function paintAll() {
            var sel =
                '[data-store-hours-host="' +
                String(storeId).replace(/\\/g, '\\\\').replace(/"/g, '\\"') +
                '"]';
            document.querySelectorAll(sel).forEach(paintOne);
        }
        paintOne(host);
        host.addEventListener('click', function (e) {
            var editBtn = e.target.closest('[data-store-hours-edit]');
            if (!editBtn) return;
            var wrap = editBtn.closest('[data-store-hours-wrap]');
            if (!wrap || wrap.classList.contains('is-editing')) return;
            e.preventDefault();
            e.stopPropagation();
            if (typeof api.beginEdit !== 'function') return;
            api.beginEdit(wrap, {
                onRedraw: function () {
                    paintAll();
                }
            });
        });
        container.appendChild(host);
        return host;
    }

    function mountStoreHeroBusinessHours(nameRow, storeId) {
        mountStoreBusinessHoursHost(nameRow, storeId, 'store-drawer__hours');
    }

    function detailCellStoreHours(storeId) {
        var cell = el('div', 'supplier-detail-cell');
        cell.appendChild(el('div', 'supplier-detail-cell__label', '营业时间'));
        var val = el('div', 'supplier-detail-cell__value');
        mountStoreBusinessHoursHost(val, storeId, 'store-detail-hours');
        cell.appendChild(val);
        return cell;
    }

    function rowDetailActions(tr, shut) {
        if (!tr) return [];
        var actions = [];
        var edit = tr.querySelector('.edit-btn');
        if (edit) {
            actions.push({
                label: '编辑',
                onClick: function () {
                    shut();
                    edit.click();
                }
            });
        }
        var onboard = tr.querySelector('.mdm-onboard-btn');
        if (onboard) {
            actions.push({
                label: '去进件',
                primary: true,
                onClick: function () {
                    shut();
                    onboard.click();
                }
            });
        }
        return actions;
    }

    function foldLabel(node) {
        if (!node) return '';
        var title = node.classList && node.classList.contains('supplier-detail-section-title')
            ? node
            : node.querySelector('.supplier-detail-section-title');
        return title ? String(title.textContent || '').replace(/\s+/g, ' ').trim() : '';
    }

    function isFoldHead(node) {
        return !!(node && node.classList && (
            node.classList.contains('supplier-detail-section-title') ||
            node.classList.contains('supplier-detail-section-head')
        ));
    }

    function paintDetailRail(rail, folds) {
        rail.innerHTML = '';
        if (!folds.length) {
            rail.style.display = 'none';
            return;
        }
        rail.style.display = '';
        folds.forEach(function (item, index) {
            var btn = el('button', 'store-drawer__anchor' + (index === 0 ? ' is-active' : ''), item.label);
            btn.type = 'button';
            btn.addEventListener('click', function () {
                item.fold.classList.add('is-open');
                item.fold.scrollIntoView({ block: 'start' });
                rail.querySelectorAll('.store-drawer__anchor').forEach(function (node) {
                    node.classList.remove('is-active');
                });
                btn.classList.add('is-active');
            });
            rail.appendChild(btn);
        });
    }

    function dressDetailFolds(bodyHost, rail) {
        var host = bodyHost.querySelector(':scope > .supplier-detail-tab') || bodyHost;
        var existing = host.querySelectorAll(':scope > .mdm-fold');
        if (existing.length) {
            paintDetailRail(rail, Array.prototype.map.call(existing, function (fold) {
                return { label: fold.getAttribute('data-fold') || '内容', fold: fold };
            }));
            return;
        }
        var children = Array.prototype.slice.call(host.childNodes).filter(function (node) {
            return node.nodeType === 1;
        });
        var folds = [];
        var index = 0;
        while (index < children.length) {
            if (!isFoldHead(children[index])) {
                index += 1;
                continue;
            }
            var label = foldLabel(children[index]) || '内容';
            var fold = el('section', 'mdm-fold is-open');
            fold.setAttribute('data-fold', label);
            var bar = el('button', 'mdm-fold__bar');
            bar.type = 'button';
            bar.appendChild(el('span', 'mdm-fold__name', label));
            bar.appendChild(el('span', 'mdm-fold__sub', ''));
            bar.appendChild(el('span', 'mdm-fold__chevron'));
            var box = el('div', 'mdm-fold__body');
            (function (foldEl) {
                bar.addEventListener('click', function () {
                    foldEl.classList.toggle('is-open');
                });
            })(fold);
            host.insertBefore(fold, children[index]);
            fold.appendChild(bar);
            fold.appendChild(box);
            box.appendChild(children[index]);
            index += 1;
            while (index < children.length && !isFoldHead(children[index])) {
                box.appendChild(children[index]);
                index += 1;
            }
            folds.push({ label: label, fold: fold });
        }
        paintDetailRail(rail, folds);
    }

    function attachDrawer(opts) {
        removeArchiveDrawers();
        var backdrop = el('div', 'store-drawer-backdrop');
        backdrop.setAttribute('data-mdm-archive-drawer', '1');
        var drawer = el('aside', 'store-drawer store-drawer--interactive');
        drawer.setAttribute('data-mdm-archive-drawer', '1');
        if (opts.wideClass) drawer.classList.add(opts.wideClass);

        var header = el('div', 'store-drawer__header');
        header.appendChild(el('h2', 'store-drawer__title', opts.title));
        var btnClose = el('button', 'store-drawer__close');
        btnClose.type = 'button';
        btnClose.setAttribute('aria-label', '关闭');
        btnClose.innerHTML = '&times;';
        function shut() {
            document.querySelectorAll('[data-store-bill-sheet]').forEach(function (node) {
                if (typeof node._closeBill === 'function') node._closeBill();
            });
            document.removeEventListener('keydown', onDocKey);
            backdrop.remove();
            drawer.remove();
        }
        function onDocKey(ev) {
            if (ev.key === 'Escape') shut();
        }
        document.addEventListener('keydown', onDocKey);
        btnClose.addEventListener('click', shut);
        header.appendChild(btnClose);

        var hero = el('div', 'store-drawer__hero store-drawer__hero--elevated');
        var heroMain = el('div', 'store-drawer__hero-main');
        var nameRow = el('div', 'store-drawer__name-row');
        nameRow.appendChild(el('span', 'store-drawer__name', opts.heroName));
        (opts.heroTags || []).forEach(function (t) {
            nameRow.appendChild(
                el('span', 'store-drawer__tag store-drawer__tag--' + t.kind, t.label)
            );
        });
        if (opts.storeHoursStoreId) {
            mountStoreHeroBusinessHours(nameRow, opts.storeHoursStoreId);
        }
        heroMain.appendChild(nameRow);
        (opts.metaLines || []).forEach(function (line) {
            heroMain.appendChild(el('div', 'store-drawer__meta', line));
        });
        hero.appendChild(heroMain);
        var actions = el('div', 'store-drawer__actions');
        (opts.actions || rowDetailActions(opts.sourceRow, shut)).forEach(function (act) {
            var btn = el('button', 'store-drawer__action' + (act.primary ? ' is-primary' : ''), act.label);
            btn.type = 'button';
            btn.addEventListener('click', function () {
                if (typeof act.onClick === 'function') act.onClick(shut);
            });
            actions.appendChild(btn);
        });
        if (actions.childNodes.length) hero.appendChild(actions);

        var tabsWrap = el('div', 'store-drawer__tabs store-drawer__tabs--sticky');
        var bodyHost = el('div', 'store-drawer__body');
        var rail = el('nav', 'store-drawer__rail');
        rail.setAttribute('aria-label', '内容目录');

        var tabIds = opts.tabIds;
        var tabLabels = opts.tabLabels;
        var bodies = opts.bodies;
        var tabs = [];

        function showTab(id) {
            tabIds.forEach(function (tid, i) {
                tabs[i].classList.toggle('is-active', tid === id);
            });
            empty(bodyHost);
            var body = bodies[id];
            /* 账变记录在抽屉打开时已建好，切回时按最新钱包台账刷新 */
            if (body && typeof body.refreshStoreLedger === 'function') {
                body.refreshStoreLedger();
            }
            bodyHost.appendChild(body);
            dressDetailFolds(bodyHost, rail);
            bodyHost.scrollTop = 0;
        }

        tabIds.forEach(function (id, i) {
            var t = el('button', 'store-drawer__tab', tabLabels[i]);
            t.type = 'button';
            (function (tid) {
                t.addEventListener('click', function () {
                    showTab(tid);
                });
            })(id);
            tabsWrap.appendChild(t);
            tabs.push(t);
        });

        var layout = el('div', 'store-drawer__layout');
        var main = el('div', 'store-drawer__main');
        main.appendChild(tabsWrap);
        main.appendChild(bodyHost);
        layout.appendChild(main);
        layout.appendChild(rail);
        drawer.appendChild(header);
        drawer.appendChild(hero);
        drawer.appendChild(layout);

        if (opts.withFooter !== false) {
            var footer = el('div', 'store-drawer__footer');
            var back = mkBtn('返回', false, true);
            var ok = mkBtn('确定', true);
            back.addEventListener('click', shut);
            ok.addEventListener('click', shut);
            footer.appendChild(back);
            footer.appendChild(ok);
            drawer.appendChild(footer);
        }

        showTab(tabIds[0]);

        backdrop.addEventListener('click', shut);
        drawer.addEventListener('click', function (e) {
            e.stopPropagation();
        });
        document.body.appendChild(backdrop);
        document.body.appendChild(drawer);
    }

    function billBelongsToStore(bill, store) {
        var name = String((store && store.name) || '').trim();
        var code = String((store && store.storeId) || '').trim();
        if (name && bill.storeName === name) return true;
        if (code && bill.merchantNo === code) return true;
        return false;
    }

    /**
     * 门店详情里点对账单号，在当前页弹出这张对账单。
     * 只看账单和明细，不在这里处理异议。
     */
    function openStoreBillSheet(billId) {
        var api = window.StoreReconcileArchive;
        var bill = api && api.getBill ? api.getBill(billId) : null;
        if (!bill) return;
        document.querySelectorAll('[data-store-bill-sheet]').forEach(function (node) {
            if (typeof node._closeBill === 'function') node._closeBill();
        });
        var viewName = 'paper';
        var billTab = '全部';
        var billPage = 1;
        var billLineId = '';
        var pageSize = 20;

        function esc(value) {
            return String(value == null ? '' : value)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
        }
        function moneyDoc(n) {
            var num = Math.round(Number(n || 0) * 100) / 100;
            var neg = num < 0;
            var parts = Math.abs(num).toFixed(2).split('.');
            parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
            return (neg ? '-' : '') + '¥ ' + parts[0] + '.' + parts[1];
        }
        function lineLabel(group) {
            var key = (group && group.key) || '';
            if (key === '全部') return '全部';
            if (key === '直播佣金' || key === '商城佣金' || key === 'POS收入' || key === '佣金回退' || key === '门店承担') return key;
            if (key === '履约超时') return '履约扣款';
            if (key === '商品少发') return '少发扣款';
            if (key === '客诉责任') return '客诉扣款';
            if (key.indexOf('扣款') >= 0 || key.indexOf('收入') >= 0 || key.indexOf('佣金') >= 0) return key;
            return key || '其他';
        }
        function subjectRank(key, kind) {
            var order = ['直播佣金', '商城佣金', 'POS收入', '佣金回退', '门店承担', '采购付款'];
            var index = order.indexOf(key);
            if (index >= 0) return index;
            if (kind === 'commission' || kind === 'pos') return 20;
            return 40;
        }
        function tagBadge(tag) {
            var text = api && api.statementStatus ? api.statementStatus(tag) : (tag === '已结款' ? '已结款' : '待结款');
            return '<em class="mdm-rc-st ' + (text === '已结款' ? 'is-ok' : 'is-due') + '">' + esc(text) + '</em>';
        }
        function rowMoneyCells(row) {
            var signed = row.signed != null ? row.signed : (row.kind === 'penalty' ? -row.amount : row.amount);
            var income = '—';
            var deduct = '—';
            var confirm = '—';
            if (row.tag === '已冻结' || (row.kind === 'rbf' && !signed)) {
                deduct = moneyDoc(row.amount);
            } else if (signed > 0) {
                income = moneyDoc(signed);
                confirm = moneyDoc(signed);
            } else if (signed < 0) {
                deduct = moneyDoc(-signed);
                confirm = moneyDoc(signed);
            } else if (row.kind === 'penalty') {
                deduct = moneyDoc(row.amount);
            } else if (row.amount) {
                income = moneyDoc(row.amount);
            }
            return { income: income, deduct: deduct, confirm: confirm };
        }
        function signedHtml(kind, amount) {
            var neg = kind === 'penalty' || Number(amount) < 0;
            var sign = neg ? '-' : '+';
            return '<b class="mdm-rc-amt ' + (neg ? 'is-out' : 'is-in') + '">' + sign + '¥' + Math.abs(Number(amount) || 0).toFixed(2) + '</b>';
        }
        function linesOf() {
            return api.linesOf ? api.linesOf(bill) : (bill.lines || []);
        }
        function caseForLine(line) {
            var cases = api.casesOf ? api.casesOf(bill.id) || [] : [];
            var found = null;
            cases.forEach(function (item) {
                if (found) return;
                if (line.caseId && line.caseId === item.id) found = item;
                else if (line.billNo && (line.billNo === item.lineNo || line.billNo === item.orderNo)) found = item;
                else if (line.orderNo && line.orderNo === item.orderNo && (!line.subject || line.subject === item.subject)) found = item;
            });
            return found;
        }
        function paperHtml() {
            var view = api.statementOf ? api.statementOf(bill) : { rows: [], projects: [], confirmNet: bill.net || 0, confirmIncome: 0, confirmDeduct: 0, confirmCount: 0, disputeCount: 0, disputeAmount: 0, disputeIncome: 0, disputeDeduct: 0, period: '' };
            var day = String(bill.confirmedAt || bill.cutoff || '').slice(0, 10);
            var period = view.period || (api.periodOf ? api.periodOf(bill) : ('截至 ' + (bill.cutoff || '')));
            var disputeBox = view.disputeCount
                ? '<div class="mdm-rc-paper__dispute">' +
                    '<p><span>异议明细</span><b>' + view.disputeCount + ' 笔</b></p>' +
                    '<p><span>异议金额</span><b>' + moneyDoc(view.disputeAmount) + '</b></p>' +
                  '</div>'
                : '';
            var note = '本次确认金额为账期内待结款与已结款合计。确认前冻结，确认后可提现。';
            if (view.disputeIncome) note += '收入异议已从确认金额扣除并冻结，结案后解冻。';
            if (view.disputeDeduct) note += '扣款异议不调整确认金额。';
            var summary = (view.projects || []).map(function (row) {
                return '<div class="mdm-rc-paper__line"><span>' + esc(lineLabel(row)) + '</span><b>' +
                    moneyDoc(row.kind === 'penalty' ? -row.amount : row.amount) + '</b></div>';
            }).join('');
            var rows = (view.rows || []).map(function (row) {
                var cells = rowMoneyCells(row);
                return '<tr><td>' + esc(lineLabel(row)) + '</td><td>' + tagBadge(row.tag) + '</td><td>' + row.count + '</td>' +
                    '<td>' + cells.income + '</td>' +
                    '<td>' + cells.deduct + '</td>' +
                    '<td>' + cells.confirm + '</td>' +
                    '<td><a href="#" data-store-bill-subject="' + esc(row.key) + '">明细</a></td></tr>';
            }).join('');
            return '<article class="mdm-rc-paper"><h2>对账单</h2><div class="mdm-rc-paper__meta">' +
                '<p><span>对账单号</span><b>' + esc(bill.billNo) + '</b></p>' +
                '<p><span>门店编码</span><b>' + esc(bill.merchantNo || '—') + '</b></p>' +
                '<p><span>生成日期</span><b>' + esc(day) + '</b></p>' +
                '<p><span>门店名称</span><b>' + esc(bill.storeName) + '</b></p>' +
                '<p><span>账期</span><b>' + esc(period) + '</b></p>' +
                '<p><span>确认时间</span><b>' + esc(bill.confirmedAt) + '</b></p>' +
                '</div><div class="mdm-rc-paper__hero">本次确认金额<span>' + moneyDoc(view.confirmNet) + '</span></div>' +
                disputeBox +
                '<p class="mdm-rc-paper__note">' + esc(note) + '</p>' +
                '<div class="mdm-rc-paper__lines">' + summary +
                '<div class="mdm-rc-paper__line is-total"><span>确认净额</span><b>' + moneyDoc(view.confirmNet) + '</b></div></div>' +
                '<p class="mdm-rc-paper__entry"><a href="#" data-store-bill-all>查看明细</a></p>' +
                '<table class="mdm-rc-paper__table"><thead><tr><th>项目</th><th>状态</th><th>笔数</th><th>收入</th><th>扣款</th><th>确认</th><th></th></tr></thead><tbody>' +
                rows +
                '<tr class="is-total"><td>本次确认</td><td></td><td>' + view.confirmCount + '</td><td>' + moneyDoc(view.confirmIncome) + '</td><td>' +
                (view.confirmDeduct ? moneyDoc(view.confirmDeduct) : '—') + '</td><td>' + moneyDoc(view.confirmNet) + '</td><td></td></tr>' +
                '</tbody></table></article>';
        }
        function linesHtml() {
            var all = linesOf();
            var map = {};
            var order = [];
            all.forEach(function (line) {
                var key = line.subject || (line.kind === 'commission' ? '平台佣金' : '扣款');
                if (!map[key]) {
                    map[key] = { key: key, kind: line.kind };
                    order.push(key);
                }
            });
            order.sort(function (a, b) {
                var rank = subjectRank(a, map[a].kind) - subjectRank(b, map[b].kind);
                if (rank) return rank;
                return a.localeCompare(b, 'zh');
            });
            if (!billTab || (billTab !== '全部' && order.indexOf(billTab) < 0)) billTab = '全部';
            var tabs = [{ key: '全部', kind: '' }].concat(order.map(function (key) { return map[key]; }));
            var lines = all.filter(function (line) {
                var key = line.subject || (line.kind === 'commission' ? '平台佣金' : '扣款');
                return billTab === '全部' || key === billTab;
            });
            var pages = Math.max(1, Math.ceil(lines.length / pageSize));
            if (billPage > pages) billPage = pages;
            if (billPage < 1) billPage = 1;
            var slice = lines.slice((billPage - 1) * pageSize, billPage * pageSize);
            var tabHtml = tabs.map(function (tab) {
                return '<button type="button" class="mdm-rc-tab' + (tab.key === billTab ? ' is-active' : '') + '" data-store-bill-tab="' + esc(tab.key) + '">' + esc(lineLabel(tab)) + '</button>';
            }).join('');
            var rows = slice.map(function (line) {
                var dispute = caseForLine(line);
                var tag = api.settleTagOf ? api.settleTagOf(line) : (line.settleTag || '待结款');
                return '<button type="button" class="mdm-rc-line" data-store-bill-line="' + esc(line.id) + '"><span><b>' + esc(line.title) + '</b>' +
                    (dispute ? '<em>有异议</em>' : '') + tagBadge(tag) + '<small>' + esc(line.time) + '</small></span>' +
                    signedHtml(line.kind, line.amount) + '</button>';
            }).join('');
            var pager = pages > 1
                ? '<div class="mdm-rc-pager"><button type="button" data-store-bill-page="-1"' + (billPage <= 1 ? ' disabled' : '') + '>上一页</button><span>' +
                    billPage + ' / ' + pages + '</span><button type="button" data-store-bill-page="1"' + (billPage >= pages ? ' disabled' : '') + '>下一页</button></div>'
                : '';
            return '<div class="mdm-rc-tabs">' + tabHtml + '</div><p class="mdm-rc-lead">共 ' + lines.length + ' 笔，点一条查看详情。</p><div class="mdm-rc-list">' +
                (rows || '<p class="mdm-rc-lead">这一项没有明细</p>') + '</div>' + pager;
        }
        function lineHtml() {
            var line = null;
            linesOf().forEach(function (row) {
                if (row.id === billLineId) line = row;
            });
            if (!line) return '<p class="mdm-rc-lead">找不到这一笔</p>';
            var tag = api.settleTagOf ? api.settleTagOf(line) : (line.settleTag || '待结款');
            var facts = [
                ['项目', esc(lineLabel({ key: line.subject, kind: line.kind }))],
                ['状态', tagBadge(tag)],
                ['金额', signedHtml(line.kind, line.amount)],
                [line.kind === 'penalty' ? ((line.subject === '佣金回退' || line.subject === '门店承担') ? '售后单' : '处罚单') : (line.kind === 'pos' ? '小票' : '订单'), esc(line.billNo || line.orderNo || '—')]
            ];
            if (line.channel) facts.push(['渠道', esc(line.channel)]);
            if (line.kind === 'penalty' && line.orderNo) facts.push(['关联订单', esc(line.orderNo)]);
            if (line.contact) facts.push(['顾客', esc(line.contact)]);
            if (line.kind !== 'penalty' && line.paid) facts.push(['实付', '¥' + Number(line.paid).toFixed(2)]);
            if (line.reason) facts.push(['说明', esc(line.reason)]);
            facts.push(['时间', esc(line.time)]);
            var dispute = caseForLine(line);
            var disputeNote = dispute
                ? '<p class="mdm-rc-paper__note">这笔已提出异议（' + esc(api.statusLabel ? api.statusLabel(dispute.status) : '') + '）。异议由财务在对账单确认中处理。</p>'
                : '';
            return '<article class="mdm-rc-detail"><div class="mdm-rc-detail__top"><b>' + esc(line.title) + '</b>' + signedHtml(line.kind, line.amount) + '</div>' +
                facts.map(function (row) {
                    return '<div class="mdm-rc-fact"><span>' + row[0] + '</span><b>' + row[1] + '</b></div>';
                }).join('') + disputeNote + '</article>';
        }

        var backdrop = el('div', 'store-bill-sheet');
        backdrop.setAttribute('data-store-bill-sheet', '1');
        var mask = el('div', 'store-bill-sheet__mask');
        var panel = el('aside', 'store-bill-sheet__panel');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
        var head = el('div', 'store-bill-sheet__head');
        var title = el('div', '', '对账单');
        var closeBtn = el('button', 'store-bill-sheet__x', '×');
        closeBtn.type = 'button';
        closeBtn.setAttribute('aria-label', '关闭');
        head.appendChild(title);
        head.appendChild(closeBtn);
        var body = el('div', 'store-bill-sheet__body');
        var foot = el('div', 'store-bill-sheet__foot');
        panel.appendChild(head);
        panel.appendChild(body);
        panel.appendChild(foot);
        backdrop.appendChild(mask);
        backdrop.appendChild(panel);

        function paint() {
            title.textContent = viewName === 'line' ? '明细详情' : (viewName === 'lines' ? lineLabel({ key: billTab }) : '对账单');
            body.innerHTML = viewName === 'line' ? lineHtml() : (viewName === 'lines' ? linesHtml() : paperHtml());
            body.scrollTop = 0;
            empty(foot);
            if (viewName === 'paper') {
                var close = el('button', 'btn btn-secondary', '关闭');
                close.type = 'button';
                close.addEventListener('click', shut);
                foot.appendChild(close);
            } else {
                var back = el('button', 'btn btn-secondary', viewName === 'line' ? '返回明细' : '返回对账单');
                back.type = 'button';
                back.addEventListener('click', function () {
                    if (viewName === 'line') viewName = 'lines';
                    else viewName = 'paper';
                    paint();
                });
                foot.appendChild(back);
            }
        }
        function shut() {
            document.removeEventListener('keydown', onKey, true);
            backdrop.remove();
        }
        function onKey(ev) {
            if (ev.key !== 'Escape') return;
            ev.preventDefault();
            ev.stopPropagation();
            ev.stopImmediatePropagation();
            shut();
        }
        backdrop._closeBill = shut;
        mask.addEventListener('click', shut);
        closeBtn.addEventListener('click', shut);
        body.addEventListener('click', function (ev) {
            var subject = ev.target.closest('[data-store-bill-subject]');
            var all = ev.target.closest('[data-store-bill-all]');
            var tab = ev.target.closest('[data-store-bill-tab]');
            var pageBtn = ev.target.closest('[data-store-bill-page]');
            var lineBtn = ev.target.closest('[data-store-bill-line]');
            if (subject || all) ev.preventDefault();
            if (subject) {
                billTab = subject.getAttribute('data-store-bill-subject') || '全部';
                billPage = 1;
                viewName = 'lines';
                paint();
                return;
            }
            if (all) {
                billTab = '全部';
                billPage = 1;
                viewName = 'lines';
                paint();
                return;
            }
            if (tab) {
                billTab = tab.getAttribute('data-store-bill-tab') || '全部';
                billPage = 1;
                paint();
                return;
            }
            if (pageBtn && !pageBtn.disabled) {
                billPage += Number(pageBtn.getAttribute('data-store-bill-page')) || 0;
                paint();
                return;
            }
            if (lineBtn) {
                billLineId = lineBtn.getAttribute('data-store-bill-line') || '';
                viewName = 'line';
                paint();
            }
        });
        document.addEventListener('keydown', onKey, true);
        document.body.appendChild(backdrop);
        paint();
    }

    /** 门店档案 · 本店已确认的提现对账单。异议由财务在对账单确认里处理。 */
    function panelStoreReconcile(store) {
        var root = el('div', 'supplier-detail-tab');
        root.appendChild(sectionTitle('对账确认'));
        var api = window.StoreReconcileArchive;
        var bills = api && typeof api.listBills === 'function'
            ? api.listBills().filter(function (bill) { return billBelongsToStore(bill, store); })
            : [];
        if (!bills.length) {
            root.appendChild(emptyNote('本店还没有已确认的对账单'));
            return root;
        }
        var pending = 0;
        bills.forEach(function (bill) {
            (api.casesOf(bill.id) || []).forEach(function (item) {
                if (item.status === 'pending' || item.status === 'negotiate' || item.status === 'await_store') pending += 1;
            });
        });
        root.appendChild(summaryBar([
            ['已确认', String(bills.length) + ' 张'],
            ['未结案异议', String(pending) + ' 笔']
        ]));
        var rows = bills.map(function (bill) {
            var cases = api.casesOf(bill.id) || [];
            var pendingN = cases.filter(function (item) {
                return item.status === 'pending' || item.status === 'negotiate' || item.status === 'await_store';
            }).length;
            var dispute = !cases.length ? '无异议' : pendingN ? pendingN + ' 笔未结案' : '异议已处理';
            var net = Number(bill.net) || 0;
            var netText = (net < 0 ? '-' : '') + '¥' + Math.abs(net).toFixed(2);
            var cell = dispute;
            if (cases.length) {
                var link = el('a', 'erp-link', dispute);
                link.href = '#';
                link.addEventListener('click', function (ev) {
                    ev.preventDefault();
                    openStoreBillSheet(bill.id);
                });
                cell = { node: link };
            }
            var billLink = el('a', 'erp-link', bill.billNo || '查看对账单');
            billLink.href = '#';
            billLink.addEventListener('click', function (ev) {
                ev.preventDefault();
                openStoreBillSheet(bill.id);
            });
            return [{ node: billLink }, bill.cutoff || '—', bill.confirmedAt || '—', String(bill.lineCount || 0), netText, cell];
        });
        root.appendChild(dataTable(['对账单号', '截止时间', '确认时间', '笔数', '确认金额', '异议'], rows));
        return root;
    }

    function openStore(tr) {
        var store = rowToStore(tr);
        if (!store) {
            if (typeof showToast === 'function') showToast('无法读取门店行数据', 'error');
            return;
        }
        store.detailTags = storeHeroTags(store);
        attachDrawer({
            title: '门店详情',
            heroName: store.name,
            heroTags: store.detailTags,
            sourceRow: tr,
            storeHoursStoreId: store.storeId,
            metaLines: ['门店编码：' + store.storeId + ' · 所属组织：' + store.orgId],
            wideClass: 'store-drawer--store-wide',
            withFooter: false,
            tabIds: [
                'base',
                'onboard',
                'contract',
                'cust',
                'commission',
                'comm',
                'reconcile',
                'ledger',
                'bankCards',
                'prod',
                'perf',
                'orderCfg',
                'oplog'
            ],
            tabLabels: [
                '基础信息',
                '进件信息',
                '合同信息',
                '绑定客户',
                '佣金明细',
                '账户信息',
                '对账确认',
                '账变记录',
                '银行卡',
                '商品统计',
                '业绩报表',
                '订单配置',
                '操作日志'
            ],
            bodies: {
                base: panelStoreBase(store),
                onboard: panelStoreOnboarding(store),
                contract: panelArchiveContracts('store', store.name),
                cust: panelStoreCustomers(),
                commission: panelStoreCommission(store),
                comm: panelStoreAccount(store),
                reconcile: panelStoreReconcile(store),
                ledger: panelStoreLedger(),
                bankCards: panelStoreBankCards(),
                prod: panelCommProdPerf('prod'),
                perf: panelCommProdPerf('perf'),
                orderCfg: panelStoreOrderConfig(store),
                oplog: window.MdmOplog ? window.MdmOplog.renderStoreTab({ storeId: store.storeId, name: store.name }) : el('div', 'supplier-detail-tab', '暂无操作日志')
            }
        });
    }

    function rowToSupplier(tr) {
        var c = tr.querySelectorAll('td');
        if (c.length < 17) return null;
        var supplierId = cellPlain(c[0]);
        var recordKey = onboardRecordKey('supplier', supplierId);
        var onboardFallback = cellPlain(c[14]);
        var onboard =
            window.MdmSupplierArchiveUi &&
            typeof window.MdmSupplierArchiveUi.resolveOnboardingDisplay === 'function'
                ? window.MdmSupplierArchiveUi.resolveOnboardingDisplay(recordKey, onboardFallback)
                : onboardFallback;
        var shortName = cellPlain(c[3])
            .replace(/待补/g, '')
            .replace(/[—\-]/g, ' ')
            .trim();
        if (!shortName && tr.getAttribute('data-short-name')) {
            shortName = String(tr.getAttribute('data-short-name') || '').trim();
        }
        return {
            id: supplierId,
            subjectName: cellPlain(c[1]),
            name: cellPlain(c[2]),
            shortName: shortName,
            region: cellPlain(c[4]),
            detailAddress: cellPlain(c[5]),
            typeLabel: cellPlain(c[6]),
            contactName: cellPlain(c[7]),
            phone: cellPlain(c[8]),
            createTime: cellPlain(c[9]),
            productCount: cellPlain(c[10]),
            settleInfo: cellPlain(c[11]),
            withdrawPhone: cellPlain(c[12]),
            deliveryMode: cellPlain(c[13]),
            onboard: onboard,
            balancePay: cellPlain(c[15]),
            status: cellStatus(c[16]),
            inboundWarehouse: readSupplierInboundWarehouseBinding(supplierId, cellPlain(c[2]))
        };
    }

    function readSupplierSettleConfig(r) {
        if (window.LFSettleCycleStore && window.LFSettleCycleStore.getSupplier) {
            return window.LFSettleCycleStore.getSupplier(r && r.id, r && r.name);
        }
        return {
            payMethod: 'goods_first',
            followPlatform: true,
            trigger: 'fulfill',
            cycle: '1'
        };
    }

    /** 供应商详情：结算信息只读。结款方式、结算策略在右上角「编辑」里修改。 */
    function buildSupplierSettleSection(r) {
        var card = el('div', 'supplier-settle-block');
        card.appendChild(sectionTitle('结算信息'));

        var viewHost = el('div', 'supplier-settle-view');
        card.appendChild(viewHost);
        var sc = readSupplierSettleConfig(r);
        var store = window.LFSettleCycleStore || {};
        var grid = el('div', 'supplier-detail-grid');
        grid.appendChild(
            detailCell(
                '结款方式',
                store.payMethodLabel ? store.payMethodLabel(sc.payMethod) : '先货后款'
            )
        );
        function appendLine(line) {
            var procure = line === 'procure';
            var follow = procure ? sc.followProcure !== false : sc.followRetail !== false;
            var trigger = procure ? sc.procureTrigger : sc.retailTrigger;
            var cycle = procure ? sc.procureCycle : sc.retailCycle;
            var strategy = store.lineStrategyLabel
                ? store.lineStrategyLabel(line, follow)
                : follow
                  ? '跟随平台'
                  : '独立配置';
            grid.appendChild(detailCell(procure ? '代采结算策略' : '零售结算策略', strategy));
            grid.appendChild(
                detailCell(
                    procure ? '代采起算节点' : '零售起算节点',
                    store.triggerLabel ? store.triggerLabel(trigger) : trigger || '—'
                )
            );
            grid.appendChild(
                detailCell(
                    procure ? '代采结算周期' : '零售结算周期',
                    store.cycleLabel ? store.cycleLabel(cycle) : cycle || '—'
                )
            );
        }
        appendLine('retail');
        appendLine('procure');
        viewHost.appendChild(grid);
        card.appendChild(el(
            'p',
            'erp-page__note mdm-detail-note supplier-settle-contract-tip',
            '零售、代采的起算和周期分开配置。跟随对应业态平台默认的，平台改该业态后自动同步。变更后走结算补充协议：旧结算合同保留不整份作废；补充协议约定生效日与新旧条款衔接，已生成清分按旧条款，新入池按新条款。'
        ));
        return card;
    }

    function panelResourceBaseSupplier(r, sourceTr) {
        var p = el('div', 'supplier-detail-tab');
        p.appendChild(sectionTitle('基础信息'));
        var grid = el('div', 'supplier-detail-grid');
        grid.appendChild(detailCell('供应商ID', r.id));
        grid.appendChild(detailCell('主体名称', r.subjectName));
        grid.appendChild(detailCell('供应商名称', r.name));
        grid.appendChild(detailCell('供应商别名', r.shortName || '-'));
        grid.appendChild(detailCell('供应商类型', r.typeLabel));
        grid.appendChild(detailCell('供应商地址', r.region));
        var addr = el('div', 'supplier-detail-cell supplier-detail-cell--span4');
        addr.appendChild(el('div', 'supplier-detail-cell__label', '详细地址'));
        var addrBody = el('div', 'supplier-detail-cell__body supplier-detail-cell__body--multiline');
        addrBody.textContent = nz(r.detailAddress);
        addr.appendChild(addrBody);
        grid.appendChild(addr);
        grid.appendChild(detailCell('负责人姓名', r.contactName));
        grid.appendChild(detailCell('入库仓库', r.inboundWarehouse));
        grid.appendChild(detailCell('手机号码', r.phone));
        grid.appendChild(detailCell('创建时间', r.createTime));
        grid.appendChild(detailCell('供应商品数量', r.productCount));
        grid.appendChild(detailCell('可提现手机号', r.withdrawPhone));
        grid.appendChild(detailCell('配送方式', r.deliveryMode));
        grid.appendChild(detailCell('进件状态', archiveOnboardEnum({}, r.onboard)));
        grid.appendChild(detailCell('余额支付', r.balancePay));
        grid.appendChild(detailCellTagged('供应商状态', r.status, true));
        appendArchiveVenuePhotoCells(grid, 'supplier', r.id, r.name);
        p.appendChild(grid);
        appendEntryMaterialsSection(p, 'supplier', r.name);
        p.appendChild(buildSupplierSettleSection(r));
        appendSupplierReceiveSection(p, r);
        return p;
    }

    function supplierHuifuAccountMeta(r) {
        var bind = getHuifuMerchantBind('supplier', r && r.id);
        if (bind && bind.merchantNo) {
            return {
                merchantNo: bind.merchantNo,
                payStatus: bind.status === '进件成功' ? '已开通' : r && r.balancePay ? r.balancePay : '—',
                bound: true
            };
        }
        var id = r && r.id ? String(r.id).replace(/\s+/g, '') : '';
        var pay = r && r.balancePay != null ? String(r.balancePay).trim() : '';
        if (!pay || pay === '—' || pay === '-') pay = '未开通';
        return {
            merchantNo: id ? 'HF-' + id : '—',
            payStatus: pay,
            bound: false
        };
    }

    /**
     * 供应商进件信息展示补全：已有进件记录优先；进件中/成功且本地无完整字段时补演示值，保证板块字段与照片齐全
     */
    function ensureSupplierOnboardingFieldsForDisplay(fields, r) {
        var f = cloneObj(fields || {}) || {};
        var st = String((r && r.onboard) || '').trim();
        var needDemo = st === '进件成功' || st === '进件中' || st === '已进件' || st === '审核成功';
        if (!needDemo) return f;

        function fillEmpty(obj, key, val) {
            if (obj[key] == null || obj[key] === '') obj[key] = val;
        }

        if (!f.short_name) f.short_name = (r && (r.shortName || r.name)) || '';
        if (!f.receipt_name) f.receipt_name = f.short_name || (r && r.name) || '';
        if (!f.detail_addr) f.detail_addr = (r && r.detailAddress) || '';
        if (!f.legal_mobile_no) f.legal_mobile_no = (r && r.phone) || '13800001234';
        if (!f.contact_mobile_no) f.contact_mobile_no = (r && r.phone) || '13800001234';
        if (!f.contact_email) f.contact_email = 'supplier@lengfeng.demo';

        f.license_info = f.license_info || {};
        fillEmpty(f.license_info, 'name', (r && r.name) || '演示供应商');
        fillEmpty(f.license_info, 'code', '91310000MA1FLSUP01');
        fillEmpty(f.license_info, 'start_date', '2024-01-01');
        fillEmpty(f.license_info, 'valid_date', '长期有效');
        fillEmpty(f.license_info, 'found_date', '2024-01-01');
        fillEmpty(f.license_info, 'address', (r && r.detailAddress) || '上海市浦东新区张江路');

        f.legal_info = f.legal_info || {};
        fillEmpty(f.legal_info, 'cert_type', '身份证');
        fillEmpty(f.legal_info, 'legal_name', (r && r.contactName) || '演示法人');
        fillEmpty(f.legal_info, 'id_no', '310101199001011234');
        fillEmpty(f.legal_info, 'id_start_date', '2020-01-01');
        fillEmpty(f.legal_info, 'id_valid_date', '2040-01-01');
        fillEmpty(f.legal_info, 'legal_addr', (r && r.detailAddress) || '上海市浦东新区张江路');
        if (!f.contact_name) f.contact_name = f.legal_info.legal_name || '';

        f.card_info = f.card_info || {};
        fillEmpty(f.card_info, 'account_name', f.license_info.name || (r && r.name) || '');
        fillEmpty(f.card_info, 'card_no', '6222021001123456789');
        fillEmpty(f.card_info, 'bank_name', '中国工商银行');
        fillEmpty(f.card_info, 'bank_branch', '中国工商银行上海张江支行');

        if (!f.license_pic) f.license_pic = true;
        if (!f.legal_cert_front_pic) f.legal_cert_front_pic = true;
        if (!f.legal_cert_back_pic) f.legal_cert_back_pic = true;
        if (!f.open_license_pic) f.open_license_pic = true;
        if (!f.store_header_pic) f.store_header_pic = true;
        if (!f.store_indoor_pic) f.store_indoor_pic = true;
        if (!f.store_cashier_desk_pic) f.store_cashier_desk_pic = true;

        if (st === '进件成功' || st === '已进件' || st === '审核成功') {
            f.payment_agreement_signed = true;
            f.payment_agreement = f.payment_agreement || {};
            fillEmpty(f.payment_agreement, 'type', SUPPLIER_PAYMENT_AGREEMENT.type);
            fillEmpty(f.payment_agreement, 'name', SUPPLIER_PAYMENT_AGREEMENT.name);
            fillEmpty(f.payment_agreement, 'url', SUPPLIER_PAYMENT_AGREEMENT.url);
            f.payment_agreement.signed = true;
        } else {
            f.payment_agreement = f.payment_agreement || {
                type: SUPPLIER_PAYMENT_AGREEMENT.type,
                name: SUPPLIER_PAYMENT_AGREEMENT.name,
                url: SUPPLIER_PAYMENT_AGREEMENT.url,
                signed: !!f.payment_agreement_signed
            };
            fillEmpty(f.payment_agreement, 'type', SUPPLIER_PAYMENT_AGREEMENT.type);
            fillEmpty(f.payment_agreement, 'name', SUPPLIER_PAYMENT_AGREEMENT.name);
            fillEmpty(f.payment_agreement, 'url', SUPPLIER_PAYMENT_AGREEMENT.url);
        }
        return f;
    }

    function panelSupplierOnboarding(r) {
        var recordKey = onboardRecordKey('supplier', r.id);
        function freshSupplierDefaults() {
            return resourceOnboardingDefaults(
                r.shortName || r.name,
                r.detailAddress,
                r.phone,
                r.id,
                'supplier'
            );
        }
        var onboardingDefaults = freshSupplierDefaults();
        var p = el('div', 'supplier-detail-tab');

        p.appendChild(sectionTitle('进件信息'));
        var onboardingWrap = el('div', 'supplier-onboard-detail-wrap');
        function renderOnboardingInfo() {
            var huifuMeta = supplierHuifuAccountMeta(r);
            onboardingWrap.innerHTML = '';
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            onboardingSummary.recordKey = recordKey;
            var view = buildOnboardViewFields({
                recordKey: recordKey,
                defaults: onboardingDefaults,
                huifuMerchantNo: huifuMeta.merchantNo,
                bindKind: 'supplier',
                bindEntityId: r.id,
                shortName: r.shortName || r.name,
                merchantName: r.name,
                contactMobile: r.phone,
                onboardStatus: r.onboard,
                title: '供应商进件',
                subjectType: '供应商'
            });
            var displayFields = ensureSupplierOnboardingFieldsForDisplay(view.fields, r);
            appendGroupedSupplierOnboardingDetail(onboardingWrap, displayFields, {
                shortName: view.shortName || r.shortName || r.name,
                merchantName: r.name,
                placeName: r.shortName || r.name,
                merchantNo: view.merchantNo || huifuMeta.merchantNo,
                payStatus:
                    huifuMeta.payStatus && huifuMeta.payStatus !== '—'
                        ? huifuMeta.payStatus
                        : view.payStatus,
                onboardStatus: archiveOnboardEnum(onboardingSummary, r.onboard)
            });
        }
        renderOnboardingInfo();
        p.appendChild(onboardingWrap);

        p.appendChild(sectionTitle('供应商进件'));
        var onboard = el('div', 'store-onboard-section store-onboard-section--white');
        var bar = el('div', 'erp-actions-row supplier-detail-onboard-actions');
        var bindActions = null;
        function refreshList() {
            renderOnboardingInfo();
            renderOnboardingTable();
            if (bindActions && typeof bindActions.refresh === 'function') bindActions.refresh();
        }
        var go = mkBtn('去进件', true);
        go.addEventListener('click', function () {
            openOnboardResource(
                '供应商进件',
                r.shortName || r.name,
                freshSupplierDefaults(),
                recordKey,
                {
                    supplierId: r.id,
                    onChange: refreshList
                }
            );
        });
        bar.appendChild(go);
        bindActions = mountHuifuBindActions(bar, {
            kind: 'supplier',
            entityId: r.id,
            entityName: r.shortName || r.name,
            onChange: refreshList
        });
        onboard.appendChild(bar);
        var tableWrap = el('div');
        function renderOnboardingTable() {
            var huifuMeta = supplierHuifuAccountMeta(r);
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            tableWrap.innerHTML = '';
            tableWrap.appendChild(
                dataTable(
                    ONBOARD_LIST_HEADERS,
                    buildEntityOnboardListRows(
                        {
                            kind: 'supplier',
                            entityId: r.id,
                            merchantName: r.name,
                            subjectType: '供应商',
                            groupName: r.subjectName,
                            onboardStatus: onboardingSummary.auditStatus || onboardingSummary.status,
                            fallbackMerchantNo: huifuMeta.merchantNo,
                            settlementSubject: r.settleInfo,
                            contactMobile: r.phone,
                            submitTime: formatTs(onboardingSummary.submittedAt),
                            recordKey: recordKey,
                            defaults: onboardingDefaults,
                            title: '供应商进件',
                            shortName: r.shortName || r.name,
                            openModal: function (forceView) {
                                openOnboardResource(
                                    '供应商进件',
                                    r.shortName || r.name,
                                    freshSupplierDefaults(),
                                    recordKey,
                                    {
                                        forceView: !!forceView,
                                        supplierId: r.id,
                                        onChange: refreshList
                                    }
                                );
                            }
                        },
                        refreshList
                    )
                )
            );
        }
        renderOnboardingTable();
        onboard.appendChild(tableWrap);
        onboard.appendChild(
            el(
                'p',
                'erp-page__note mdm-detail-note',
                '无论是否已有汇付商户号，均可再次「去进件」或「绑定商户号」。进件审核流程：门店 → BD → 财务 → 汇付（审核操作在审核中心，MDM仅发起与保存）。'
            )
        );
        p.appendChild(onboard);
        return p;
    }

    function panelResourceCommLike(tabKind) {
        return panelCommProdPerf(tabKind === 'comm' ? 'comm' : tabKind === 'prod' ? 'prod' : 'perf');
    }

    /**
     * 供应商档案 · 清分明细（采购款）
     * 命名取「清分」而非「结算」：对齐结算中心链路「清分 → 结算/结款 → 入账」；
     * 供应商侧是订单行采购款入池明细（清分台账口径），不是门店分佣，也不是结款单汇总。
     */
    function listSupplierClearingDemo(r) {
        var sid = String((r && r.id) || '').trim();
        var sname = String((r && r.name) || '').trim();
        var all = [
            {
                supplierId: 'SUP20188301',
                supplier: '超管创建仓库042402',
                orderNo: 'ORD-2610312466502',
                lineNo: 'ORD-2610312466502-1',
                orderType: '零售',
                product: '火龙果',
                qty: 2,
                goods: '0.04',
                deduct: '0.00',
                net: '0.04',
                clearStatus: '已清分',
                settleStatus: '待结款',
                postingStatus: '待入账',
                settleAmount: '—',
                related: 'ST_357556279620669440',
                triggerNode: '订单履约确认后',
                orderTime: '2026-10-31 13:58:02',
                exception: '—'
            },
            {
                supplierId: 'SUP20188301',
                supplier: '超管创建仓库042402',
                orderNo: 'ORD-261016200015',
                lineNo: 'ORD-261016200015-2',
                orderType: '零售',
                product: '芒果干',
                qty: 2,
                goods: '0.80',
                deduct: '0.16',
                net: '0.64',
                clearStatus: '已清分',
                settleStatus: '结款中',
                postingStatus: '待入账',
                settleAmount: '—',
                related: 'ST_2086759712106688514',
                triggerNode: '订单履约确认后',
                orderTime: '2026-10-16 09:10:00',
                exception: '—'
            },
            {
                supplierId: 'SUP20188301',
                supplier: '超管创建仓库042402',
                orderNo: 'ORD-261013200012',
                lineNo: 'ORD-261013200012-1',
                orderType: '零售',
                product: '白芭乐-快递-ss',
                qty: 1,
                goods: '0.30',
                deduct: '0.06',
                net: '0.24',
                clearStatus: '已清分',
                settleStatus: '已结款',
                postingStatus: '已入账',
                settleAmount: '0.24',
                related: 'ST_2088198765544431618',
                triggerNode: '售后期结束',
                orderTime: '2026-10-13 10:22:00',
                exception: '—'
            },
            {
                supplierId: 'SUP20188302',
                supplier: '小牛供应链',
                orderNo: 'ORD-2610307754308',
                lineNo: 'ORD-2610307754308-1',
                orderType: '代采',
                product: '低糖养乐多',
                qty: 3,
                goods: '1.50',
                deduct: '0.00',
                net: '1.50',
                clearStatus: '已清分',
                settleStatus: '已结款',
                postingStatus: '已入账',
                settleAmount: '1.50',
                related: 'ST_351310165011607552',
                triggerNode: '订单履约确认后',
                orderTime: '2026-10-30 18:05:11',
                exception: '—'
            },
            {
                supplierId: 'SUP20188302',
                supplier: '小牛供应链',
                orderNo: 'ORD-261008200001',
                lineNo: 'ORD-261008200001-1',
                orderType: '零售',
                product: '马群-莲藕-快递配送',
                qty: 5,
                goods: '12.00',
                deduct: '0.60',
                net: '11.40',
                clearStatus: '已清分',
                settleStatus: '待结算',
                postingStatus: '待入账',
                settleAmount: '—',
                related: '—',
                triggerNode: '售后期结束',
                orderTime: '2026-10-08 14:20:00',
                exception: '—'
            },
            {
                supplierId: 'SUP20188303',
                supplier: '珠宝集采中心',
                orderNo: 'ORD-2609104841852',
                lineNo: '353852301770752223',
                orderType: '零售',
                product: '低糖养乐多',
                qty: 1,
                goods: '0.02',
                deduct: '0.01',
                net: '0.01',
                clearStatus: '清分异常',
                settleStatus: '待结算',
                postingStatus: '待入账',
                settleAmount: '—',
                related: 'ST_358643443066482688',
                triggerNode: '订单履约确认后',
                orderTime: '2026-09-10 11:05:00',
                exception: '未配置供应商结算账户或结算主体'
            }
        ];
        var matched = all.filter(function (row) {
            if (sid && row.supplierId === sid) return true;
            if (sname && row.supplier === sname) return true;
            return false;
        });
        var base = matched.length ? matched : all.filter(function (row) {
            return row.supplierId === 'SUP20188301';
        });
        var owner = base[0] || { supplierId: sid || 'SUP20188301', supplier: sname || '超管创建仓库042402' };
        return preSettleRefundClearingRows(owner.supplierId, owner.supplier).concat(base);
    }

    /* 结算前退款样例：每个供应商的清分明细都能直接看到。净额 > 0 待结算；净额 = 0 结算关闭。 */
    function preSettleRefundClearingRows(supplierId, supplier) {
        return [
            {
                supplierId: supplierId,
                supplier: supplier,
                orderNo: 'ORD-261129900101',
                lineNo: 'ORD-261129900101-1',
                orderType: '零售',
                product: '芒果干',
                qty: 1,
                goods: '2.56',
                deduct: '0.00',
                net: '1.20',
                clearStatus: '已清分',
                settleStatus: '待结算',
                postingStatus: '待入账',
                settleAmount: '—',
                related: '—',
                triggerNode: '订单履约确认后',
                orderTime: '2026-11-29 09:20:00',
                exception: '—'
            },
            {
                supplierId: supplierId,
                supplier: supplier,
                orderNo: 'ORD-261129900102',
                lineNo: 'ORD-261129900102-1',
                orderType: '代采',
                product: '低糖养乐多',
                qty: 1,
                goods: '14.00',
                deduct: '0.00',
                net: '8.40',
                clearStatus: '已清分',
                settleStatus: '待结算',
                postingStatus: '待入账',
                settleAmount: '—',
                related: '—',
                triggerNode: '订单履约确认后',
                orderTime: '2026-11-29 09:40:00',
                exception: '—'
            },
            {
                supplierId: supplierId,
                supplier: supplier,
                orderNo: 'ORD-261129900103',
                lineNo: 'ORD-261129900103-1',
                orderType: '零售',
                product: '芒果干',
                qty: 1,
                goods: '2.56',
                deduct: '0.00',
                net: '0.00',
                clearStatus: '已清分',
                settleStatus: '结算关闭',
                postingStatus: '—',
                settleAmount: '—',
                related: '—',
                triggerNode: '订单履约确认后',
                orderTime: '2026-11-29 10:10:00',
                exception: '—'
            },
            {
                supplierId: supplierId,
                supplier: supplier,
                orderNo: 'ORD-261129900104',
                lineNo: 'ORD-261129900104-1',
                orderType: '代采',
                product: '低糖养乐多',
                qty: 1,
                goods: '14.00',
                deduct: '0.00',
                net: '0.00',
                clearStatus: '已清分',
                settleStatus: '结算关闭',
                postingStatus: '—',
                settleAmount: '—',
                related: '—',
                triggerNode: '订单履约确认后',
                orderTime: '2026-11-29 10:30:00',
                exception: '—'
            }
        ];
    }

    function settleStatusTagHtml(v) {
        var text = String(v || '—');
        var safe = text.replace(/</g, '&lt;').replace(/>/g, '&gt;');
        if (/已结款|已入账|已清分/.test(text)) {
            return { html: '<span class="status active">' + safe + '</span>' };
        }
        if (/异常|失败/.test(text)) {
            return { html: '<span class="status inactive">' + safe + '</span>' };
        }
        return safe;
    }

    function panelSupplierClearingDetail(r) {
        var root = el('div', 'supplier-detail-tab');
        root.appendChild(sectionTitle('清分明细'));
        root.appendChild(
            el(
                'p',
                'erp-page__note mdm-detail-note',
                '链路：清分 → 结算/结款 → 入账；结款单汇总请到结算中心「供应商结算」查看。'
            )
        );

        var state = {
            query: '',
            clearStatus: '',
            settleStatus: ''
        };
        var summaryHost = el('div');
        var tableHost = el('div');
        var filterBar = el('div', 'store-ledger-filter');

        function moneyText(v) {
            if (v == null || v === '' || v === '—') return '—';
            var n = Number(v);
            if (isNaN(n)) return String(v);
            return n.toFixed(2);
        }

        function sumField(rows, key) {
            return rows.reduce(function (n, row) {
                var v = Number(row[key]);
                return n + (isNaN(v) ? 0 : v);
            }, 0);
        }

        function filteredRows() {
            return listSupplierClearingDemo(r).filter(function (row) {
                if (state.clearStatus && row.clearStatus !== state.clearStatus) return false;
                if (state.settleStatus && row.settleStatus !== state.settleStatus) return false;
                if (state.query) {
                    var q = state.query.toLowerCase();
                    var blob = (row.orderNo + ' ' + row.lineNo + ' ' + row.product).toLowerCase();
                    if (blob.indexOf(q) < 0) return false;
                }
                return true;
            });
        }

        function paintSummary(rows) {
            summaryHost.innerHTML = '';
            summaryHost.appendChild(
                summaryBar([
                    ['明细行数', String(rows.length) + ' 行'],
                    ['采购款合计', moneyText(sumField(rows, 'goods'))],
                    ['扣减合计', moneyText(sumField(rows, 'deduct'))],
                    ['净额合计', moneyText(sumField(rows, 'net'))],
                    [
                        '已结款金额',
                        moneyText(
                            sumField(
                                rows.filter(function (x) {
                                    return x.settleStatus === '已结款' || x.settleAmount !== '—';
                                }),
                                'settleAmount'
                            )
                        )
                    ]
                ])
            );
        }

        function paintTable(rows) {
            tableHost.innerHTML = '';
            if (!rows.length) {
                tableHost.appendChild(emptyNote('暂无该供应商的采购款清分明细'));
                return;
            }
            var headers = [
                '订单号',
                '子订单号',
                '订单类型',
                '商品',
                '数量',
                '采购款（货款）',
                '扣减合计',
                '净额',
                '起算节点',
                '清分状态',
                '结算状态',
                '入账状态',
                '结款金额',
                '关联结款单',
                '下单时间',
                '异常说明'
            ];
            var bodyRows = rows.map(function (row) {
                return [
                    row.orderNo,
                    row.lineNo,
                    row.orderType,
                    row.product,
                    String(row.qty),
                    moneyText(row.goods),
                    moneyText(row.deduct),
                    moneyText(row.net),
                    row.triggerNode || '—',
                    settleStatusTagHtml(row.clearStatus),
                    settleStatusTagHtml(row.settleStatus),
                    settleStatusTagHtml(row.postingStatus),
                    moneyText(row.settleAmount),
                    row.related || '—',
                    row.orderTime,
                    row.exception || '—'
                ];
            });
            tableHost.appendChild(dataTable(headers, bodyRows));
        }

        function render() {
            var rows = filteredRows();
            paintSummary(rows);
            paintTable(rows);
        }

        function filterField(labelText, control) {
            var grp = el('div', 'store-ledger-filter__field');
            if (labelText) grp.appendChild(el('label', 'store-ledger-filter__label', labelText));
            grp.appendChild(control);
            return grp;
        }

        var qInp = document.createElement('input');
        qInp.type = 'text';
        qInp.className = 'store-ledger-filter__control';
        qInp.placeholder = '订单号 / 商品';
        qInp.style.minWidth = '180px';

        var clearSel = document.createElement('select');
        clearSel.className = 'store-ledger-filter__control';
        [
            ['', '全部'],
            ['待清分', '待清分'],
            ['已清分', '已清分'],
            ['清分异常', '清分异常']
        ].forEach(function (opt) {
            var o = document.createElement('option');
            o.value = opt[0];
            o.textContent = opt[1];
            clearSel.appendChild(o);
        });

        var settleSel = document.createElement('select');
        settleSel.className = 'store-ledger-filter__control';
        [
            ['', '全部'],
            ['待结算', '待结算'],
            ['待结款', '待结款'],
            ['结款中', '结款中'],
            ['部分结款', '部分结款'],
            ['已结款', '已结款'],
            ['结款失败', '结款失败'],
            ['结算关闭', '结算关闭']
        ].forEach(function (opt) {
            var o = document.createElement('option');
            o.value = opt[0];
            o.textContent = opt[1];
            settleSel.appendChild(o);
        });

        var btnQuery = mkBtn('查询', true);
        var btnReset = mkBtn('重置', false);
        btnQuery.addEventListener('click', function () {
            state.query = String(qInp.value || '').trim();
            state.clearStatus = clearSel.value;
            state.settleStatus = settleSel.value;
            render();
        });
        btnReset.addEventListener('click', function () {
            qInp.value = '';
            clearSel.value = '';
            settleSel.value = '';
            state.query = '';
            state.clearStatus = '';
            state.settleStatus = '';
            render();
        });

        filterBar.appendChild(filterField('关键词', qInp));
        filterBar.appendChild(filterField('清分状态', clearSel));
        filterBar.appendChild(filterField('结算状态', settleSel));
        var actWrap = el('div', 'store-ledger-filter__actions');
        actWrap.appendChild(btnQuery);
        actWrap.appendChild(btnReset);
        filterBar.appendChild(actWrap);

        root.appendChild(filterBar);
        root.appendChild(summaryHost);
        root.appendChild(tableHost);
        render();
        return root;
    }

    /**
     * 供应商商品销售演示行（对齐选品库：商品编码/条形码；对齐订单：自提核销 + 快递履约）
     * pendingPickup=自提待核销；donePickup=自提已核销；
     * expressTransit=快递待发货/待收货；expressDone=快递已完成/已签收
     */
    function listSupplierProductSalesDemo(r) {
        var sid = String((r && r.id) || '').trim();
        var all = [
            {
                supplierId: 'SUP20188301',
                code: 'SPU00196',
                barcode: '6901234567890',
                name: '火龙果',
                spec: '白心 / 袋',
                category: '时令水果',
                channel: '商城',
                salesAmt: 1260.4,
                refundAmt: 36.0,
                qty: 420,
                pendingPickup: 48,
                donePickup: 210,
                expressTransit: 62,
                expressDone: 88,
                expired: 6,
                refunded: 12,
                refunding: 4
            },
            {
                supplierId: 'SUP20188301',
                code: 'SPU00184',
                barcode: '6901234567801',
                name: '白芭乐-快递-ss',
                spec: '100g / L',
                category: '时令水果',
                channel: '商城',
                salesAmt: 880.0,
                refundAmt: 48.5,
                qty: 310,
                pendingPickup: 0,
                donePickup: 0,
                expressTransit: 96,
                expressDone: 190,
                expired: 8,
                refunded: 14,
                refunding: 2
            },
            {
                supplierId: 'SUP20188301',
                code: 'SPU00204',
                barcode: '6909876543210',
                name: '低糖养乐多',
                spec: '低糖芒果味 / 箱',
                category: '酒水饮料',
                channel: '代采',
                salesAmt: 2560.0,
                refundAmt: 120.0,
                qty: 640,
                pendingPickup: 80,
                donePickup: 300,
                expressTransit: 100,
                expressDone: 140,
                expired: 10,
                refunded: 20,
                refunding: 6
            },
            {
                supplierId: 'SUP20188302',
                code: 'SPU00090',
                barcode: '6905555666677',
                name: '东北大米 5kg',
                spec: '5kg / 袋',
                category: '粮油调味',
                channel: '商城',
                salesAmt: 4320.0,
                refundAmt: 160.0,
                qty: 180,
                pendingPickup: 22,
                donePickup: 70,
                expressTransit: 38,
                expressDone: 40,
                expired: 4,
                refunded: 6,
                refunding: 0
            },
            {
                supplierId: 'SUP20188302',
                code: 'SKU00217',
                barcode: '6901111222233',
                name: '运费验收-快递常温2.5kg',
                spec: '2.5kg',
                category: '物流服务',
                channel: '代采',
                salesAmt: 96.0,
                refundAmt: 0,
                qty: 48,
                pendingPickup: 0,
                donePickup: 0,
                expressTransit: 12,
                expressDone: 36,
                expired: 0,
                refunded: 0,
                refunding: 0
            },
            {
                supplierId: 'SUP20188303',
                code: 'SPU00085',
                barcode: '6904444555566',
                name: '圆茄 优质',
                spec: '约500g',
                category: '新鲜蔬菜',
                channel: '直播',
                salesAmt: 680.5,
                refundAmt: 40.0,
                qty: 260,
                pendingPickup: 40,
                donePickup: 120,
                expressTransit: 50,
                expressDone: 36,
                expired: 8,
                refunded: 10,
                refunding: 2
            }
        ];
        var matched = all.filter(function (row) {
            return sid && row.supplierId === sid;
        });
        return matched.length ? matched : all.filter(function (row) {
            return row.supplierId === 'SUP20188301';
        });
    }

    function listSupplierPerfDemo(r) {
        var sid = String((r && r.id) || '').trim();
        var seed =
            sid === 'SUP20188302'
                ? [
                      { date: '2026-10-31', channel: '商城', fulfill: '自提', orders: 36, sales: 980.2, refundOrders: 2, refundAmt: 28.0, purchaseNet: 420.5, cleared: 400.0, settled: 180.0 },
                      { date: '2026-10-31', channel: '商城', fulfill: '快递', orders: 28, sales: 760.0, refundOrders: 1, refundAmt: 16.5, purchaseNet: 310.0, cleared: 290.0, settled: 120.0 },
                      { date: '2026-10-30', channel: '代采', fulfill: '快递', orders: 18, sales: 1520.0, refundOrders: 0, refundAmt: 0, purchaseNet: 980.0, cleared: 980.0, settled: 980.0 },
                      { date: '2026-10-29', channel: '商城', fulfill: '自提', orders: 22, sales: 640.0, refundOrders: 3, refundAmt: 42.0, purchaseNet: 260.0, cleared: 240.0, settled: 100.0 }
                  ]
                : sid === 'SUP20188303'
                  ? [
                        { date: '2026-10-28', channel: '直播', fulfill: '自提', orders: 40, sales: 520.0, refundOrders: 4, refundAmt: 36.0, purchaseNet: 210.0, cleared: 180.0, settled: 60.0 },
                        { date: '2026-10-27', channel: '直播', fulfill: '快递', orders: 16, sales: 260.5, refundOrders: 1, refundAmt: 12.0, purchaseNet: 110.0, cleared: 90.0, settled: 40.0 }
                    ]
                  : [
                        { date: '2026-10-31', channel: '商城', fulfill: '自提', orders: 52, sales: 1480.6, refundOrders: 3, refundAmt: 48.0, purchaseNet: 620.4, cleared: 580.0, settled: 240.0 },
                        { date: '2026-10-31', channel: '商城', fulfill: '快递', orders: 44, sales: 1320.0, refundOrders: 2, refundAmt: 36.5, purchaseNet: 540.0, cleared: 500.0, settled: 210.0 },
                        { date: '2026-10-30', channel: '代采', fulfill: '快递', orders: 20, sales: 1680.0, refundOrders: 1, refundAmt: 24.0, purchaseNet: 1100.0, cleared: 1100.0, settled: 860.0 },
                        { date: '2026-10-30', channel: '商城', fulfill: '自提', orders: 30, sales: 860.0, refundOrders: 2, refundAmt: 30.0, purchaseNet: 360.0, cleared: 340.0, settled: 160.0 },
                        { date: '2026-10-29', channel: '直播', fulfill: '快递', orders: 12, sales: 420.0, refundOrders: 0, refundAmt: 0, purchaseNet: 180.0, cleared: 160.0, settled: 80.0 }
                    ];
        return seed;
    }

    function moneyPlain2(n) {
        var v = Number(n);
        if (isNaN(v)) return '0.00';
        return v.toFixed(2);
    }

    /** 供应商详情 · 商品统计：按选品库商品编码聚合，履约覆盖自提核销 + 快递签收 */
    function panelSupplierProductStats(r) {
        var root = el('div', 'supplier-detail-tab');
        root.appendChild(sectionTitle('商品统计'));
        root.appendChild(
            el(
                'p',
                'erp-page__note mdm-detail-note',
                '按选品库「商品编码 / 商品条形码」聚合销售域成交。待履约 = 自提待核销 + 快递在途（待发货/待收货）；已履约 = 自提已核销 + 快递已完成。不再使用商品ID。'
            )
        );

        var state = { name: '', code: '', category: '', channel: '' };
        var summaryHost = el('div');
        var tableHost = el('div');
        var filterBar = el('div', 'store-ledger-filter');

        function pendingOf(row) {
            return Number(row.pendingPickup || 0) + Number(row.expressTransit || 0);
        }
        function doneOf(row) {
            return Number(row.donePickup || 0) + Number(row.expressDone || 0);
        }

        function filtered() {
            return listSupplierProductSalesDemo(r).filter(function (row) {
                if (state.name && String(row.name).indexOf(state.name) < 0) return false;
                if (
                    state.code &&
                    String(row.code).indexOf(state.code) < 0 &&
                    String(row.barcode).indexOf(state.code) < 0
                ) {
                    return false;
                }
                if (state.category && row.category !== state.category) return false;
                if (state.channel && row.channel !== state.channel) return false;
                return true;
            });
        }

        function paint(rows) {
            var sales = 0;
            var refund = 0;
            var qty = 0;
            var pending = 0;
            var done = 0;
            var expired = 0;
            var refunded = 0;
            var refunding = 0;
            rows.forEach(function (row) {
                sales += Number(row.salesAmt) || 0;
                refund += Number(row.refundAmt) || 0;
                qty += Number(row.qty) || 0;
                pending += pendingOf(row);
                done += doneOf(row);
                expired += Number(row.expired) || 0;
                refunded += Number(row.refunded) || 0;
                refunding += Number(row.refunding) || 0;
            });
            summaryHost.innerHTML = '';
            summaryHost.appendChild(
                summaryBar([
                    ['商品成交金额', '¥' + moneyPlain2(sales)],
                    ['商品退款金额', '¥' + moneyPlain2(refund)],
                    ['商品销量', String(qty)],
                    ['待履约', String(pending)],
                    ['已履约', String(done)],
                    ['已过期', String(expired)],
                    ['已退款', String(refunded)],
                    ['退款中', String(refunding)]
                ])
            );
            tableHost.innerHTML = '';
            if (!rows.length) {
                tableHost.appendChild(emptyNote('暂无商品销售统计'));
                return;
            }
            tableHost.appendChild(
                dataTable(
                    [
                        '商品编码',
                        '商品条形码',
                        '商品信息',
                        '商品类目',
                        '售卖渠道',
                        '成交金额',
                        '退款金额',
                        '销量',
                        '待履约',
                        '已履约',
                        '自提待核销',
                        '自提已核销',
                        '快递在途',
                        '快递已完成',
                        '已过期',
                        '已退款'
                    ],
                    rows.map(function (row) {
                        return [
                            row.code,
                            row.barcode,
                            row.name + (row.spec ? '（' + row.spec + '）' : ''),
                            row.category,
                            row.channel,
                            moneyPlain2(row.salesAmt),
                            moneyPlain2(row.refundAmt),
                            String(row.qty),
                            String(pendingOf(row)),
                            String(doneOf(row)),
                            String(row.pendingPickup || 0),
                            String(row.donePickup || 0),
                            String(row.expressTransit || 0),
                            String(row.expressDone || 0),
                            String(row.expired || 0),
                            String(row.refunded || 0)
                        ];
                    })
                )
            );
        }

        function filterField(labelText, control) {
            var grp = el('div', 'store-ledger-filter__field');
            if (labelText) grp.appendChild(el('label', 'store-ledger-filter__label', labelText));
            grp.appendChild(control);
            return grp;
        }

        var nameInp = document.createElement('input');
        nameInp.type = 'text';
        nameInp.className = 'store-ledger-filter__control';
        nameInp.placeholder = '商品名称';
        nameInp.style.minWidth = '140px';

        var codeInp = document.createElement('input');
        codeInp.type = 'text';
        codeInp.className = 'store-ledger-filter__control';
        codeInp.placeholder = '商品编码 / 条形码';
        codeInp.style.minWidth = '160px';

        var catSel = document.createElement('select');
        catSel.className = 'store-ledger-filter__control';
        [['', '全部'], ['时令水果', '时令水果'], ['酒水饮料', '酒水饮料'], ['粮油调味', '粮油调味'], ['新鲜蔬菜', '新鲜蔬菜'], ['物流服务', '物流服务']].forEach(
            function (opt) {
                var o = document.createElement('option');
                o.value = opt[0];
                o.textContent = opt[1];
                catSel.appendChild(o);
            }
        );

        var chSel = document.createElement('select');
        chSel.className = 'store-ledger-filter__control';
        [['', '全部'], ['商城', '商城'], ['代采', '代采'], ['直播', '直播']].forEach(function (opt) {
            var o = document.createElement('option');
            o.value = opt[0];
            o.textContent = opt[1];
            chSel.appendChild(o);
        });

        var btnQuery = mkBtn('查询', true);
        var btnReset = mkBtn('重置', false);
        btnQuery.addEventListener('click', function () {
            state.name = String(nameInp.value || '').trim();
            state.code = String(codeInp.value || '').trim();
            state.category = catSel.value;
            state.channel = chSel.value;
            paint(filtered());
        });
        btnReset.addEventListener('click', function () {
            nameInp.value = '';
            codeInp.value = '';
            catSel.value = '';
            chSel.value = '';
            state = { name: '', code: '', category: '', channel: '' };
            paint(filtered());
        });

        filterBar.appendChild(filterField('商品名称', nameInp));
        filterBar.appendChild(filterField('编码/条码', codeInp));
        filterBar.appendChild(filterField('商品类目', catSel));
        filterBar.appendChild(filterField('售卖渠道', chSel));
        var act = el('div', 'store-ledger-filter__actions');
        act.appendChild(btnQuery);
        act.appendChild(btnReset);
        filterBar.appendChild(act);

        root.appendChild(filterBar);
        root.appendChild(summaryHost);
        root.appendChild(tableHost);
        paint(filtered());
        return root;
    }

    /** 供应商详情 · 业绩报表：按日×渠道×履约方式，衔接订单成交与清分结款 */
    function panelSupplierPerfReport(r) {
        var root = el('div', 'supplier-detail-tab');
        root.appendChild(sectionTitle('业绩报表'));
        root.appendChild(
            el(
                'p',
                'erp-page__note mdm-detail-note',
                '按订单管理成交口径汇总：渠道（商城/代采/直播）× 履约方式（自提/快递）。采购净额/清分/结款与「清分明细」同源，便于对照销售业绩与结算进度。'
            )
        );

        var state = { channel: '', fulfill: '', dateFrom: '', dateTo: '' };
        var summaryHost = el('div');
        var tableHost = el('div');
        var filterBar = el('div', 'store-ledger-filter');

        function filtered() {
            return listSupplierPerfDemo(r).filter(function (row) {
                if (state.channel && row.channel !== state.channel) return false;
                if (state.fulfill && row.fulfill !== state.fulfill) return false;
                if (state.dateFrom && row.date < state.dateFrom) return false;
                if (state.dateTo && row.date > state.dateTo) return false;
                return true;
            });
        }

        function paint(rows) {
            var orders = 0;
            var sales = 0;
            var refundOrders = 0;
            var refundAmt = 0;
            var purchaseNet = 0;
            var cleared = 0;
            var settled = 0;
            rows.forEach(function (row) {
                orders += Number(row.orders) || 0;
                sales += Number(row.sales) || 0;
                refundOrders += Number(row.refundOrders) || 0;
                refundAmt += Number(row.refundAmt) || 0;
                purchaseNet += Number(row.purchaseNet) || 0;
                cleared += Number(row.cleared) || 0;
                settled += Number(row.settled) || 0;
            });
            summaryHost.innerHTML = '';
            summaryHost.appendChild(
                summaryBar([
                    ['成交订单数', String(orders)],
                    ['成交金额', '¥' + moneyPlain2(sales)],
                    ['退款订单数', String(refundOrders)],
                    ['退款金额', '¥' + moneyPlain2(refundAmt)],
                    ['采购净额', '¥' + moneyPlain2(purchaseNet)],
                    ['已清分金额', '¥' + moneyPlain2(cleared)],
                    ['已结款金额', '¥' + moneyPlain2(settled)]
                ])
            );
            tableHost.innerHTML = '';
            if (!rows.length) {
                tableHost.appendChild(emptyNote('暂无业绩数据'));
                return;
            }
            tableHost.appendChild(
                dataTable(
                    [
                        '日期',
                        '售卖渠道',
                        '履约方式',
                        '成交订单数',
                        '成交金额',
                        '退款订单数',
                        '退款金额',
                        '采购净额',
                        '已清分金额',
                        '已结款金额'
                    ],
                    rows.map(function (row) {
                        return [
                            row.date,
                            row.channel,
                            row.fulfill,
                            String(row.orders),
                            moneyPlain2(row.sales),
                            String(row.refundOrders),
                            moneyPlain2(row.refundAmt),
                            moneyPlain2(row.purchaseNet),
                            moneyPlain2(row.cleared),
                            moneyPlain2(row.settled)
                        ];
                    })
                )
            );
        }

        function filterField(labelText, control) {
            var grp = el('div', 'store-ledger-filter__field');
            if (labelText) grp.appendChild(el('label', 'store-ledger-filter__label', labelText));
            grp.appendChild(control);
            return grp;
        }

        var chSel = document.createElement('select');
        chSel.className = 'store-ledger-filter__control';
        [['', '全部'], ['商城', '商城'], ['代采', '代采'], ['直播', '直播']].forEach(function (opt) {
            var o = document.createElement('option');
            o.value = opt[0];
            o.textContent = opt[1];
            chSel.appendChild(o);
        });

        var fulfillSel = document.createElement('select');
        fulfillSel.className = 'store-ledger-filter__control';
        [['', '全部'], ['自提', '自提'], ['快递', '快递']].forEach(function (opt) {
            var o = document.createElement('option');
            o.value = opt[0];
            o.textContent = opt[1];
            fulfillSel.appendChild(o);
        });

        var dateFrom = document.createElement('input');
        dateFrom.type = 'date';
        dateFrom.className = 'store-ledger-filter__control';
        var dateTo = document.createElement('input');
        dateTo.type = 'date';
        dateTo.className = 'store-ledger-filter__control';

        var btnQuery = mkBtn('查询', true);
        var btnReset = mkBtn('重置', false);
        btnQuery.addEventListener('click', function () {
            state.channel = chSel.value;
            state.fulfill = fulfillSel.value;
            state.dateFrom = dateFrom.value || '';
            state.dateTo = dateTo.value || '';
            paint(filtered());
        });
        btnReset.addEventListener('click', function () {
            chSel.value = '';
            fulfillSel.value = '';
            dateFrom.value = '';
            dateTo.value = '';
            state = { channel: '', fulfill: '', dateFrom: '', dateTo: '' };
            paint(filtered());
        });

        filterBar.appendChild(filterField('售卖渠道', chSel));
        filterBar.appendChild(filterField('履约方式', fulfillSel));
        filterBar.appendChild(filterField('开始日期', dateFrom));
        filterBar.appendChild(filterField('结束日期', dateTo));
        var act = el('div', 'store-ledger-filter__actions');
        act.appendChild(btnQuery);
        act.appendChild(btnReset);
        filterBar.appendChild(act);

        root.appendChild(filterBar);
        root.appendChild(summaryHost);
        root.appendChild(tableHost);
        paint(filtered());
        return root;
    }

    function panelArchiveContracts(scene, name) {
        if (window.LfContract && typeof window.LfContract.renderPartyTaskPanel === 'function') {
            return window.LfContract.renderPartyTaskPanel(scene, name);
        }
        return el('div', 'supplier-detail-tab', '合同模块未加载');
    }

    function openSupplier(tr) {
        var r = rowToSupplier(tr);
        if (!r) {
            if (typeof showToast === 'function') showToast('无法读取供应商行数据', 'error');
            return;
        }
        var tags = [];
        if (r.status === '正常') tags.push({ kind: 'green', label: '正常' });
        else tags.push({ kind: 'gray', label: r.status });
        attachDrawer({
            title: '供应商详情',
            heroName: r.shortName || r.name,
            heroTags: tags,
            sourceRow: tr,
            metaLines: ['供应商ID：' + r.id + ' · 所属组织：' + r.subjectName],
            wideClass: 'store-drawer--supplier-wide',
            tabIds: ['base', 'onboard', 'contract', 'clearing', 'prod', 'perf'],
            tabLabels: ['基础信息', '进件信息', '合同信息', '清分明细', '商品统计', '业绩报表'],
            bodies: {
                base: panelResourceBaseSupplier(r, tr),
                onboard: panelSupplierOnboarding(r),
                contract: panelArchiveContracts('supplier', r.name),
                clearing: panelSupplierClearingDetail(r),
                prod: panelSupplierProductStats(r),
                perf: panelSupplierPerfReport(r)
            }
        });
    }

    function rowToLiveRoom(tr) {
        var c = tr.querySelectorAll('td');
        if (c.length < 12) return null;
        return {
            id: cellPlain(c[0]),
            subjectName: cellPlain(c[1]),
            name: cellPlain(c[2]),
            typeLabel: cellPlain(c[3]),
            anchorId: cellPlain(c[4]),
            anchorName: cellPlain(c[5]),
            contactName: cellPlain(c[6]),
            phone: cellPlain(c[7]),
            viewPermissionLabel: cellPlain(c[8]),
            createTime: cellPlain(c[9]),
            withdrawPhone: cellPlain(c[10]),
            status: cellStatus(c[11])
        };
    }

    function panelLiveBase(r) {
        var p = el('div', 'supplier-detail-tab');
        p.appendChild(sectionTitle('基础信息'));
        var grid = el('div', 'supplier-detail-grid');
        grid.appendChild(detailCell('直播间ID', r.id));
        grid.appendChild(detailCell('主体名称', r.subjectName));
        grid.appendChild(detailCell('直播间名称', r.name));
        grid.appendChild(detailCell('直播类型', r.typeLabel));
        grid.appendChild(detailCell('主播ID', r.anchorId));
        grid.appendChild(detailCell('主播名称', r.anchorName));
        grid.appendChild(detailCell('负责人', r.contactName));
        grid.appendChild(detailCell('手机号码', r.phone));
        grid.appendChild(detailCell('观看权限', r.viewPermissionLabel));
        grid.appendChild(detailCell('创建时间', r.createTime));
        grid.appendChild(detailCell('可提现手机号', r.withdrawPhone));
        grid.appendChild(detailCellTagged('状态', r.status, true));
        p.appendChild(grid);
        return p;
    }

    function panelLiveSessions() {
        var d = el('div', 'supplier-detail-tab');
        d.appendChild(sectionTitle('直播场次（业务系统）'));
        d.appendChild(
            el(
                'p',
                'erp-page__note mdm-detail-note',
                '业务系统在本直播间下创建场次；列表需业务侧同步后展示（原型示意）。'
            )
        );
        d.appendChild(dataTable(['场次编号', '计划开播', '计划结束', '渠道', '状态'], []));
        d.appendChild(emptyNote('暂无同步数据'));
        return d;
    }

    function panelLiveSessionProducts() {
        var d = el('div', 'supplier-detail-tab');
        d.appendChild(sectionTitle('场次商品（业务系统）'));
        d.appendChild(
            el('p', 'erp-page__note mdm-detail-note', '商品挂在场次下，随场次关联展示（原型示意）。')
        );
        d.appendChild(dataTable(['场次编号', '商品ID', '商品名称', '挂场状态'], []));
        d.appendChild(emptyNote('暂无同步数据'));
        return d;
    }

    function panelLiveOnboard(r) {
        var recordKey = onboardRecordKey('liveRoom', r.id);
        var onboardingDefaults = resourceOnboardingDefaults(r.name, r.name, r.phone);
        var d = el('div', 'supplier-detail-tab');

        d.appendChild(sectionTitle('进件信息'));
        var onboardingGrid = el('div', 'supplier-detail-grid');
        function renderOnboardingInfo() {
            onboardingGrid.innerHTML = '';
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            onboardingDetailCells(onboardingSummary.fields).forEach(function (cell) {
                onboardingGrid.appendChild(cell);
            });
        }
        renderOnboardingInfo();
        d.appendChild(onboardingGrid);

        d.appendChild(sectionTitle('直播间进件'));
        var wrap = el('div', 'store-onboard-section store-onboard-section--white');
        var bar = el('div', 'erp-actions-row supplier-detail-onboard-actions');
        var go = mkBtn('去进件', true);
        go.addEventListener('click', function () {
            openOnboardResource('直播间进件', r.name, onboardingDefaults, recordKey);
        });
        bar.appendChild(go);
        wrap.appendChild(bar);
        var tableWrap = el('div');
        function renderOnboardingTable() {
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            tableWrap.innerHTML = '';
            tableWrap.appendChild(
                dataTable(
                    ONBOARD_LIST_HEADERS,
                    [
                        buildOnboardListRow(
                            {
                                merchantName: r.name,
                                subjectType: '直播间',
                                groupName: r.subjectName,
                                onboardStatus: onboardingSummary.auditStatus || onboardingSummary.status,
                                huifuMerchantNo: 'HF-' + String(r.id || '').replace(/\s+/g, ''),
                                settlementSubject: '—',
                                contactMobile: r.phone,
                                submitTime: formatTs(onboardingSummary.submittedAt),
                                recordKey: recordKey,
                                defaults: onboardingDefaults,
                                title: '直播间进件',
                                shortName: r.name,
                                openModal: function (forceView) {
                                    openOnboardResource('直播间进件', r.name, onboardingDefaults, recordKey, {
                                        forceView: !!forceView
                                    });
                                }
                            },
                            function () {
                                renderOnboardingInfo();
                                renderOnboardingTable();
                            }
                        )
                    ]
                )
            );
        }
        renderOnboardingTable();
        wrap.appendChild(tableWrap);
        wrap.appendChild(
            el('p', 'erp-page__note mdm-detail-note', '进件审核流程：门店 → BD → 财务 → 汇付（审核操作在审核中心，MDM仅发起与保存）。')
        );
        d.appendChild(wrap);
        d.appendChild(
            el('p', 'erp-page__note mdm-detail-note', '进件与结算信息走统一进件流程（原型示意）。')
        );
        return d;
    }

    function openLiveRoom(tr) {
        var r = rowToLiveRoom(tr);
        if (!r) {
            if (typeof showToast === 'function') showToast('无法读取直播间行数据', 'error');
            return;
        }
        var tags = [];
        if (r.status === '启用') tags.push({ kind: 'green', label: '启用' });
        else tags.push({ kind: 'gray', label: r.status });
        attachDrawer({
            title: '直播间详情',
            heroName: r.name,
            heroTags: tags,
            metaLines: [
                '直播间ID：' + r.id + ' · 所属组织：' + r.subjectName,
                '主播：' + r.anchorName + '（' + r.anchorId + '）'
            ],
            wideClass: 'store-drawer--supplier-wide',
            tabIds: ['base', 'onboard', 'sessions', 'products'],
            tabLabels: ['基础信息', '进件信息', '直播场次（业务）', '场次商品（业务）'],
            bodies: {
                base: panelLiveBase(r),
                onboard: panelLiveOnboard(r),
                sessions: panelLiveSessions(),
                products: panelLiveSessionProducts()
            }
        });
    }

    function rowToCarrier(tr) {
        var c = tr.querySelectorAll('td');
        if (c.length < 15) return null;
        return {
            id: cellPlain(c[0]),
            subjectName: cellPlain(c[1]),
            name: cellPlain(c[2]),
            region: cellPlain(c[3]),
            detailAddress: cellPlain(c[4]),
            typeLabel: cellPlain(c[5]),
            contactName: cellPlain(c[6]),
            phone: cellPlain(c[7]),
            createTime: cellPlain(c[8]),
            serviceArea: cellPlain(c[9]),
            settleInfo: cellPlain(c[10]),
            withdrawPhone: cellPlain(c[11]),
            channel: cellPlain(c[12]),
            onboard: cellPlain(c[13]),
            status: cellStatus(c[14])
        };
    }

    function panelCarrierBase(r) {
        var p = el('div', 'supplier-detail-tab');
        p.appendChild(sectionTitle('基础信息'));
        var grid = el('div', 'supplier-detail-grid');
        grid.appendChild(detailCell('承运商ID', r.id));
        grid.appendChild(detailCell('主体名称', r.subjectName));
        grid.appendChild(detailCell('承运商名称', r.name));
        grid.appendChild(detailCell('承运类型', r.typeLabel));
        grid.appendChild(detailCell('承运商地址', r.region));
        var addr = el('div', 'supplier-detail-cell supplier-detail-cell--span4');
        addr.appendChild(el('div', 'supplier-detail-cell__label', '详细地址'));
        var addrBody = el('div', 'supplier-detail-cell__body supplier-detail-cell__body--multiline');
        addrBody.textContent = nz(r.detailAddress);
        addr.appendChild(addrBody);
        grid.appendChild(addr);
        grid.appendChild(detailCell('负责人姓名', r.contactName));
        grid.appendChild(detailCell('手机号码', r.phone));
        grid.appendChild(detailCell('创建时间', r.createTime));
        grid.appendChild(detailCell('服务区域', r.serviceArea));
        grid.appendChild(detailCell('结算信息', r.settleInfo));
        grid.appendChild(detailCell('可提现手机号', r.withdrawPhone));
        grid.appendChild(detailCell('进件渠道', r.channel));
        grid.appendChild(detailCell('进件状态', r.onboard));
        grid.appendChild(detailCellTagged('承运商状态', r.status, true));
        p.appendChild(grid);
        return p;
    }

    function panelCarrierOnboarding(r) {
        var recordKey = onboardRecordKey('carrier', r.id);
        var onboardingDefaults = resourceOnboardingDefaults(r.name, r.detailAddress, r.phone);
        var p = el('div', 'supplier-detail-tab');

        p.appendChild(sectionTitle('进件信息'));
        var onboardingGrid = el('div', 'supplier-detail-grid');
        function renderOnboardingInfo() {
            onboardingGrid.innerHTML = '';
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            onboardingDetailCells(onboardingSummary.fields).forEach(function (cell) {
                onboardingGrid.appendChild(cell);
            });
        }
        renderOnboardingInfo();
        p.appendChild(onboardingGrid);

        p.appendChild(sectionTitle('承运商进件'));
        var onboard = el('div', 'store-onboard-section store-onboard-section--white');
        var bar = el('div', 'erp-actions-row supplier-detail-onboard-actions');
        var go = mkBtn('去进件', true);
        go.addEventListener('click', function () {
            openOnboardResource('承运商进件', r.name, onboardingDefaults, recordKey);
        });
        bar.appendChild(go);
        onboard.appendChild(bar);
        var tableWrap = el('div');
        function renderOnboardingTable() {
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            tableWrap.innerHTML = '';
            tableWrap.appendChild(
                dataTable(
                    ONBOARD_LIST_HEADERS,
                    [
                        buildOnboardListRow(
                            {
                                merchantName: r.name,
                                subjectType: '承运商',
                                groupName: r.subjectName,
                                onboardStatus: onboardingSummary.auditStatus || onboardingSummary.status,
                                huifuMerchantNo: 'HF-' + String(r.id || '').replace(/\s+/g, ''),
                                settlementSubject: r.settleInfo,
                                contactMobile: r.phone,
                                submitTime: formatTs(onboardingSummary.submittedAt),
                                recordKey: recordKey,
                                defaults: onboardingDefaults,
                                title: '承运商进件',
                                shortName: r.name,
                                openModal: function (forceView) {
                                    openOnboardResource('承运商进件', r.name, onboardingDefaults, recordKey, {
                                        forceView: !!forceView
                                    });
                                }
                            },
                            function () {
                                renderOnboardingInfo();
                                renderOnboardingTable();
                            }
                        )
                    ]
                )
            );
        }
        renderOnboardingTable();
        onboard.appendChild(tableWrap);
        onboard.appendChild(
            el('p', 'erp-page__note mdm-detail-note', '进件审核流程：门店 → BD → 财务 → 汇付（审核操作在审核中心，MDM仅发起与保存）。')
        );
        p.appendChild(onboard);
        return p;
    }

    function openCarrier(tr) {
        var r = rowToCarrier(tr);
        if (!r) {
            if (typeof showToast === 'function') showToast('无法读取承运商行数据', 'error');
            return;
        }
        var tags = [];
        if (r.status === '正常') tags.push({ kind: 'green', label: '正常' });
        else tags.push({ kind: 'gray', label: r.status });
        attachDrawer({
            title: '承运商详情',
            heroName: r.name,
            heroTags: tags,
            metaLines: ['承运商ID：' + r.id + ' · 所属组织：' + r.subjectName],
            wideClass: 'store-drawer--supplier-wide',
            tabIds: ['base', 'onboard', 'comm', 'prod', 'perf'],
            tabLabels: ['基础信息', '进件信息', '运单明细', '运力统计', '履约报表'],
            bodies: {
                base: panelCarrierBase(r),
                onboard: panelCarrierOnboarding(r),
                comm: panelResourceCommLike('comm'),
                prod: panelResourceCommLike('prod'),
                perf: panelResourceCommLike('perf')
            }
        });
    }

    function rowToWarehouse(tr) {
        var c = tr.querySelectorAll('td');
        if (c.length < 12) return null;
        var warehouseTypeRaw = cellPlain(c[3]);
        var warehouseType = warehouseTypeRaw === '门店' ? '门店' : '仓库';
        var levelRaw = cellPlain(c[4]);
        var levelLabel =
            warehouseType === '仓库' && (levelRaw === '中心仓' || levelRaw === '网格仓') ?
                levelRaw
            :   '';
        return {
            code: cellPlain(c[0]),
            subjectName: cellPlain(c[1]),
            name: cellPlain(c[2]),
            warehouseType: warehouseType,
            levelLabel: levelLabel,
            admin: cellPlain(c[5]),
            phone: cellPlain(c[6]),
            withdrawPhone: cellPlain(c[7]),
            location: cellPlain(c[8]),
            area: cellPlain(c[9]),
            createTime: cellPlain(c[10]),
            status: cellStatus(c[11])
        };
    }

    function panelWarehouseBase(r) {
        var p = el('div', 'supplier-detail-tab');
        p.appendChild(sectionTitle('基础信息'));
        var grid = el('div', 'supplier-detail-grid');
        grid.appendChild(detailCell('仓库编号', r.code));
        grid.appendChild(detailCell('主体名称', r.subjectName));
        grid.appendChild(detailCell('仓库名称', r.name));
        grid.appendChild(detailCell('仓库类型', r.warehouseType));
        var levelCell = el('div', 'supplier-detail-cell');
        levelCell.appendChild(el('div', 'supplier-detail-cell__label', '仓库级别'));
        var levelBody = el('div', 'supplier-detail-cell__body');
        levelBody.textContent = r.levelLabel;
        levelCell.appendChild(levelBody);
        grid.appendChild(levelCell);
        grid.appendChild(detailCell('仓库管理员', r.admin));
        grid.appendChild(detailCell('手机号码', r.phone));
        grid.appendChild(detailCell('可提现手机号', r.withdrawPhone));
        var loc = el('div', 'supplier-detail-cell supplier-detail-cell--span4');
        loc.appendChild(el('div', 'supplier-detail-cell__label', '仓库位置'));
        var locBody = el('div', 'supplier-detail-cell__body supplier-detail-cell__body--multiline');
        locBody.textContent = nz(r.location);
        loc.appendChild(locBody);
        grid.appendChild(loc);
        grid.appendChild(detailCell('仓库面积', r.area));
        grid.appendChild(detailCell('创建时间', r.createTime));
        grid.appendChild(detailCellTagged('状态', r.status, true));
        p.appendChild(grid);
        appendEntryMaterialsSection(p, 'warehouse', r.name);
        appendWarehouseReceiveSection(p, r);
        return p;
    }

    /** 仓库收货地址维护：复用供应商详情的地址卡片交互，按仓库编号独立存储。 */
    function appendWarehouseReceiveSection(panel, warehouse) {
        var receiveModel = {
            id: warehouse && warehouse.code,
            name: warehouse && warehouse.name,
            contactName: warehouse && warehouse.admin,
            phone: warehouse && warehouse.phone,
            /* 仓库表仅提供一列位置，先作为初始区域值带入，用户可在编辑时细化。 */
            region: warehouse && warehouse.location,
            detailAddress: warehouse && warehouse.location
        };
        if (window.MdmReceiveAddressStore) {
            window.MdmReceiveAddressStore.seedWarehouseFromArchive(
                {
                    id: warehouse && warehouse.code,
                    name: warehouse && warehouse.name,
                    admin: warehouse && warehouse.admin,
                    phone: warehouse && warehouse.phone,
                    location: warehouse && warehouse.location
                },
                { onlyIfEmpty: true }
            );
        }
        appendSupplierReceiveSection(panel, receiveModel, 'warehouse');
    }

    function panelWarehouseExtra(title, tableHeaders) {
        var d = el('div', 'supplier-detail-tab');
        d.appendChild(sectionTitle(title));
        d.appendChild(
            el('p', 'erp-page__note mdm-detail-note', '仓库主数据由 MDM 维护；此页签为业务侧数据占位（原型）。')
        );
        d.appendChild(dataTable(tableHeaders, []));
        d.appendChild(emptyNote('暂无数据'));
        return d;
    }

    function openWarehouse(tr) {
        var r = rowToWarehouse(tr);
        if (!r) {
            if (typeof showToast === 'function') showToast('无法读取仓库行数据', 'error');
            return;
        }
        var tags = [];
        if (r.status === '启用') tags.push({ kind: 'green', label: '启用' });
        else tags.push({ kind: 'gray', label: r.status });
        attachDrawer({
            title: '仓库详情',
            heroName: r.name,
            heroTags: tags,
            sourceRow: tr,
            metaLines: ['仓库编号：' + r.code + ' · 所属组织：' + r.subjectName],
            wideClass: 'store-drawer--supplier-wide',
            tabIds: ['base', 'stock', 'inout', 'ops'],
            tabLabels: ['基础信息', '库存概览', '出入库明细', '作业与统计'],
            bodies: {
                base: panelWarehouseBase(r),
                stock: panelWarehouseExtra('库存概览', ['SKU', '商品名称', '可用数量', '锁定数量', '库位']),
                inout: panelWarehouseExtra('出入库明细', ['单号', '类型', '时间', '操作人', '状态']),
                ops: panelWarehouseExtra('作业统计', ['日期', '入库单量', '出库单量', '盘点次数'])
            }
        });
    }

    function rowToTraderPage(tr) {
        var id = tr.getAttribute('data-trader-id') || '';
        var stored =
            window.MdmTraderArchiveStore && typeof window.MdmTraderArchiveStore.get === 'function'
                ? window.MdmTraderArchiveStore.get(id)
                : null;
        var c = tr.querySelectorAll('td');
        var fromCells = {
            id: id,
            name: cellPlain(c[0]),
            shortName: cellPlain(c[1]),
            region: cellPlain(c[2]),
            detailAddr: cellPlain(c[3]),
            boundProvider: cellPlain(c[4]),
            contact: cellPlain(c[5]),
            phone: cellPlain(c[6]),
            onboardChannel: cellPlain(c[7]) || '汇付',
            onboardStatus: cellPlain(c[8]),
            balancePay: cellPlain(c[9]) || '未发起',
            status: cellStatus(c[10]),
            createdBy: cellPlain(c[11]),
            createdAt: cellPlain(c[12]),
            updatedBy: cellPlain(c[13]),
            updatedAt: cellPlain(c[14])
        };
        if (!stored) {
            return Object.assign(fromCells, { subjectName: '', subjectType: '贸易商' });
        }
        return Object.assign({}, stored, fromCells, {
            id: stored.id || id,
            subjectName: stored.subjectName || '',
            subjectType: '贸易商',
            onboardChannel: stored.onboardChannel || fromCells.onboardChannel || '汇付',
            balancePay: stored.balancePay || fromCells.balancePay || '未发起'
        });
    }

    function rowToProviderPage(tr) {
        var id = tr.getAttribute('data-provider-id') || '';
        var stored =
            window.MdmProviderArchiveStore && typeof window.MdmProviderArchiveStore.get === 'function'
                ? window.MdmProviderArchiveStore.get(id)
                : null;
        var c = tr.querySelectorAll('td');
        var providerType = cellPlain(c[4]);
        var fromCells = {
            id: id,
            name: cellPlain(c[0]),
            shortName: cellPlain(c[1]),
            region: cellPlain(c[2]),
            detailAddr: cellPlain(c[3]),
            boundProvider: providerType,
            providerType: providerType,
            contact: cellPlain(c[5]),
            phone: cellPlain(c[6]),
            onboardChannel: cellPlain(c[7]) || '汇付',
            onboardStatus: cellPlain(c[8]),
            balancePay: cellPlain(c[9]) || '未发起',
            status: cellStatus(c[10]),
            createdBy: cellPlain(c[11]),
            createdAt: cellPlain(c[12]),
            updatedBy: cellPlain(c[13]),
            updatedAt: cellPlain(c[14])
        };
        if (!stored) {
            return Object.assign(fromCells, { subjectName: '', subjectType: '服务商' });
        }
        return Object.assign({}, stored, fromCells, {
            id: stored.id || id,
            subjectName: stored.subjectName || '',
            subjectType: '服务商',
            providerType: stored.providerType || fromCells.providerType,
            boundProvider: stored.providerType || fromCells.providerType,
            onboardChannel: stored.onboardChannel || fromCells.onboardChannel || '汇付',
            balancePay: stored.balancePay || fromCells.balancePay || '未发起'
        });
    }

    function rowToTrader(tr) {
        if (tr && tr.getAttribute('data-trader-id')) return rowToTraderPage(tr);
        if (tr && tr.getAttribute('data-provider-id')) return rowToProviderPage(tr);
        var c = tr.querySelectorAll('td');
        if (c.length < 16) return null;
        return {
            id: cellPlain(c[0]),
            subjectName: cellPlain(c[1]),
            subjectType: cellPlain(c[2]) || '贸易商',
            name: cellPlain(c[3]),
            shortName: cellPlain(c[4]),
            region: cellPlain(c[5]),
            detailAddr: cellPlain(c[6]),
            boundProvider: cellPlain(c[7]),
            contact: cellPlain(c[8]),
            phone: cellPlain(c[9]),
            onboardStatus: cellPlain(c[10]),
            status: cellStatus(c[11]),
            createdBy: cellPlain(c[12]),
            createdAt: cellPlain(c[13]),
            updatedBy: cellPlain(c[14]),
            updatedAt: cellPlain(c[15])
        };
    }

    function panelTraderBase(r) {
        var p = el('div', 'supplier-detail-tab');
        p.appendChild(sectionTitle('基础信息'));
        var grid = el('div', 'supplier-detail-grid');
        grid.appendChild(detailCell('贸易商名称', r.name));
        grid.appendChild(detailCell('贸易商简称', r.shortName));
        grid.appendChild(detailCell('贸易商地址', r.region));
        grid.appendChild(detailCell('贸易商详细地址', r.detailAddr));
        grid.appendChild(detailCell('绑定服务商', r.boundProvider || '冷丰'));
        grid.appendChild(detailCell('联系人姓名', r.contact));
        grid.appendChild(detailCell('手机号码', r.phone));
        grid.appendChild(detailCell('进件渠道', r.onboardChannel || '汇付'));
        grid.appendChild(detailCellTagged('进件状态', r.onboardStatus, true));
        grid.appendChild(detailCell('余额支付', r.balancePay || '未发起'));
        grid.appendChild(detailCellTagged('贸易商状态', r.status, true));
        grid.appendChild(detailCell('创建人', r.createdBy));
        grid.appendChild(detailCell('创建时间', r.createdAt));
        grid.appendChild(detailCell('更新人', r.updatedBy));
        grid.appendChild(detailCell('更新时间', r.updatedAt));
        p.appendChild(grid);
        appendEntryMaterialsSection(p, 'trader', r.name);
        return p;
    }

    function panelTraderOnboarding(r) {
        var archiveKind = r.archiveKind === 'provider' ? 'provider' : 'trader';
        var onboardTitle = archiveKind === 'provider' ? '服务商进件' : '贸易商进件';
        var recordKey = onboardRecordKey(archiveKind, r.id);
        var viewModel = {
            id: r.id,
            name: r.name,
            shortName: r.shortName,
            phone: r.phone,
            detailAddress: r.detailAddr,
            onboard: r.onboardStatus,
            subjectName: r.subjectName
        };
        function freshDefaults() {
            return resourceOnboardingDefaults(
                r.shortName || r.name,
                r.detailAddr,
                r.phone,
                r.id,
                archiveKind
            );
        }
        var onboardingDefaults = freshDefaults();
        var p = el('div', 'supplier-detail-tab');
        p.appendChild(sectionTitle('进件信息'));
        var onboardingWrap = el('div', 'supplier-onboard-detail-wrap');
        function renderOnboardingInfo() {
            var bind = getHuifuMerchantBind(archiveKind, r.id);
            var merchantNo = bind && bind.merchantNo ? bind.merchantNo : r.id ? 'HF-' + r.id : '—';
            onboardingWrap.innerHTML = '';
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            onboardingSummary.recordKey = recordKey;
            var view = buildOnboardViewFields({
                recordKey: recordKey,
                defaults: onboardingDefaults,
                huifuMerchantNo: merchantNo,
                bindKind: archiveKind,
                bindEntityId: r.id,
                shortName: r.shortName || r.name,
                merchantName: r.name,
                contactMobile: r.phone,
                onboardStatus: r.onboardStatus,
                title: onboardTitle,
                subjectType: r.subjectType || (archiveKind === 'provider' ? '服务商' : '贸易商')
            });
            var displayFields = ensureSupplierOnboardingFieldsForDisplay(view.fields, viewModel);
            appendGroupedSupplierOnboardingDetail(onboardingWrap, displayFields, {
                shortName: view.shortName || r.shortName || r.name,
                merchantName: r.name,
                placeName: r.shortName || r.name,
                merchantNo: view.merchantNo || merchantNo,
                payStatus: view.payStatus || '—',
                onboardStatus: archiveOnboardEnum(onboardingSummary, r.onboardStatus)
            });
        }
        renderOnboardingInfo();
        p.appendChild(onboardingWrap);

        p.appendChild(sectionTitle(onboardTitle));
        var onboard = el('div', 'store-onboard-section store-onboard-section--white');
        var bar = el('div', 'erp-actions-row supplier-detail-onboard-actions');
        var bindActions = null;
        function refreshList() {
            renderOnboardingInfo();
            renderOnboardingTable();
            if (bindActions && typeof bindActions.refresh === 'function') bindActions.refresh();
        }
        function openTraderOnboard(forceView) {
            openOnboardResource(onboardTitle, r.shortName || r.name, freshDefaults(), recordKey, {
                onboardingKind: archiveKind,
                traderId: r.id,
                forceView: !!forceView,
                onChange: refreshList
            });
        }
        var go = mkBtn('去进件', true);
        go.addEventListener('click', function () {
            openTraderOnboard(false);
        });
        bar.appendChild(go);
        bindActions = mountHuifuBindActions(bar, {
            kind: archiveKind,
            entityId: r.id,
            entityName: r.shortName || r.name,
            onChange: refreshList
        });
        onboard.appendChild(bar);
        var tableWrap = el('div');
        function renderOnboardingTable() {
            var bind = getHuifuMerchantBind(archiveKind, r.id);
            var onboardingSummary = getOnboardingSummary(recordKey, onboardingDefaults);
            tableWrap.innerHTML = '';
            tableWrap.appendChild(
                dataTable(
                    ONBOARD_LIST_HEADERS,
                    buildEntityOnboardListRows(
                        {
                            kind: archiveKind,
                            entityId: r.id,
                            merchantName: r.name,
                            subjectType: r.subjectType || '贸易商',
                            groupName: r.subjectName,
                            onboardStatus: onboardingSummary.auditStatus || onboardingSummary.status,
                            fallbackMerchantNo: bind && bind.merchantNo ? bind.merchantNo : r.id ? 'HF-' + r.id : '—',
                            contactMobile: r.phone,
                            submitTime: formatTs(onboardingSummary.submittedAt),
                            recordKey: recordKey,
                            defaults: onboardingDefaults,
                            title: onboardTitle,
                            shortName: r.shortName || r.name,
                            openModal: function (forceView) {
                                openTraderOnboard(forceView);
                            }
                        },
                        refreshList
                    )
                )
            );
        }
        renderOnboardingTable();
        onboard.appendChild(tableWrap);
        onboard.appendChild(
            el(
                'p',
                'erp-page__note mdm-detail-note',
                '无论是否已有汇付商户号，均可再次「去进件」或「绑定商户号」。进件审核流程：门店 → BD → 财务 → 汇付（审核操作在审核中心，MDM仅发起与保存）。'
            )
        );
        p.appendChild(onboard);
        return p;
    }

    function partyAccountMoney(value) {
        var num = Number(value || 0);
        if (!isFinite(num)) num = 0;
        var sign = num < 0 ? '-' : '';
        var text = Math.abs(num).toFixed(2);
        var parts = text.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        return sign + '¥' + parts.join('.');
    }

    /* 版式对齐门店档案账户信息。贸易商、服务商只有余额账户，不展示保证金和货款。 */
    function panelPartyAccount(role, record) {
        var root = el('div', 'supplier-detail-tab');
        var wallet = window.RbtPartyWallet;
        var snap =
            wallet && typeof wallet.snapshot === 'function'
                ? wallet.snapshot(role === 'provider' ? 'provider' : 'trader', record && record.name)
                : null;
        var balance = snap ? snap.balance : 0;
        var withdrawable = snap ? snap.withdrawable : 0;
        var frozen = snap ? snap.frozen : 0;
        var inflight = snap ? snap.inflight : 0;
        var provider = role === 'provider';
        root.appendChild(sectionTitle('账户总计'));
        root.appendChild(
            summaryBar([
                ['总金额', partyAccountMoney(balance)],
                ['可提现金额', partyAccountMoney(withdrawable)]
            ])
        );
        root.appendChild(sectionTitle('余额账户'));
        var balanceItems = [
            ['余额', partyAccountMoney(balance)],
            ['可提款', partyAccountMoney(withdrawable)]
        ];
        if (!provider) balanceItems.push(['冻结', partyAccountMoney(frozen)]);
        balanceItems.push(['在途', partyAccountMoney(inflight)]);
        root.appendChild(summaryBar(balanceItems));
        root.appendChild(
            el(
                'p',
                'erp-page__note mdm-detail-note',
                provider
                    ? '服务商只有余额账户。在途是已绑定、尚未随划转入账的服务费，入账后才进余额。没有保证金，也不能在线充值。'
                    : '贸易商只有余额账户。余额已含冻结。冻结是确认签约后、合同签完前按商品金额占用、待划给冷丰供应链的金额，可提款要扣掉这笔。在途是门店日结已产生、尚未到账的分成，到账后才进余额。没有保证金和货款账户。'
            )
        );
        return root;
    }

    /* 贸易商、服务商只有余额账户。流水与钱包台账一致：结款入账、充值、提现、货款划转。 */
    function panelPartyLedger(role, record) {
        var root = el('div', 'supplier-detail-tab');
        var provider = role === 'provider';
        var roleKey = provider ? 'provider' : 'trader';
        var partyName = record && record.name;
        var typeByDir = provider
            ? { 收入: ['服务费入账'], 支出: ['提现'] }
            : { 收入: ['结款入账', '充值'], 支出: ['提现', '货款划转'] };
        var typeAll = typeByDir['收入'].concat(typeByDir['支出']);
        var enriched = [];

        function mapPartyLine(row) {
            var kind = row && row.kind;
            var rawTitle = String((row && row.title) || '');
            var extra = '';
            var cut = rawTitle.indexOf(' · ');
            var head = rawTitle;
            if (cut >= 0) {
                head = rawTitle.slice(0, cut);
                extra = rawTitle.slice(cut + 3);
            }
            var bizType = head || '—';
            var payWay = '—';
            var bizNo = '—';
            var operator = '系统';
            var id = String((row && row.id) || '');
            if (kind === 'receipt') {
                bizType = provider ? '服务费入账' : '结款入账';
                payWay = extra || '门店';
                if (id.indexOf('receipt:fee:') === 0) bizNo = id.slice('receipt:fee:'.length) || '—';
            } else if (kind === 'recharge') {
                bizType = '充值';
                payWay = head.replace(/充值$/, '') || '充值';
                operator = provider ? '服务商' : '贸易商';
            } else if (kind === 'withdraw') {
                bizType = '提现';
                payWay = '收款账户';
                operator = provider ? '服务商' : '贸易商';
            } else if (kind === 'transfer') {
                bizType = '货款划转';
                payWay = '冷丰供应链';
                bizNo = extra || id || '—';
            }
            return {
                accountType: '余额账户',
                payWay: payWay,
                time: (row && row.time) || '—',
                bizType: bizType,
                direction: row && row.dir === 'out' ? '支出' : '收入',
                amount: Number(row && row.amount) || 0,
                status: '成功',
                bizNo: bizNo,
                channelNo: '—',
                operator: operator,
                remark: rawTitle || '—',
                media: []
            };
        }

        function reloadLedgerData() {
            var wallet = window.RbtPartyWallet;
            var snap =
                wallet && typeof wallet.snapshot === 'function'
                    ? wallet.snapshot(roleKey, partyName)
                    : null;
            var lines = snap && snap.ledger ? snap.ledger.slice() : [];
            var opening = snap ? Number(snap.balance) || 0 : 0;
            lines.forEach(function (row) {
                var amt = Number(row && row.amount) || 0;
                opening += row && row.dir === 'out' ? amt : -amt;
            });
            opening = Math.round(opening * 100) / 100;
            lines.sort(function (a, b) {
                return String(a.time || '').localeCompare(String(b.time || ''));
            });
            var bal = opening;
            enriched = lines.map(function (row) {
                var mapped = mapPartyLine(row);
                var before = bal;
                var decrease = mapped.direction === '支出';
                bal = Math.round((decrease ? before - mapped.amount : before + mapped.amount) * 100) / 100;
                mapped.beforeText = partyAccountMoney(before);
                mapped.afterText = partyAccountMoney(bal);
                mapped.amountText = formatStoreLedgerAmount(
                    decrease ? '减少' : '增加',
                    mapped.amount,
                    partyAccountMoney
                );
                return mapped;
            });
            enriched.sort(function (a, b) {
                return String(b.time || '').localeCompare(String(a.time || ''));
            });
        }
        reloadLedgerData();

        function ledgerFilterField(labelText, control) {
            var grp = el('div', 'store-ledger-filter__field');
            grp.appendChild(el('label', 'store-ledger-filter__label', labelText));
            grp.appendChild(control);
            return grp;
        }
        function ledgerSelect(options, minWidth) {
            var sel = document.createElement('select');
            sel.className = 'store-ledger-filter__control';
            if (minWidth) sel.style.minWidth = minWidth;
            (options || []).forEach(function (opt) {
                var o = document.createElement('option');
                o.value = opt[0];
                o.textContent = opt[1];
                sel.appendChild(o);
            });
            return sel;
        }
        function ledgerIconBtn(label, primary, svgPath) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'store-ledger-filter__btn' + (primary ? ' store-ledger-filter__btn--primary' : '');
            btn.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
                svgPath +
                '</svg><span>' +
                label +
                '</span>';
            return btn;
        }

        var filterPanel = el('div', 'store-ledger-filter');
        var filterRow = el('div', 'store-ledger-filter__row');
        var acctSelect = ledgerSelect(
            [
                ['', '全部'],
                ['余额账户', '余额账户']
            ],
            '160px'
        );
        filterRow.appendChild(ledgerFilterField('账户类型', acctSelect));

        var dateRange = el('div', 'store-ledger-daterange');
        dateRange.innerHTML =
            '<svg class="store-ledger-daterange__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">' +
            '<rect x="3" y="5" width="18" height="16" rx="2"/>' +
            '<path d="M3 10h18M8 3v4M16 3v4"/>' +
            '</svg>';
        var dateStart = document.createElement('input');
        dateStart.type = 'date';
        dateStart.className = 'store-ledger-daterange__input';
        dateStart.setAttribute('aria-label', '开始日期');
        var dateEnd = document.createElement('input');
        dateEnd.type = 'date';
        dateEnd.className = 'store-ledger-daterange__input';
        dateEnd.setAttribute('aria-label', '结束日期');
        dateRange.appendChild(dateStart);
        dateRange.appendChild(el('span', 'store-ledger-daterange__sep', '—'));
        dateRange.appendChild(dateEnd);
        filterRow.appendChild(ledgerFilterField('选择日期', dateRange));

        var dirSelect = ledgerSelect(
            [
                ['', '全部'],
                ['收入', '收入'],
                ['支出', '支出']
            ],
            '100px'
        );
        filterRow.appendChild(ledgerFilterField('资金方向', dirSelect));

        var payWaySelect = ledgerSelect([['', '全部']], '140px');
        filterRow.appendChild(ledgerFilterField('资金来源/去向', payWaySelect));
        function fillPayWayOptions() {
            var prev = String(payWaySelect.value || '');
            var seen = { '': true };
            payWaySelect.innerHTML = '';
            var allOpt = document.createElement('option');
            allOpt.value = '';
            allOpt.textContent = '全部';
            payWaySelect.appendChild(allOpt);
            ['收款账户', '冷丰供应链'].forEach(function (name) {
                if (seen[name]) return;
                seen[name] = true;
                var fixed = document.createElement('option');
                fixed.value = name;
                fixed.textContent = name;
                payWaySelect.appendChild(fixed);
            });
            enriched.forEach(function (row) {
                var name = String(row.payWay || '').trim();
                if (!name || name === '—' || seen[name]) return;
                seen[name] = true;
                var opt = document.createElement('option');
                opt.value = name;
                opt.textContent = name;
                payWaySelect.appendChild(opt);
            });
            payWaySelect.value = seen[prev] ? prev : '';
        }
        fillPayWayOptions();

        var typeSelect = ledgerSelect([], '160px');
        filterRow.appendChild(ledgerFilterField('账变类型', typeSelect));
        function fillBizTypeOptions(dir, keepValue) {
            var prev = keepValue ? String(typeSelect.value || '') : '';
            var list = dir && typeByDir[dir] ? typeByDir[dir] : typeAll;
            typeSelect.innerHTML = '';
            var allOpt = document.createElement('option');
            allOpt.value = '';
            allOpt.textContent = '全部';
            typeSelect.appendChild(allOpt);
            list.forEach(function (name) {
                var opt = document.createElement('option');
                opt.value = name;
                opt.textContent = name;
                typeSelect.appendChild(opt);
            });
            typeSelect.value = prev && list.indexOf(prev) >= 0 ? prev : '';
        }
        fillBizTypeOptions('', false);
        dirSelect.addEventListener('change', function () {
            fillBizTypeOptions(dirSelect.value, false);
        });

        var statusSelect = ledgerSelect(
            [
                ['', '全部'],
                ['成功', '成功'],
                ['处理中', '处理中'],
                ['失败', '失败']
            ],
            '100px'
        );
        filterRow.appendChild(ledgerFilterField('状态', statusSelect));

        var bizInput = document.createElement('input');
        bizInput.type = 'text';
        bizInput.className = 'store-ledger-filter__control';
        bizInput.placeholder = '请输入';
        bizInput.style.minWidth = '140px';
        filterRow.appendChild(ledgerFilterField('业务单号', bizInput));

        var actions = el('div', 'store-ledger-filter__actions');
        var searchBtn = ledgerIconBtn(
            '查询',
            true,
            '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5" stroke-linecap="round"/>'
        );
        var resetBtn = ledgerIconBtn(
            '重置',
            false,
            '<path d="M4 4v6h6" stroke-linecap="round" stroke-linejoin="round"/>' +
                '<path d="M20 20v-6h-6" stroke-linecap="round" stroke-linejoin="round"/>' +
                '<path d="M5 19A9 9 0 0019 6.3" stroke-linecap="round"/>' +
                '<path d="M19 5A9 9 0 005 17.7" stroke-linecap="round"/>'
        );
        actions.appendChild(searchBtn);
        actions.appendChild(resetBtn);
        filterPanel.appendChild(filterRow);
        filterPanel.appendChild(actions);
        root.appendChild(filterPanel);

        var tableHost = el('div', 'store-wallet-ledger-host');
        root.appendChild(tableHost);
        var emptyHost = el('div');
        root.appendChild(emptyHost);
        var pageHost = el('div', 'store-ledger-page-host');
        root.appendChild(pageHost);
        var pageState = { page: 1, pageSize: 20 };
        var headers = [
            '账户类型',
            '资金方向',
            '资金来源/去向',
            '账变类型',
            '变前金额',
            '变动金额',
            '变后余额',
            '发生时间',
            '状态',
            '业务单号',
            '交易流水',
            '操作人',
            '说明'
        ];

        function rowDate(timeStr) {
            var matched = String(timeStr || '').match(/^(\d{4}-\d{2}-\d{2})/);
            return matched ? matched[1] : '';
        }
        function filteredLedgerRows() {
            var start = (dateStart.value || '').trim();
            var end = (dateEnd.value || '').trim();
            var acctKw = (acctSelect.value || '').trim();
            var payWayKw = (payWaySelect.value || '').trim();
            var typeKw = (typeSelect.value || '').trim();
            var dirKw = (dirSelect.value || '').trim();
            var statusKw = (statusSelect.value || '').trim();
            var bizKw = (bizInput.value || '').trim();
            return enriched.filter(function (row) {
                var day = rowDate(row.time);
                if (acctKw && row.accountType !== acctKw) return false;
                if (payWayKw && row.payWay !== payWayKw) return false;
                if (start && day && day < start) return false;
                if (end && day && day > end) return false;
                if (dirKw && row.direction !== dirKw) return false;
                if (typeKw && row.bizType !== typeKw) return false;
                if (statusKw && row.status !== statusKw) return false;
                if (bizKw && String(row.bizNo || '').indexOf(bizKw) < 0) return false;
                return true;
            });
        }
        function renderLedgerTable() {
            empty(tableHost);
            empty(emptyHost);
            empty(pageHost);
            var filtered = filteredLedgerRows();
            var total = filtered.length;
            var maxPage = Math.max(1, Math.ceil(total / pageState.pageSize) || 1);
            if (pageState.page > maxPage) pageState.page = maxPage;
            var startIdx = (pageState.page - 1) * pageState.pageSize;
            var pageRows = filtered.slice(startIdx, startIdx + pageState.pageSize);
            tableHost.appendChild(
                dataTable(
                    headers,
                    pageRows.map(function (row) {
                        return [
                            row.accountType,
                            row.direction,
                            row.payWay,
                            row.bizType,
                            row.beforeText,
                            row.amountText,
                            row.afterText,
                            row.time,
                            row.status,
                            row.bizNo,
                            row.channelNo,
                            row.operator,
                            renderLedgerRemarkCell(row)
                        ];
                    })
                )
            );
            if (!total) {
                var box = el('div', 'store-empty store-empty--illus');
                box.innerHTML = '<div class="store-empty__icon" aria-hidden="true"></div><div class="store-empty__text">暂无数据</div>';
                emptyHost.appendChild(box);
            }
            pageHost.appendChild(
                buildPaginationBar({
                    total: total,
                    page: pageState.page,
                    pageSize: pageState.pageSize,
                    onPage: function (p) {
                        pageState.page = p;
                        renderLedgerTable();
                    },
                    onPageSize: function (size) {
                        pageState.pageSize = size;
                        pageState.page = 1;
                        renderLedgerTable();
                    }
                })
            );
        }
        searchBtn.addEventListener('click', function () {
            pageState.page = 1;
            renderLedgerTable();
        });
        resetBtn.addEventListener('click', function () {
            acctSelect.value = '';
            dateStart.value = '';
            dateEnd.value = '';
            dirSelect.value = '';
            payWaySelect.value = '';
            fillBizTypeOptions('', false);
            statusSelect.value = '';
            bizInput.value = '';
            pageState.page = 1;
            renderLedgerTable();
        });
        renderLedgerTable();
        root.refreshStoreLedger = function () {
            reloadLedgerData();
            fillPayWayOptions();
            renderLedgerTable();
        };
        return root;
    }

    function openTrader(tr) {
        var r = rowToTrader(tr);
        if (!r) {
            if (typeof showToast === 'function') showToast('无法读取贸易商行数据', 'error');
            return;
        }
        if (window.MdmTraderArchiveStore && typeof window.MdmTraderArchiveStore.get === 'function') {
            var stored = window.MdmTraderArchiveStore.get(r.id);
            if (stored) {
                r.boundProvider = stored.boundProvider || r.boundProvider || '冷丰';
                r.subjectType = '贸易商';
                r.license = stored.license || {};
                r.permit = stored.permit || {};
            }
        }
        r.archiveKind = 'trader';
        var tags = [];
        if (r.status === '正常') tags.push({ kind: 'green', label: '正常' });
        else tags.push({ kind: 'gray', label: r.status });
        if (r.onboardStatus) tags.push({ kind: 'gray', label: r.onboardStatus });
        attachDrawer({
            title: '贸易商详情',
            heroName: r.shortName && r.shortName !== '—' ? r.shortName : r.name,
            heroTags: tags,
            sourceRow: tr,
            metaLines: [
                '绑定服务商：' +
                    (r.boundProvider || '冷丰') +
                    ' · 进件渠道：' +
                    (r.onboardChannel || '汇付')
            ],
            wideClass: 'store-drawer--supplier-wide',
            tabIds: ['base', 'onboard', 'contract', 'account', 'ledger'],
            tabLabels: ['基础信息', '进件信息', '合同信息', '账户信息', '账变记录'],
            bodies: {
                base: panelTraderBase(r),
                onboard: panelTraderOnboarding(r),
                contract: panelArchiveContracts('trader', r.name),
                account: panelPartyAccount('trader', r),
                ledger: panelPartyLedger('trader', r)
            }
        });
    }

    function panelProviderBase(r) {
        var p = el('div', 'supplier-detail-tab');
        p.appendChild(sectionTitle('基础信息'));
        var grid = el('div', 'supplier-detail-grid');
        grid.appendChild(detailCell('服务商名称', r.name));
        grid.appendChild(detailCell('服务商简称', r.shortName));
        grid.appendChild(detailCell('服务商地址', r.region));
        grid.appendChild(detailCell('服务商详细地址', r.detailAddr));
        grid.appendChild(detailCell('服务商类型', r.providerType));
        grid.appendChild(detailCell('联系人姓名', r.contact));
        grid.appendChild(detailCell('手机号码', r.phone));
        grid.appendChild(detailCell('进件渠道', r.onboardChannel || '汇付'));
        grid.appendChild(detailCellTagged('进件状态', r.onboardStatus, true));
        grid.appendChild(detailCell('余额支付', r.balancePay || '未发起'));
        grid.appendChild(detailCellTagged('服务商状态', r.status, true));
        grid.appendChild(detailCell('创建人', r.createdBy));
        grid.appendChild(detailCell('创建时间', r.createdAt));
        grid.appendChild(detailCell('更新人', r.updatedBy));
        grid.appendChild(detailCell('更新时间', r.updatedAt));
        p.appendChild(grid);
        return p;
    }

    function openProvider(tr) {
        var r = rowToTrader(tr);
        if (!r) {
            if (typeof showToast === 'function') showToast('无法读取服务商行数据', 'error');
            return;
        }
        r.providerType = r.boundProvider;
        r.subjectType = '服务商';
        r.archiveKind = 'provider';
        if (window.MdmProviderArchiveStore && typeof window.MdmProviderArchiveStore.get === 'function') {
            var stored = window.MdmProviderArchiveStore.get(r.id);
            if (stored) {
                r.providerType = stored.providerType || r.providerType || '—';
                r.subjectType = '服务商';
                r.name = stored.name || r.name;
                r.shortName = stored.shortName || r.shortName;
                r.onboardChannel = stored.onboardChannel || r.onboardChannel || '汇付';
                r.balancePay = stored.balancePay || r.balancePay || '未发起';
                r.license = stored.license || {};
                r.permit = stored.permit || {};
            }
        }
        var tags = [];
        if (r.status === '正常') tags.push({ kind: 'orange', label: '正常' });
        else tags.push({ kind: 'gray', label: r.status });
        if (r.onboardStatus) tags.push({ kind: 'gray', label: r.onboardStatus });
        attachDrawer({
            title: '服务商详情',
            heroName: r.shortName && r.shortName !== '—' ? r.shortName : r.name,
            heroTags: tags,
            metaLines: [
                '服务商类型：' +
                    (r.providerType || '—') +
                    ' · 进件渠道：' +
                    (r.onboardChannel || '汇付')
            ],
            wideClass: 'store-drawer--supplier-wide',
            tabIds: ['base', 'onboard', 'contract', 'account', 'ledger'],
            tabLabels: ['基础信息', '进件信息', '合同信息', '账户信息', '账变记录'],
            bodies: {
                base: panelProviderBase(r),
                onboard: panelTraderOnboarding(r),
                contract: panelArchiveContracts('provider', r.name),
                account: panelPartyAccount('provider', r),
                ledger: panelPartyLedger('provider', r)
            }
        });
    }

    window.MdmArchiveDetailDrawer = {
        openStore: openStore,
        openSupplier: openSupplier,
        openLiveRoom: openLiveRoom,
        openCarrier: openCarrier,
        openWarehouse: openWarehouse,
        openTrader: openTrader,
        openProvider: openProvider,
        openOnboardingDetail: openOnboardingDetailModal,
        getStoreReceiveInfo: getStoreReceiveInfo,
        getSupplierReceiveInfo: getSupplierReceiveInfo,
        getWarehouseReceiveInfo: getWarehouseReceiveInfo
    };
})();
