/* 基础设置专用侧栏 */
(function () {
    const wp = window.wmsPath || { page: function (f) { return f; }, asset: function (r) { return r; } };
    const pageHref = function (f) { return wp.page(f); };
    const assetHref = function (r) { return wp.asset(r); };
    let currentPage = (window.location.pathname.split('/').pop() || 'basic_settings_miniprogram_agreement.html').toLowerCase().split('?')[0];
    if (currentPage && !currentPage.endsWith('.html')) currentPage += '.html';

    const agreementItems = [
        { href: 'basic_settings_miniprogram_agreement.html', text: '小程序协议' }
    ];

    const materialItems = [
        { href: 'basic_settings_material_type.html', text: '素材类型' },
        { href: 'basic_settings_material.html', text: '素材列表' }
    ];

    const contractItems = [
        { href: 'basic_settings_contract_config.html', text: '接入配置' },
        {
            href: 'basic_settings_contract_template.html',
            text: '合同模板',
            match: ['basic_settings_contract_template_form.html']
        },
        { href: 'basic_settings_contract_party.html', text: '签署主体' },
        {
            href: 'basic_settings_contract_task.html',
            text: '签署任务',
            match: ['basic_settings_contract_task_form.html', 'basic_settings_contract_task_detail.html']
        }
    ];

    const topLevelItems = [
        { href: 'basic_settings_order.html', text: '门店配置' },
        { href: 'basic_settings_recommendation.html', text: '推荐位配置' },
        { href: 'basic_settings_mall_decoration.html', text: '商城装修' },
        { href: 'basic_settings_business_tags.html', text: '标签管理' },
        { href: 'basic_settings_system.html', text: '系统管理', icon: '权限管理' },
        { href: 'basic_settings_cooperation.html', text: '合作管理' }
    ];

    const fileCenterItem = {
        href: 'basic_settings_file_center.html',
        text: '文件中心'
    };

    const archiveSchemaItems = [
        {
            href: 'basic_settings_archive_field.html',
            text: '字段库',
            match: ['basic_settings_archive_field_form.html']
        },
        {
            href: 'basic_settings_archive_metric.html',
            text: '指标库',
            match: ['basic_settings_archive_metric_form.html']
        },
        {
            href: 'basic_settings_archive_tip.html',
            text: '提示语',
            match: ['basic_settings_archive_tip_form.html']
        },
        {
            href: 'basic_settings_archive_template.html',
            text: '建档模板',
            match: ['basic_settings_archive_template_form.html']
        }
    ];

    function pageMatches(href) {
        return currentPage === String(href || '').toLowerCase();
    }

    function itemIsActive(item) {
        if (pageMatches(item.href)) return true;
        const extras = item.match || [];
        return extras.some(function (href) { return pageMatches(href); });
    }

    function groupHasActive(items) {
        return items.some(function (item) { return itemIsActive(item); });
    }

    const isAgreementSection = groupHasActive(agreementItems);
    const isMaterialSection = groupHasActive(materialItems);
    const isContractSection = groupHasActive(contractItems);
    const isArchiveSchemaSection = groupHasActive(archiveSchemaItems);

    function renderCollapsibleGroup(label, iconRel, items, sectionActive) {
        const submenuHtml = items.map(function (item) {
            const active = itemIsActive(item);
            return '<li><a href="' + pageHref(item.href) + '"' + (active ? ' class="active"' : '') + '>' + item.text + '</a></li>';
        }).join('');
        const iconHtml = iconRel
            ? '<img src="' + assetHref('image/' + iconRel + '.svg') + '" alt="" style="height: 20px; margin-right: 10px; vertical-align: middle;">'
            : '';
        return '<li class="menu-item">' +
            '<a href="#" class="menu-link" onclick="toggleSubmenu(this); return false;">' +
            iconHtml +
            '<span>' + label + '</span>' +
            '<button type="button" class="menu-toggle">' + (sectionActive ? '▼' : '▶') + '</button>' +
            '</a>' +
            '<ul class="submenu' + (sectionActive ? ' expanded' : '') + '">' + submenuHtml + '</ul>' +
            '</li>';
    }

    function renderTopLevelItem(item) {
        if (!item) return '';
        const active = pageMatches(item.href);
        const iconHtml = item.icon
            ? '<img src="' + assetHref('image/' + item.icon + '.svg') + '" alt="" style="height: 20px; margin-right: 10px; vertical-align: middle;">'
            : '';
        return '<li class="menu-item">' +
            '<a href="' + pageHref(item.href) + '" class="menu-link' + (active ? ' active' : '') + '">' +
            iconHtml +
            '<span>' + item.text + '</span>' +
            '<span class="menu-chevron">▼</span>' +
            '</a>' +
            '</li>';
    }

    const sidebarContainer = document.getElementById('sidebar-container');
    if (!sidebarContainer) {
        return;
    }

    sidebarContainer.innerHTML =
        '<aside class="sidebar" id="sidebar">' +
        '<div class="sidebar-header">' +
        '<img src="' + assetHref('image/冷丰图标.png') + '" alt="冷丰基础设置">' +
        '<span>基础设置</span>' +
        '</div>' +
        '<ul class="sidebar-menu">' +
        renderCollapsibleGroup('协议配置', null, agreementItems, isAgreementSection) +
        topLevelItems.slice(0, 3).map(renderTopLevelItem).join('') +
        renderCollapsibleGroup('素材管理', '基础信息', materialItems, isMaterialSection) +
        renderTopLevelItem(fileCenterItem) +
        renderTopLevelItem(topLevelItems[3]) +
        renderCollapsibleGroup('建档配置', null, archiveSchemaItems, isArchiveSchemaSection) +
        renderTopLevelItem(topLevelItems[4]) +
        renderCollapsibleGroup('合同管理', null, contractItems, isContractSection) +
        renderTopLevelItem(topLevelItems[5]) +
        '</ul>' +
        '</aside>';
})();
