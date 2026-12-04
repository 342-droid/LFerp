/* App 原型验收入口：保留原控件及事件，把同页开关集中在手机壳内。 */
(function (g) {
  'use strict';
  if (g.LfAppDemoPanels) return;
  var selector = '.sa-lp-demo,.sa-sbiz-demo,.sa-verify-demo,.ua-rg-demo,.ua-bl-demo,.ua-fb-demo,.ua-mb-demo,.ua-mix-pay-demo,.ua-freight-scheme-demo,.ua-watch-reward-demo,.ua-sale-time-demo,.ua-pwd-demo,.ua-wx-pay-demo,.ua-locate-demo,.ua-sa-demo,.ua-live-danmu-demo,.ua-live-qc-demo,.ua-live-sw-demo,.ua-live-goods-demo,.rbt-repay-demo,.bd-pause-demo,#lfDuplicateAcceptance';
  var root, content, trigger, shell, timer, opened = false, lastFocus;
  var script = document.currentScript;
  function set(el, name, value) { if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value); }
  function bounds() {
    if (!root || !shell) return;
    var box = shell.getBoundingClientRect(), left = Math.max(0, box.left), top = Math.max(0, box.top);
    var right = Math.min(innerWidth, box.right), bottom = Math.min(innerHeight, box.bottom);
    set(root, 'left', left + 'px'); set(root, 'top', top + 'px');
    set(root, 'width', Math.max(0, right - left) + 'px'); set(root, 'height', Math.max(0, bottom - top) + 'px');
  }
  function close() {
    opened = false; root.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false'); content.parentNode.hidden = true;
    if (lastFocus && lastFocus.isConnected) lastFocus.focus();
  }
  function open() {
    refresh(); opened = true; lastFocus = document.activeElement;
    root.classList.add('is-open'); trigger.setAttribute('aria-expanded', 'true');
    content.parentNode.hidden = false; root.querySelector('[data-demo-close]').focus();
  }
  function mount() {
    shell = document.querySelector('.sa-shell,.ua-mobile-shell,.bd-mobile-shell,.rbt-h5-phone,.mobile-shell,.phone-shell');
    if (!shell) return false;
    var css = document.createElement('link'); css.rel = 'stylesheet';
    css.href = new URL('../css/app-demo-panels.css?v=20261204-panels', script.src).href;
    document.head.appendChild(css);
    root = document.createElement('aside'); root.id = 'lfAppDemoPanels'; root.className = 'lf-app-demos';
    root.innerHTML = '<button type="button" class="lf-app-demos__trigger" aria-expanded="false" aria-controls="lfAppDemoDialog">验收开关</button><section id="lfAppDemoDialog" class="lf-app-demos__dialog" role="dialog" aria-modal="true" aria-labelledby="lfAppDemoTitle" hidden><header><strong id="lfAppDemoTitle">验收开关</strong><button type="button" data-demo-close aria-label="关闭验收开关">×</button></header><div class="lf-app-demos__content"></div></section>';
    shell.appendChild(root); content = root.querySelector('.lf-app-demos__content'); trigger = root.querySelector('.lf-app-demos__trigger');
    trigger.onclick = open; root.querySelector('[data-demo-close]').onclick = close;
    root.addEventListener('click', function (e) { if (e.target === root && opened) close(); });
    root.addEventListener('keydown', function (e) {
      if (!opened) return;
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var items = Array.from(root.querySelectorAll('.lf-app-demos__dialog button,.lf-app-demos__dialog input,.lf-app-demos__dialog select,.lf-app-demos__dialog textarea,.lf-app-demos__dialog a[href]')).filter(function (n) { return !n.disabled && n.getClientRects().length; });
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    content.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && /应用|刷新/.test(b.textContent)) close(); }, true);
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
    var label = '验收开关（' + visible.length + '）';
    if (trigger.textContent !== label) trigger.textContent = label;
    root.hidden = !visible.length; bounds();
  }
  function schedule() { if (!timer) timer = setTimeout(refresh, 50); }
  function init() {
    refresh(); new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true});
    g.addEventListener('resize', bounds); g.addEventListener('scroll', bounds, true);
    if (g.visualViewport) { g.visualViewport.addEventListener('resize', bounds); g.visualViewport.addEventListener('scroll', bounds); }
  }
  g.LfAppDemoPanels = {refresh: refresh, open: open, close: function () { if (root) close(); }};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
