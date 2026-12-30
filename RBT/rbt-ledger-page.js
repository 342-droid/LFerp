/* RBT 结款台账列表。一条结款同时展示付款方和收款方。线上支付不用凭证，转账才上传。 */
(function () {
    var Vue = OctopusPrototype.Vue;
    var ref = Vue.ref;
    var dataApi = window.RbtLedger;
    var tableRef = null;

    function blank(value) {
        return value == null || String(value).trim() === '';
    }

    function includesText(value, query) {
        if (blank(query)) return true;
        return String(value == null ? '' : value).toLowerCase().indexOf(String(query).trim().toLowerCase()) >= 0;
    }

    function moneyText(value) {
        return blank(value) && value !== 0 ? '—' : ('¥' + value);
    }

    function paginate(rows, params) {
        var page = Math.max(1, Number(params && params.page) || 1);
        var size = Math.max(1, Number(params && params.pageSize) || 20);
        var start = (page - 1) * size;
        return { list: rows.slice(start, start + size), total: rows.length };
    }

    function statusType(status) {
        if (status === '已结款') return 'success';
        if (status === '结款失败') return 'danger';
        if (status === '待结款' || status === '结款中' || status === '待付款' || status === '在途') return 'warning';
        return '';
    }

    function esc(value) {
        return String(value == null || value === '' ? '—' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function escAttr(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function field(label, value) {
        return '<div class="supplier-detail-cell"><div class="supplier-detail-cell__label">' + esc(label) +
            '</div><div class="supplier-detail-cell__body">' + esc(value) + '</div></div>';
    }

    function fieldLink(label, value, attr) {
        if (blank(value)) return field(label, '—');
        return '<div class="supplier-detail-cell"><div class="supplier-detail-cell__label">' + esc(label) +
            '</div><div class="supplier-detail-cell__body"><button type="button" class="rbt-ledger-no-link" ' + attr +
            '="' + escAttr(value) + '">' + esc(value) + '</button></div></div>';
    }

    function voucherIsImage(voucher) {
        var type = String((voucher && voucher.type) || '');
        var name = String((voucher && voucher.name) || '');
        return type.indexOf('image/') === 0 || /^data:image\//.test(String((voucher && voucher.data) || '')) || /\.(png|jpe?g|gif|webp)$/i.test(name);
    }

    function schemaTable() {
        var tableVm = tableRef && tableRef.value;
        if (tableVm && (typeof tableVm.fetchData === 'function' || typeof tableVm.reload === 'function')) return tableVm;
        var host = document.querySelector('#rbtLedgerApp');
        var app = host && host.__vue_app__;
        var found = null;
        function walk(vnode, depth) {
            if (!vnode || found || depth > 8) return;
            var comp = vnode.component;
            if (comp) {
                var proxy = comp.proxy;
                if (proxy && (typeof proxy.fetchData === 'function' || typeof proxy.reload === 'function')) {
                    found = proxy;
                    return;
                }
                walk(comp.subTree, depth + 1);
            }
            var children = vnode.children;
            if (Array.isArray(children)) children.forEach(function (child) { walk(child, depth + 1); });
        }
        if (app && app._instance) walk(app._instance.subTree, 0);
        return found;
    }

    function refreshTable() {
        var tableVm = schemaTable();
        if (!tableVm) return;
        if (typeof tableVm.fetchData === 'function') tableVm.fetchData();
        else if (typeof tableVm.reload === 'function') tableVm.reload();
    }

    function voucherCard(title, voucher, options) {
        var opts = options || {};
        var uploaded = !!(voucher && voucher.name);
        var isImage = uploaded && voucherIsImage(voucher) && voucher.data;
        var preview = isImage
            ? '<button type="button" class="rbt-supplement__preview-btn" data-rbt-ledger-preview="image" data-src="' + escAttr(voucher.data) + '" data-title="' + escAttr(title) + '" aria-label="查看' + esc(title) + '大图">' +
                '<img class="rbt-supplement__preview" src="' + escAttr(voucher.data) + '" alt="' + esc(title) + '"></button>'
            : '';
        var fileHtml = uploaded && voucher.data
            ? '<button type="button" class="rbt-supplement__file-link" data-rbt-ledger-preview="' + (isImage ? 'image' : 'file') + '" data-src="' + escAttr(voucher.data) + '" data-title="' + escAttr(title) + '">' + esc(voucher.name) + '</button>'
            : esc(voucher && voucher.name);
        var meta = uploaded
            ? '<p class="rbt-supplement__file">' + fileHtml + '</p>' +
                '<p class="rbt-supplement__meta">' + esc(voucher.uploadedBy || '—') + ' · ' + esc(voucher.uploadedAt || '—') + '</p>'
            : '<p class="rbt-supplement__meta">' + (opts.readonly ? '还没有凭证。' : '还没有凭证，可上传图片或 PDF。') + '</p>';
        var extra = '';
        if (opts.supplierName || opts.amount) {
            extra = '<p class="rbt-supplement__gap">供应商 ' + esc(opts.supplierName || '—') +
                ' · 付款金额 ' + moneyText(opts.amount) + '</p>';
        }
        var upload = '';
        if (!opts.readonly && opts.inputAttr) {
            upload = '<label class="rbt-supplement__upload">' + (uploaded ? '重新上传' : '上传凭证') +
                '<input type="file" accept="image/*,.pdf" ' + opts.inputAttr + ' hidden></label>';
        }
        return '<div class="rbt-supplement">' +
            preview +
            '<div class="rbt-supplement__main">' +
            '<div class="rbt-supplement__head"><span>' + esc(title) + '</span>' +
            '<em class="rbt-supplement__tag' + (uploaded ? ' is-done' : '') + '">' + (uploaded ? '已上传' : '待上传') + '</em></div>' +
            extra + meta +
            '</div>' + upload + '</div>';
    }

    function demandSelectHtml(selected, attr) {
        var options = dataApi && dataApi.demandOptions ? dataApi.demandOptions() : [];
        var html = '<select ' + attr + '><option value="">不关联需求单</option>';
        options.forEach(function (item) {
            html += '<option value="' + escAttr(item.code) + '"' + (item.code === selected ? ' selected' : '') + '>' + esc(item.label) + '</option>';
        });
        return html + '</select>';
    }

    function purchaseFormHtml(row, pay) {
        var current = pay || {};
        return '<div class="rbt-ledger-payform" data-rbt-ledger-payform="' + esc(current.id || '') + '">' +
            '<label>供应商名称<input type="text" data-rbt-ledger-supplier value="' + escAttr(current.supplierName || '') + '" placeholder="填写供应商名称"></label>' +
            '<label>付款金额<input type="text" inputmode="decimal" data-rbt-ledger-amount value="' + escAttr(current.amount || '') + '" placeholder="0.00"></label>' +
            '<label class="rbt-supplement__upload">' + (current.id ? '重新上传' : '上传凭证') +
            '<input type="file" accept="image/*,.pdf" data-rbt-ledger-purchase-file hidden></label>' +
            '</div>';
    }

    function purchaseTarget(row) {
        if (row && (row.purchaseKind === 'offline' || row.purchaseId)) {
            return { kind: 'offline', id: row.purchaseId };
        }
        return { kind: 'demand', demandCode: row && row.demandCode };
    }

    function voucherHtml(row) {
        if (!row || !row.needVoucher) return '';
        if (row.kind === 'purchase') {
            var files = (row.vouchers || []).filter(function (item) { return item && item.name && !item.supplierName; });
            if (files.length) {
                return '<div class="supplier-detail-section-title">付款凭证</div>' +
                    files.map(function (file) { return voucherCard(row.voucherTitle || '付款凭证', file, { readonly: true }); }).join('');
            }
            var pay = (row.vouchers || [])[0] || {};
            return '<div class="supplier-detail-section-title">付款凭证</div>' +
                voucherCard(row.voucherTitle, pay.voucher || row.voucher, {
                    supplierName: pay.supplierName,
                    amount: pay.amount,
                    readonly: true
                });
        }
        if (row.kind === 'supplement') {
            return '<div class="supplier-detail-section-title">补缴凭证</div>' +
                voucherCard(row.voucherTitle || '补缴凭证', row.voucher, { readonly: true }) +
                '<p class="rbt-ledger-note">补缴凭证在需求单上传成功后，台账才记录这笔门店付给贸易商的货款补缴。</p>';
        }
        var files = (row.vouchers || []).filter(function (item) { return item && item.name; });
        if (!files.length && row.voucher) files = [row.voucher];
        return '<div class="supplier-detail-section-title">付款凭证</div>' +
            (files.length ? files.map(function (file) {
                return voucherCard(row.voucherTitle, file, {
                    readonly: true
                });
            }).join('') : voucherCard(row.voucherTitle, row.voucher, {
                readonly: !row.canUpload,
                inputAttr: row.canUpload ? 'data-rbt-ledger-fee-file' : ''
            }));
    }

    function closePreview() {
        document.querySelectorAll('[data-rbt-ledger-lightbox]').forEach(function (node) { node.remove(); });
    }

    function openPreview(src, title, kind) {
        closePreview();
        if (!src) return;
        if (kind === 'file') {
            window.open(src, '_blank');
            return;
        }
        var mask = document.createElement('div');
        mask.className = 'erp-modal-backdrop erp-modal-backdrop--over-drawer mdm-photo-lightbox';
        mask.setAttribute('data-rbt-ledger-lightbox', '1');
        mask.innerHTML = '<div class="mdm-photo-lightbox__box" role="dialog" aria-modal="true" aria-label="' + esc(title || '查看大图') + '">' +
            '<div class="mdm-photo-lightbox__head">' +
            '<div class="mdm-photo-lightbox__title">' + esc(title || '查看大图') + '</div>' +
            '<button type="button" class="erp-modal__header-btn" data-rbt-ledger-lightbox-close aria-label="关闭">&times;</button></div>' +
            '<img class="mdm-photo-lightbox__img" src="' + escAttr(src) + '" alt="' + esc(title || '付款凭证') + '"></div>';
        document.body.appendChild(mask);
        mask.addEventListener('click', function (event) {
            if (event.target === mask || event.target.closest('[data-rbt-ledger-lightbox-close]')) closePreview();
        });
    }

    function closeCreate() {
        document.querySelectorAll('[data-rbt-ledger-create]').forEach(function (node) { node.remove(); });
    }

    function closeDetail() {
        document.querySelectorAll('[data-rbt-ledger-drawer]').forEach(function (node) { node.remove(); });
        document.removeEventListener('keydown', onDetailKey);
        closePreview();
        closeCreate();
    }

    function onDetailKey(event) {
        if (event.key !== 'Escape') return;
        if (document.querySelector('[data-rbt-ledger-lightbox]')) {
            closePreview();
            return;
        }
        closeDetail();
    }

    function readFile(file, done) {
        var reader = new FileReader();
        reader.onload = function () {
            done({ name: file.name, type: file.type, data: reader.result });
        };
        reader.readAsDataURL(file);
    }

    function savePurchaseFromForm(row, form, file, payId) {
        var api = window.RbtDemandData;
        var supplier = form.querySelector('[data-rbt-ledger-supplier]');
        var amount = form.querySelector('[data-rbt-ledger-amount]');
        var result = api && api.savePurchasePay ? api.savePurchasePay(
            row.source === '线下采购' ? { kind: 'offline', id: row.purchaseId } : { kind: 'demand', demandCode: row.demandCode },
            {
                payId: payId || '',
                supplierName: supplier ? supplier.value : '',
                amount: amount ? amount.value : '',
                file: file
            },
            '王丽'
        ) : null;
        if (!result || !result.ok) {
            window.alert((result && result.reason) || '上传失败');
            return false;
        }
        refreshTable();
        var next = dataApi.get(row.id);
        if (!next && row.demandCode) {
            next = (dataApi.list() || []).filter(function (item) {
                return item && item.demandCode === row.demandCode && item.kind === 'purchase' && item.purchaseKind === (row.purchaseKind || 'demand') && item.status === '已结款';
            })[0];
        }
        openDetail(next || row);
        return true;
    }

    function bindDetail(drawer, item) {
        drawer.querySelector('[data-rbt-ledger-close]').addEventListener('click', closeDetail);
        drawer.querySelectorAll('[data-rbt-ledger-preview]').forEach(function (node) {
            node.addEventListener('click', function (event) {
                event.preventDefault();
                var img = node.querySelector('img');
                var src = (img && img.getAttribute('src')) || node.getAttribute('data-src') || '';
                openPreview(src, node.getAttribute('data-title'), node.getAttribute('data-rbt-ledger-preview'));
            });
        });
        var feeInput = drawer.querySelector('[data-rbt-ledger-fee-file]');
        if (feeInput) {
            feeInput.addEventListener('change', function () {
                var file = feeInput.files && feeInput.files[0];
                if (!file) return;
                readFile(file, function (payload) {
                    var api = window.RbtDemandData;
                    var result = api && api.saveFeeVoucher ? api.saveFeeVoucher(item.demandCode, payload, '王丽') : null;
                    if (!result || !result.ok) {
                        window.alert((result && result.reason) || '上传失败');
                        return;
                    }
                    refreshTable();
                    openDetail(dataApi.get(item.id) || item);
                });
            });
        }
        var poLink = drawer.querySelector('[data-rbt-ledger-po-no]');
        if (poLink) {
            poLink.addEventListener('click', function () {
                openPurchase(poLink.getAttribute('data-rbt-ledger-po-no'));
            });
        }
        var link = drawer.querySelector('[data-rbt-ledger-link-demand]');
        if (link) {
            link.addEventListener('change', function () {
                var api = window.RbtDemandData;
                var result = api && api.linkOfflinePurchase ? api.linkOfflinePurchase(item.purchaseId, link.value) : null;
                if (!result || !result.ok) {
                    window.alert((result && result.reason) || '关联失败');
                    return;
                }
                refreshTable();
                openDetail(dataApi.get(item.id) || item);
            });
        }
        var addBtn = drawer.querySelector('[data-rbt-ledger-purchase-add]');
        if (addBtn) {
            addBtn.addEventListener('click', function () {
                var host = drawer.querySelector('.rbt-ledger-sheet');
                if (!host || drawer.querySelector('[data-rbt-ledger-payform]')) return;
                addBtn.closest('.rbt-ledger-ops').insertAdjacentHTML('afterend', purchaseFormHtml(item, {}));
                bindDetail(drawer, item);
            });
        }
        var form = drawer.querySelector('[data-rbt-ledger-payform]');
        var addInput = form && form.querySelector('[data-rbt-ledger-purchase-file]');
        if (addInput) {
            addInput.addEventListener('change', function () {
                var file = addInput.files && addInput.files[0];
                if (!file) return;
                readFile(file, function (payload) {
                    savePurchaseFromForm(item, form, payload, '');
                });
            });
        }
        drawer.querySelectorAll('[data-rbt-ledger-replace]').forEach(function (input) {
            input.addEventListener('change', function () {
                var file = input.files && input.files[0];
                if (!file) return;
                var payId = input.getAttribute('data-rbt-ledger-replace');
                var pay = (item.vouchers || []).filter(function (row) { return row && row.id === payId; })[0] || {};
                readFile(file, function (payload) {
                    var api = window.RbtDemandData;
                    var result = api && api.savePurchasePay ? api.savePurchasePay(
                        purchaseTarget(item),
                        { payId: payId, supplierName: pay.supplierName, amount: pay.amount, file: payload },
                        '王丽'
                    ) : null;
                    if (!result || !result.ok) {
                        window.alert((result && result.reason) || '上传失败');
                        if (!pay.amount) window.alert('请先在下方填写供应商名称和付款金额，再上传凭证。');
                        return;
                    }
                    refreshTable();
                    openDetail(dataApi.get(item.id) || item);
                });
            });
        });
    }

    function openDetail(row) {
        var item = dataApi && dataApi.get ? dataApi.get(row && (row.id || row.code)) : row;
        if (!item) return;
        closeDetail();
        var backdrop = document.createElement('div');
        backdrop.className = 'store-drawer-backdrop';
        backdrop.setAttribute('data-rbt-ledger-drawer', '1');
        var drawer = document.createElement('aside');
        drawer.className = 'store-drawer store-drawer--interactive';
        drawer.setAttribute('data-rbt-ledger-drawer', '1');
        drawer.setAttribute('role', 'dialog');
        drawer.setAttribute('aria-modal', 'true');
        drawer.setAttribute('aria-label', '结款明细');
        var demandText = item.demandCode || '';
        drawer.innerHTML =
            '<div class="store-drawer__header"><h2 class="store-drawer__title">结款明细</h2>' +
            '<button type="button" class="store-drawer__close" data-rbt-ledger-close aria-label="关闭">&times;</button></div>' +
            '<div class="store-drawer__body"><div class="rbt-ledger-sheet">' +
            '<div class="supplier-detail-grid">' +
            field('结款单号', item.code) +
            field('业务类型', item.bizType) +
            field('结款状态', item.status) +
            field('发生时间', item.time) +
            field('付款方', item.payerName) +
            field('付款账户名称', item.payerAccountName) +
            field('付款账户', item.payerAccount) +
            field('收款方', item.payeeName) +
            field('收款账户名称', item.payeeAccountName) +
            field('收款账户', item.payeeAccount) +
            field('金额', moneyText(item.amount)) +
            field('付款方式', item.payWay) +
            field('采购来源', item.kind === 'purchase' ? item.source : '—') +
            fieldLink('采购单号', item.kind === 'purchase' ? item.poNo : '', 'data-rbt-ledger-po-no') +
            field('需求单号', demandText) +
            field('付款单号', item.payNo) +
            field('门店', item.storeName ? ((item.storeName || '—') + '（' + (item.storeCode || '—') + '）') : '—') +
            field('产品', item.installmentName) +
            field('备注', item.remark) +
            '</div>' +
            voucherHtml(item) +
            '</div></div>';
        document.body.appendChild(backdrop);
        document.body.appendChild(drawer);
        backdrop.addEventListener('click', closeDetail);
        document.addEventListener('keydown', onDetailKey);
        bindDetail(drawer, item);
    }

    function purchaseOf(poNo) {
        if (dataApi && typeof dataApi.onlinePurchaseOf === 'function') return dataApi.onlinePurchaseOf(poNo);
        var api = window.RbtDemandData;
        return api && typeof api.getOnlinePurchase === 'function' ? api.getOnlinePurchase(poNo) : null;
    }

    function openPurchase(poNo) {
        var no = String(poNo || '').trim();
        if (!no) return;
        var po = purchaseOf(no);
        if (!po) {
            window.alert('未找到采购单');
            return;
        }
        /* 采购单详情用供应链采购单页的详情弹框。 */
        window.location.href = '../SCM/purchase_order.html?poNo=' + encodeURIComponent(no);
    }

    function openCreate() {
        closeCreate();
        var mask = document.createElement('div');
        mask.className = 'rbt-ledger-create';
        mask.setAttribute('data-rbt-ledger-create', '1');
        mask.innerHTML = '<div class="rbt-ledger-create__box" role="dialog" aria-modal="true" aria-label="新增采购结款">' +
            '<div class="rbt-ledger-create__head"><strong>新增采购结款</strong>' +
            '<button type="button" data-rbt-ledger-create-close aria-label="关闭">&times;</button></div>' +
            '<p class="rbt-ledger-note">先确定供应商并上传付款凭证，一家供应商记一条。线下采购可以不关联需求单。</p>' +
            '<label>供应商名称<input type="text" data-rbt-ledger-create-supplier placeholder="填写供应商名称"></label>' +
            '<label>付款金额<input type="text" inputmode="decimal" data-rbt-ledger-create-amount placeholder="0.00"></label>' +
            '<label>关联需求单' + demandSelectHtml('', 'data-rbt-ledger-create-demand') + '</label>' +
            '<label class="rbt-supplement__upload">上传凭证<input type="file" accept="image/*,.pdf" data-rbt-ledger-create-file hidden></label>' +
            '<div class="rbt-ledger-create__foot">' +
            '<button type="button" data-rbt-ledger-create-close>取消</button>' +
            '<button type="button" class="is-primary" data-rbt-ledger-create-ok>确定</button></div></div>';
        document.body.appendChild(mask);
        var pendingFile = null;
        var fileInput = mask.querySelector('[data-rbt-ledger-create-file]');
        if (fileInput) {
            fileInput.addEventListener('change', function () {
                pendingFile = fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
            });
        }
        mask.addEventListener('click', function (event) {
            if (event.target === mask || event.target.closest('[data-rbt-ledger-create-close]')) closeCreate();
        });
        mask.querySelector('[data-rbt-ledger-create-ok]').addEventListener('click', function () {
            var supplier = mask.querySelector('[data-rbt-ledger-create-supplier]');
            var amount = mask.querySelector('[data-rbt-ledger-create-amount]');
            var select = mask.querySelector('[data-rbt-ledger-create-demand]');
            var supplierName = supplier ? String(supplier.value || '').trim() : '';
            var amountText = amount ? String(amount.value || '').trim() : '';
            if (!supplierName) {
                window.alert('请填写供应商名称');
                return;
            }
            if (!amountText) {
                window.alert('请填写付款金额');
                return;
            }
            if (!pendingFile) {
                window.alert('请上传付款凭证');
                return;
            }
            readFile(pendingFile, function (payload) {
                var api = window.RbtDemandData;
                var created = api && api.createOfflinePurchase ? api.createOfflinePurchase(select ? select.value : '') : null;
                if (!created || !created.ok || !created.purchase) {
                    window.alert((created && created.reason) || '新增失败');
                    return;
                }
                var saved = api.savePurchasePay ? api.savePurchasePay(
                    { kind: 'offline', id: created.purchase.id },
                    { supplierName: supplierName, amount: amountText, file: payload },
                    '王丽'
                ) : null;
                if (!saved || !saved.ok) {
                    window.alert((saved && saved.reason) || '上传失败');
                    return;
                }
                closeCreate();
                refreshTable();
                openDetail({ id: 'offline:' + created.purchase.id + ':1' });
            });
        });
    }

    var uploadRowId = '';
    var uploadMode = '';
    var uploadProofs = [];

    function toast(message, type) {
        if (typeof window.showToast === 'function') window.showToast(message, type || 'error');
        else window.alert(message);
    }

    function uploadModal() {
        return document.getElementById('rbtLedgerUploadModal');
    }

    function resetUploadPreview() {
        var input = document.getElementById('rbtLedgerUploadInput');
        var remark = document.getElementById('rbtLedgerUploadRemark');
        uploadProofs = [];
        if (input) input.value = '';
        if (remark) remark.value = '';
        renderUploadPreview();
        closePreview();
    }

    function renderUploadPreview() {
        var preview = document.getElementById('rbtLedgerUploadPreview');
        var input = document.getElementById('rbtLedgerUploadInput');
        if (!preview) return;
        var html = uploadProofs.map(function (file, index) {
            var title = file.name || '付款凭证';
            return '<div class="rbt-ledger-upload-thumb">' +
                '<button type="button" class="rbt-supplement__preview-btn" data-rbt-ledger-upload-preview="' + index + '" aria-label="查看' + esc(title) + '大图">' +
                '<img class="rbt-supplement__preview" src="' + escAttr(file.data) + '" alt="' + esc(title) + '"></button>' +
                '<button type="button" class="rbt-ledger-upload-thumb__remove" data-rbt-ledger-upload-remove="' + index + '" aria-label="移除' + esc(title) + '">×</button>' +
                '</div>';
        }).join('');
        if (uploadProofs.length < 3) {
            html += '<button type="button" class="rbt-ledger-upload-add" id="rbtLedgerUploadAdd" aria-label="上传凭证">+</button>';
        }
        preview.innerHTML = html;
        preview.querySelectorAll('[data-rbt-ledger-upload-preview]').forEach(function (node) {
            node.addEventListener('click', function (event) {
                event.preventDefault();
                var index = Number(node.getAttribute('data-rbt-ledger-upload-preview'));
                var file = uploadProofs[index];
                var img = node.querySelector('img');
                var src = (img && img.getAttribute('src')) || (file && file.data) || '';
                openPreview(src, (file && file.name) || '付款凭证', 'image');
            });
        });
        preview.querySelectorAll('[data-rbt-ledger-upload-remove]').forEach(function (node) {
            node.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                var index = Number(node.getAttribute('data-rbt-ledger-upload-remove'));
                if (index >= 0) uploadProofs.splice(index, 1);
                renderUploadPreview();
            });
        });
        var addBtn = document.getElementById('rbtLedgerUploadAdd');
        if (addBtn && input) {
            addBtn.addEventListener('click', function () {
                if (uploadProofs.length >= 3) return;
                input.click();
            });
        }
    }

    function closeUpload() {
        var modal = uploadModal();
        if (modal) {
            modal.style.display = 'none';
            modal.setAttribute('aria-hidden', 'true');
        }
        uploadRowId = '';
        uploadMode = '';
        resetUploadPreview();
    }

    function canConvert(row) {
        return !!(row && row.payWay === '线上支付' && (row.status === '结款失败' || row.status === '结款中'));
    }

    function openUpload(row, mode) {
        var item = dataApi && dataApi.get ? dataApi.get(row && (row.id || row.code)) : row;
        var convert = mode === 'convert';
        if (!item) return;
        if (convert) {
            if (!canConvert(item)) return;
        } else if (!(item.payWay === '线下转账' && item.status === '待结款' && item.needVoucher && item.kind !== 'supplement')) {
            return;
        }
        uploadRowId = item.id;
        uploadMode = convert ? 'convert' : 'upload';
        resetUploadPreview();
        var amount = document.getElementById('rbtLedgerUploadAmount');
        if (amount) amount.textContent = item.amount ? ('¥' + item.amount) : '—';
        var modal = uploadModal();
        if (!modal) return;
        modal.style.display = 'block';
        modal.setAttribute('aria-hidden', 'false');
    }

    function confirmUpload() {
        var item = dataApi && dataApi.get ? dataApi.get(uploadRowId) : null;
        if (!item) return;
        if (!uploadProofs.length) {
            toast('请上传付款凭证', 'error');
            return;
        }
        var remarkEl = document.getElementById('rbtLedgerUploadRemark');
        var remark = remarkEl ? String(remarkEl.value || '').trim() : '';
        if (remark.length > 100) {
            toast('备注不能超过 100 字', 'error');
            return;
        }
        var convert = uploadMode === 'convert';
        var stamp = '';
        try {
            stamp = window.RbtDemandData && window.RbtDemandData.nowText ? window.RbtDemandData.nowText() : '';
        } catch (e) {}
        uploadProofs.forEach(function (file) {
            file.uploadedAt = stamp || file.uploadedAt || '';
            file.uploadedBy = '王丽';
        });
        var result = dataApi && dataApi.saveManualSettle
            ? dataApi.saveManualSettle(item.id, {
                convert: convert,
                vouchers: uploadProofs,
                remark: remark
            })
            : null;
        if (!result || !result.ok) {
            toast((result && result.reason) || '上传失败', 'error');
            return;
        }
        closeUpload();
        refreshTable();
        toast(convert ? '已转线下转账' : '付款凭证已上传', 'success');
        openDetail((result && result.row) || (dataApi.get ? dataApi.get(item.id) : item));
    }

    function bindUploadModal() {
        var modal = uploadModal();
        var input = document.getElementById('rbtLedgerUploadInput');
        var remark = document.getElementById('rbtLedgerUploadRemark');
        var closeBtn = document.getElementById('rbtLedgerUploadClose');
        var cancelBtn = document.getElementById('rbtLedgerUploadCancel');
        var confirmBtn = document.getElementById('rbtLedgerUploadConfirm');
        if (input) {
            input.addEventListener('change', function () {
                var files = Array.prototype.slice.call(input.files || []);
                input.value = '';
                if (!files.length) return;
                var room = 3 - uploadProofs.length;
                if (room <= 0 || files.length > room) {
                    toast('最多上传 3 张图片', 'error');
                    if (room <= 0) return;
                    files = files.slice(0, room);
                }
                var invalid = files.filter(function (file) {
                    var okType = file.type === 'image/jpeg' || file.type === 'image/png' || /\.jpe?g$/i.test(file.name) || /\.png$/i.test(file.name);
                    return !okType || file.size > 10 * 1024 * 1024;
                })[0];
                if (invalid) {
                    toast(invalid.size > 10 * 1024 * 1024 ? '单张图片不能超过 10MB' : '仅支持 JPG/JPEG/PNG 格式', 'error');
                    return;
                }
                var pending = files.length;
                var next = [];
                files.forEach(function (file) {
                    readFile(file, function (payload) {
                        payload.uploadedAt = payload.uploadedAt || '';
                        payload.uploadedBy = '王丽';
                        next.push(payload);
                        pending -= 1;
                        if (!pending) {
                            uploadProofs = uploadProofs.concat(next).slice(0, 3);
                            renderUploadPreview();
                        }
                    });
                });
            });
        }
        if (remark) {
            remark.addEventListener('input', function () {
                if (remark.value.length > 100) remark.value = remark.value.slice(0, 100);
            });
        }
        if (closeBtn) closeBtn.addEventListener('click', closeUpload);
        if (cancelBtn) cancelBtn.addEventListener('click', closeUpload);
        if (confirmBtn) confirmBtn.addEventListener('click', confirmUpload);
        if (modal) {
            modal.addEventListener('click', function (event) {
                if (event.target === modal) closeUpload();
            });
        }
        document.addEventListener('keydown', function (event) {
            if (event.key !== 'Escape') return;
            if (document.querySelector('[data-rbt-ledger-lightbox]')) {
                closePreview();
                return;
            }
            if (modal && modal.style.display === 'block') closeUpload();
        });
    }

    bindUploadModal();

    OctopusPrototype.mount({
        setup: function () {
            var table = ref(null);
            tableRef = table;
            var slots = { code: 'cell-code', demand: 'cell-demandCode', pay: 'cell-payNo', po: 'cell-poNo', status: 'cell-status' };
            var columns = [
                { dataIndex: 'code', title: '结款单号', minWidth: 140, slot: 'cell-code', search: { control: 'input' } },
                { dataIndex: 'time', title: '发生时间', minWidth: 170 },
                {
                    dataIndex: 'bizType',
                    title: '业务类型',
                    minWidth: 110,
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: [
                            { label: '货款', value: '货款' },
                            { label: '服务费', value: '服务费' },
                            { label: '货款补缴', value: '货款补缴' }
                        ]
                    }
                },
                { dataIndex: 'payerName', title: '付款方', minWidth: 180, align: 'left', showOverflowTooltip: true, search: { control: 'input' } },
                { dataIndex: 'payerAccount', title: '付款账户', minWidth: 160, search: { control: 'input' } },
                { dataIndex: 'payeeName', title: '收款方', minWidth: 180, align: 'left', showOverflowTooltip: true, search: { control: 'input' } },
                { dataIndex: 'payeeAccount', title: '收款账户', minWidth: 160, search: { control: 'input' } },
                { dataIndex: 'amount', title: '金额', minWidth: 120, formatter: function (row) { return moneyText(row.amount); } },
                {
                    dataIndex: 'payWay',
                    title: '付款方式',
                    minWidth: 110,
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: [
                            { label: '线上支付', value: '线上支付' },
                            { label: '线下转账', value: '线下转账' }
                        ]
                    }
                },
                {
                    dataIndex: 'status',
                    title: '结款状态',
                    minWidth: 100,
                    slot: 'cell-status',
                    search: {
                        control: 'select',
                        placeholder: '请选择',
                        options: [
                            { label: '待结款', value: '待结款' },
                            { label: '结款中', value: '结款中' },
                            { label: '已结款', value: '已结款' },
                            { label: '结款失败', value: '结款失败' }
                        ]
                    }
                },
                { dataIndex: 'demandCode', title: '需求单号', minWidth: 120, slot: 'cell-demandCode', search: { control: 'input' } },
                { dataIndex: 'payNo', title: '付款单号', minWidth: 120, slot: 'cell-payNo', search: { control: 'input' } },
                { dataIndex: 'poNo', title: '采购单号', minWidth: 150, slot: 'cell-poNo', search: { control: 'input' } },
                { dataIndex: 'storeName', title: '门店', minWidth: 150, align: 'left', showOverflowTooltip: true, search: { control: 'input' } }
            ];

            function requestRows(params) {
                var rows = dataApi && typeof dataApi.list === 'function' ? dataApi.list() : [];
                var matched = rows.filter(function (row) {
                    if (!includesText(row.code, params.code)) return false;
                    if (!blank(params.bizType) && row.bizType !== params.bizType) return false;
                    if (!includesText(row.payerName, params.payerName)) return false;
                    if (!includesText(row.payerAccount, params.payerAccount)) return false;
                    if (!includesText(row.payeeName, params.payeeName)) return false;
                    if (!includesText(row.payeeAccount, params.payeeAccount)) return false;
                    if (!blank(params.payWay) && row.payWay !== params.payWay) return false;
                    if (!blank(params.status) && row.status !== params.status) return false;
                    if (!includesText(row.demandCode, params.demandCode)) return false;
                    if (!includesText(row.payNo, params.payNo)) return false;
                    if (!includesText(row.poNo, params.poNo)) return false;
                    if (!includesText(row.storeName, params.storeName) && !includesText(row.storeCode, params.storeName)) return false;
                    return true;
                });
                return Promise.resolve(paginate(matched, params));
            }

            function demandItem(row) {
                var api = window.RbtDemandData;
                return api && api.get ? api.get(row && row.demandCode) : null;
            }

            function openDemand(row) {
                var item = demandItem(row);
                if (item && window.RbtDemandDetail && typeof window.RbtDemandDetail.open === 'function') {
                    window.RbtDemandDetail.open(item, { manage: true });
                }
            }

            function openPay(row) {
                var item = demandItem(row);
                var detail = window.RbtPayDemandDetail || window.RbtDemandDetail;
                if (item && detail && typeof detail.open === 'function') {
                    detail.open(item, { performance: true });
                }
            }

            function openPo(row) {
                openPurchase(row && row.poNo);
            }

            function canUpload(row) {
                return !!(row && row.payWay === '线下转账' && row.status === '待结款' && row.needVoucher && row.kind !== 'supplement');
            }

            function canConvertRow(row) {
                return canConvert(row);
            }

            return {
                table: table,
                slots: slots,
                columns: columns,
                requestRows: requestRows,
                statusType: statusType,
                openDetail: openDetail,
                openDemand: openDemand,
                openPay: openPay,
                openPo: openPo,
                openCreate: openCreate,
                openUpload: openUpload,
                canUpload: canUpload,
                canConvert: canConvertRow
            };
        }
    }, '#rbtLedgerApp', {
        services: {},
        warehouse: { warehouseId: 'demo', warehouseCode: 'DEMO', warehouseName: '演示仓库' },
        permissions: [],
        layoutDensity: 'default'
    });
})();
