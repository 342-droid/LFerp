/**
 * 报表仓库下拉。
 * 选项取当前用户在「用户-作业档案」中启用的绑定仓库，与 SCM/user_profile.html 示例记录一致。
 * 默认值是侧栏当前所选仓库；该仓不在绑定范围内时，回落到第一条启用绑定。
 */
(function (global) {
    const bindings = [
        { userCode: 'U001', profile: 'P001-标准作业档案', warehouseCode: 'W001', warehouseName: '南京仓', enabled: true },
        { userCode: 'U001', profile: 'P001-标准作业档案', warehouseCode: 'W002', warehouseName: '嘉兴仓', enabled: true },
        { userCode: 'U001', profile: 'P003-快消品作业档案', warehouseCode: 'W003', warehouseName: '上海仓', enabled: true },
        { userCode: 'U001', profile: 'P002-冷链作业档案', warehouseCode: 'W004', warehouseName: '北京仓', enabled: false },
        { userCode: 'U002', profile: 'P002-冷链作业档案', warehouseCode: 'W001', warehouseName: '南京仓', enabled: false }
    ];

    function currentBindingUserCode() {
        const user = typeof global.getCurrentUser === 'function' ? global.getCurrentUser() : null;
        if (user && user.userCode) return user.userCode;
        if (user && user.username === 'user') return 'U002';
        return 'U001';
    }

    function getUserProfileBoundWarehouses() {
        const userCode = currentBindingUserCode();
        const seen = new Set();
        return bindings.filter(item => item.userCode === userCode && item.enabled && !seen.has(item.warehouseCode) && seen.add(item.warehouseCode))
            .map(item => ({ code: item.warehouseCode, name: item.warehouseName }));
    }

    function selectedSidebarWarehouse() {
        if (typeof global.getCurrentWarehouse === 'function') {
            const current = global.getCurrentWarehouse();
            if (current && current.code) return current;
        }
        if (typeof global.getSavedWarehouse === 'function') {
            const saved = global.getSavedWarehouse();
            if (saved && saved.code) return saved;
        }
        return null;
    }

    function resolveDefaultReportWarehouse(bound) {
        const list = bound || getUserProfileBoundWarehouses();
        const selected = selectedSidebarWarehouse();
        if (selected && list.some(item => item.code === selected.code)) return selected;
        return list[0] || null;
    }

    function fillReportWarehouseSelect(inputId, dropdownId) {
        const bound = getUserProfileBoundWarehouses();
        const dropdown = document.getElementById(dropdownId);
        const input = document.getElementById(inputId);
        if (!dropdown || !input) return null;
        dropdown.innerHTML = '';
        bound.forEach(item => {
            const option = document.createElement('div');
            option.className = 'select-option';
            option.dataset.value = item.code;
            option.textContent = item.code + '-' + item.name;
            dropdown.appendChild(option);
        });
        if (typeof global.initCustomSelect === 'function' && !input.dataset.reportWarehouseReady) {
            global.initCustomSelect(inputId, dropdownId);
            input.dataset.reportWarehouseReady = '1';
        }
        const current = resolveDefaultReportWarehouse(bound);
        if (current) {
            input.value = current.code + '-' + current.name;
            input.dataset.value = current.code;
        } else {
            input.value = '';
            input.dataset.value = '';
            input.placeholder = '当前用户没有启用的作业档案仓库';
        }
        return current;
    }

    function readReportWarehouseSelection(inputId) {
        const input = document.getElementById(inputId);
        if (!input) return { code: '', name: '' };
        const code = (input.dataset.value || '').trim();
        const text = input.value.trim();
        const name = text.startsWith(code + '-') ? text.slice(code.length + 1) : '';
        return { code, name };
    }

    function syncReportWarehouseWithSidebar(inputId, onChange) {
        document.addEventListener('warehouseChange', (event) => {
            const next = event.detail || {};
            const bound = getUserProfileBoundWarehouses();
            if (!bound.some(item => item.code === next.code)) return;
            const input = document.getElementById(inputId);
            if (!input) return;
            input.value = next.code + '-' + next.name;
            input.dataset.value = next.code;
            if (typeof onChange === 'function') onChange(next);
        });
    }

    global.WmsReportWarehouse = {
        getUserProfileBoundWarehouses,
        fillReportWarehouseSelect,
        readReportWarehouseSelection,
        syncReportWarehouseWithSidebar
    };
})(window);
