/* App 原型验收工具：统一在手机框外侧展示，保留原控件与事件。 */
(function (g) {
  'use strict';
  if (g.LfAppDemoPanels) return;
  var selector = '.sa-lp-demo,.sa-sbiz-demo,.sa-verify-demo,.ua-rg-demo,.ua-bl-demo,.ua-fb-demo,.ua-mb-demo,.ua-mix-pay-demo,.ua-freight-scheme-demo,.ua-watch-reward-demo,.ua-sale-time-demo,.ua-pwd-demo,.ua-wx-pay-demo,.ua-locate-demo,.ua-sa-demo,.ua-live-danmu-demo,.ua-live-qc-demo,.ua-live-sw-demo,.ua-live-goods-demo,.rbt-repay-demo,.bd-pause-demo,#lfDuplicateAcceptance';
  var root, content, shell, timer;
  var script = document.currentScript;
  function set(el, name, value) { if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value); }
  function bounds() {
    if (!root || !shell) return;
    var box = shell.getBoundingClientRect(), right = box.right + g.scrollX;
    var available = Math.min(box.left + g.scrollX - 24, innerWidth - right - 24);
    var twoSides = available >= 208;
    var width = twoSides ? Math.min(300, available) : Math.min(300, Math.max(208, innerWidth - right - 24));
    var left = twoSides ? box.left + g.scrollX - width - 12 : right + 12;
    set(root, 'left', left + 'px'); set(root, 'top', Math.max(12, box.top + g.scrollY) + 'px');
    set(root, 'width', (twoSides ? width * 2 + box.width + 24 : width) + 'px');
    set(root, 'grid-template-columns', twoSides ? width + 'px ' + (box.width + 24) + 'px ' + width + 'px' : width + 'px');
    var index = 0;
    Array.from(content.children).forEach(function (panel) {
      if (panel.hidden || getComputedStyle(panel).display === 'none') return;
      set(panel, 'grid-column', twoSides && index % 2 ? '3' : '1');
      set(panel, 'grid-row', String(twoSides ? Math.floor(index / 2) + 1 : index + 1));
      index++;
    });
  }
  function mount() {
    shell = document.querySelector('.sa-shell,.ua-mobile-shell,.bd-mobile-shell,.rbt-h5-phone,.mobile-shell,.phone-shell');
    if (!shell) return false;
    var css = document.createElement('link'); css.rel = 'stylesheet';
    css.href = new URL('../css/app-demo-panels.css?v=20261204-sides', script.src).href;
    css.onload = bounds;
    document.head.appendChild(css);
    root = document.createElement('aside'); root.id = 'lfAppDemoPanels'; root.className = 'lf-app-demos lf-app-demos__content';
    root.style.position = 'absolute';
    root.setAttribute('aria-label', '原型验收工具');
    document.body.appendChild(root); content = root;
    if (g.ResizeObserver) new ResizeObserver(bounds).observe(shell);
    bounds(); return true;
  }
  function refresh() {
    timer = null;
    var candidates = Array.from(document.querySelectorAll(selector));
    document.querySelectorAll('[class*="demo"][class*="title"]').forEach(function (title) {
      if (/验收开关/.test(title.textContent) && title.parentElement) candidates.push(title.parentElement);
    });
    var panels = Array.from(new Set(candidates)).filter(function (el) {
      return el.querySelector('select,input,button') && (/验收开关/.test(el.textContent) || el.id === 'lfDuplicateAcceptance');
    });
    if (!panels.length && !root) return;
    if (!root && !mount()) return;
    panels.forEach(function (panel) {
      if (panel.parentNode !== content) content.appendChild(panel);
      panel.setAttribute('data-app-demo-panel', '');
    });
    var visible = Array.from(content.children).filter(function (p) { return !p.hidden && p.style.display !== 'none'; });
    root.hidden = !visible.length; bounds();
  }
  function schedule() { if (!timer) timer = setTimeout(refresh, 50); }
  function init() {
    refresh(); new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true});
    g.addEventListener('resize', bounds); g.addEventListener('scroll', bounds, true);
    if (g.visualViewport) { g.visualViewport.addEventListener('resize', bounds); g.visualViewport.addEventListener('scroll', bounds); }
  }
  g.LfAppDemoPanels = {refresh: refresh};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
