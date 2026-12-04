/* MDM 侧栏：业务伙伴页展示主体/资源/人员；会员页展示会员360/会员体系；顶栏「审核中心」独立入口页仅展示审核分组 */
(function () {
    const wp = window.wmsPath || { page: function (f) { return f; }, asset: function (r) { return r; } };
    const pageHref = function (f) { return wp.page(f); };
    const assetHref = function (r) { return wp.asset(r); };
    const pathForMatch = window.location.pathname.replace(/\\/g, '/');
    // serve 等静态服务器常去掉 .html，匹配时统一去掉后缀与查询串
    function pageBase(name) {
        return String(name || '')
            .split('?')[0]
            .split('#')[0]
            .replace(/\.html$/i, '')
            .split('/')
            .pop() || '';
    }
    const currentPage = pageBase(pathForMatch.split('/').pop()) || 'mdm_party_store';
    const workbenchItems = [
        { href: 'mdm_warehouse_fee.html', text: '仓库费用登记' }
    ];
    const isWorkbenchPage =
        currentPage === 'mdm_workbench' ||
        groupHasActive(workbenchItems) ||
        currentPage === 'mdm_wz_reimburse';

    function hrefMatchesCurrentPage(href) {
        var full = String(href || '');
        var seg = full.split('#');
        var path = seg[0] || '';
        var hash = seg[1] || '';
        var hrefBase = pageBase(path);
        var samePath =
            hrefBase === currentPage ||
            pathForMatch.endsWith('/' + path) ||
            pathForMatch.endsWith(path) ||
            pathForMatch.replace(/\.html$/i, '').endsWith('/' + hrefBase);
        // 人群列表页归属「会员分群」高亮
        if (!samePath && hrefBase === 'mdm_member_segment' && currentPage === 'mdm_member_segment_members') {
            samePath = true;
        }
        // 批量打标签新建/编辑/人群列表归属「批量打标签」高亮
        if (!samePath && hrefBase === 'mdm_member_batch_tag' &&
            (currentPage === 'mdm_member_batch_tag_form' || currentPage === 'mdm_member_batch_tag_members')) {
            samePath = true;
        }
        // 会员规则说明归属「会员等级」高亮
        if (!samePath && hrefBase === 'mdm_member_level' && currentPage === 'mdm_member_level_desc') {
            samePath = true;
        }
        // 温州仓报销已并入「仓库费用登记」
        if (!samePath && hrefBase === 'mdm_warehouse_fee' && currentPage === 'mdm_wz_reimburse') {
            samePath = true;
        }
        // 单店经营详情归属「门店分析」高亮
        if (!samePath && hrefBase === 'mdm_data_biz_stores' && currentPage === 'mdm_data_biz_store_detail') {
            samePath = true;
        }
        // 成长值规则说明归属「成长值规则」高亮
        if (!samePath && hrefBase === 'mdm_member_level_rule' && currentPage === 'mdm_member_level_rule_desc') {
            samePath = true;
        }
        // 消费送积分 / 积分抵现编辑页归属对应列表高亮
        if (!samePath && hrefBase === 'mdm_member_points_consume' && currentPage === 'mdm_member_points_consume_form') {
            samePath = true;
        }
        if (!samePath && hrefBase === 'mdm_member_points_cash' && currentPage === 'mdm_member_points_cash_form') {
            samePath = true;
        }
        if (!samePath) return false;
        var curHash = String(window.location.hash || '').replace(/^#/, '');
        if (!hash) {
            return !curHash || curHash === 'store-registration' ||
                (hrefBase === 'mdm_data_biz_marketing' && curHash === 'marketing-points');
        }
        return curHash === hash;
    }

    const partyItems = [
        { href: 'mdm_party_all.html', text: '所有主体' }
    ];

    /** 商家列表：门店/供应商/仓库/贸易商/服务商档案 */
    const archiveItems = [
        { href: 'mdm_archive_store.html', text: '门店档案' },
        { href: 'mdm_archive_supplier.html', text: '供应商档案' },
        { href: 'mdm_archive_warehouse.html', text: '仓库档案' },
        { href: 'mdm_archive_trader.html', text: '贸易商档案' },
        { href: 'mdm_archive_provider.html', text: '服务商档案' }
    ];

    const peopleItems = [
        { href: 'mdm_people_bd.html', text: 'BD' },
        { href: 'mdm_people_purchaser.html', text: '采购员' },
        { href: 'mdm_people_driver.html', text: '司机' },
        { href: 'mdm_people_anchor.html', text: '主播' }
    ];

    /** 会员 · 会员360 */
    const member360Items = [
        { href: 'mdm_member_c.html', text: '会员管理' },
        { href: 'mdm_member_tag.html', text: '会员标签' },
        { href: 'mdm_member_batch_tag.html', text: '批量打标签' },
        { href: 'mdm_member_segment.html', text: '会员分群' }
    ];

    /** 会员 · 会员体系 */
    const memberSystemItems = [
        { href: 'mdm_member_level.html', text: '会员等级' },
        { href: 'mdm_member_level_rule.html', text: '成长值规则' },
        { href: 'mdm_member_level_growth.html', text: '成长值明细' }
    ];

    /** 会员 · 积分管理 */
    const memberPointsItems = [
        { href: 'mdm_member_points_rule.html', text: '积分规则' },
        { href: 'mdm_member_points_consume.html', text: '消费送积分' },
        { href: 'mdm_member_points_cash.html', text: '积分抵现' },
        { href: 'mdm_member_points_detail.html', text: '积分明细' }
    ];

    const auditItems = [
        { href: 'mdm_audit_enable_disable.html', text: '启停用审核' },
        { href: 'mdm_audit_store_registration.html', text: '入驻审核' },
        { href: 'mdm_audit_store_registration.html#onboarding-review', text: '进件审核' }
    ];

    const rbtAuditItems = [
        { href: 'mdm_audit_rbt_demand.html', text: '需求单审核' }
    ];

    const marketingAuditItems = [
        { href: 'mdm_audit_coupon.html', text: '优惠券' },
        { href: 'mdm_audit_cash_redpack.html', text: '现金红包' },
        { href: 'mdm_audit_cash_redpack_manual.html', text: '派发红包' }
    ];

    /** 平台数据中台 · 经营数据中台 */
    const dataBizItems = [
        { href: 'mdm_data_biz_overview.html', text: '经营总览' },
        { href: 'mdm_data_biz_rbt.html', text: 'RBT' },
        { href: 'mdm_data_biz_supplier.html', text: '供应商分析' },
        { href: 'mdm_data_biz_stores.html', text: '门店分析' },
        { href: 'mdm_data_biz_marketing.html', text: '营销活动' }
    ];
    /** 平台数据中台 · 供应链数据中台 */
    const supplyChainItems = [
        { href: 'mdm_data_supply_chain.html', text: '供应链数据' }
    ];

    function groupHasActive(items) {
        return items.some(function (item) { return hrefMatchesCurrentPage(item.href); });
    }

    const isPartyPage = groupHasActive(partyItems);
    const isArchivePage = groupHasActive(archiveItems);
    const isPeoplePage = groupHasActive(peopleItems);
    const isMember360Page = groupHasActive(member360Items);
    const isMemberSystemPage = groupHasActive(memberSystemItems);
    const isMemberPointsPage = groupHasActive(memberPointsItems);
    // 兜底：路径以 mdm_member_ 开头即视为会员模块（兼容无html 后缀被剥离）
    const isMemberPage =
        isMember360Page ||
        isMemberSystemPage ||
        isMemberPointsPage ||
        /^mdm_member_/i.test(currentPage);
    const isMarketingAuditPage = groupHasActive(marketingAuditItems);
    const isRbtAuditPage = groupHasActive(rbtAuditItems);
    const isAuditPage = groupHasActive(auditItems) || isMarketingAuditPage || isRbtAuditPage;
    const isSupplyChainPage = groupHasActive(supplyChainItems) || currentPage === 'mdm_data_supply_chain';
    const isDataBizPage =
        groupHasActive(dataBizItems) ||
        isSupplyChainPage ||
        /^mdm_data_biz_/i.test(currentPage) ||
        currentPage === 'mdm_data_biz_store_detail';

    /**
     * 与 WMS wms-sidebar 一致：分组 + submenu + toggleSubmenu(this)
     * @param {string} iconRel 相对 image/
     */
    function refreshSidebarActiveState() {
        var links = document.querySelectorAll('#sidebar .submenu a[data-mdm-nav]');
        links.forEach(function (a) {
            var navHref = a.getAttribute('data-mdm-nav') || '';
            a.classList.toggle('active', hrefMatchesCurrentPage(navHref));
        });
    }

    function renderCollapsibleGroup(label, iconRel, items, sectionActive) {
        var submenuHtml = items.map(function (item) {
            var active = hrefMatchesCurrentPage(item.href);
            var href = item.raw ? item.href : pageHref(item.href);
            var target = item.target ? ' target="' + item.target + '" rel="noopener"' : '';
            return '<li><a href="' + href + '" data-mdm-nav="' + item.href + '"' + target +
                (active ? ' class="active"' : '') + '>' + item.text + '</a></li>';
        }).join('');
        return '<li class="menu-item">' +
            '<a href="#" class="menu-link" onclick="toggleSubmenu(this)">' +
            '<img src="' + assetHref('image/' + iconRel + '.svg') + '" alt="" style="height: 20px; margin-right: 10px; vertical-align: middle;">' +
            '<span>' + label + '</span>' +
            '<button type="button" class="menu-toggle">▼</button>' +
            '</a>' +
            '<ul class="submenu' + (sectionActive ? ' expanded' : '') + '">' + submenuHtml + '</ul>' +
            '</li>';
    }

    var itemsHtml;
    if (isWorkbenchPage) {
        itemsHtml = renderCollapsibleGroup('工作台', '任务管理', workbenchItems, true);
    } else if (isAuditPage) {
        /** 顶栏「审核中心」独立入口：仅在该模块页面展示侧栏审核菜单 */
        itemsHtml =
            renderCollapsibleGroup('审核中心', '任务管理', auditItems, !isMarketingAuditPage && !isRbtAuditPage) +
            renderCollapsibleGroup('营销审核', '策略管理', marketingAuditItems, true) +
            renderCollapsibleGroup('RBT审核', '策略管理', rbtAuditItems, true);
    } else if (isMemberPage) {
        /** 顶栏「会员」独立入口：分组均默认展开，便于一眼看到完整菜单 */
        itemsHtml =
            renderCollapsibleGroup('会员360', '基础信息', member360Items, true) +
            renderCollapsibleGroup('会员体系', '策略管理', memberSystemItems, true) +
            renderCollapsibleGroup('积分管理', '任务管理', memberPointsItems, true);
    } else if (isDataBizPage) {
        /** 顶栏「数据中台」：经营 + 供应链，不混入商家主体／人员中心 */
        itemsHtml =
            renderCollapsibleGroup('经营数据中台', '任务管理', dataBizItems, !isSupplyChainPage) +
            renderCollapsibleGroup('供应链数据中台', '任务管理', supplyChainItems, true);
    } else {
        itemsHtml =
            renderCollapsibleGroup('商家主体', '基础信息', partyItems, isPartyPage) +
            renderCollapsibleGroup('商家列表', '策略管理', archiveItems, isArchivePage) +
            renderCollapsibleGroup('人员中心', '权限管理', peopleItems, isPeoplePage);
    }

    var sidebarContainer = document.getElementById('sidebar-container');
    if (!sidebarContainer) {
        return;
    }

    var sidebarTitle = isMemberPage ? '冷丰会员' : isDataBizPage ? '冷丰数据中台' : '冷丰MDM';

    sidebarContainer.innerHTML =
        '<aside class="sidebar" id="sidebar">' +
        '<div class="sidebar-header">' +
        '<img src="' + assetHref('image/冷丰图标.png') + '" alt="' + sidebarTitle + '">' +
        '<span>' + sidebarTitle + '</span>' +
        '</div>' +
        '<ul class="sidebar-menu">' + itemsHtml + '</ul>' +
        '</aside>';

    refreshSidebarActiveState();
    if (!window.__mdmSidebarHashBound) {
        window.__mdmSidebarHashBound = true;
        window.addEventListener('hashchange', refreshSidebarActiveState);
    }

    window.MdmSidebar = {
        refreshActiveState: refreshSidebarActiveState,
        hrefMatchesCurrentPage: hrefMatchesCurrentPage
    };
})();
