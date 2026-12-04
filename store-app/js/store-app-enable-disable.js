(function(g){
  function current(){return g.FybOrg&&g.FybOrg.current();}
  function mountDemo(org){
    var panel=document.getElementById('saSupplierEnableDisableDemo');
    if(!org||org.role!=='supplier'){if(panel)panel.remove();return;}
    if(panel)panel.remove();
    panel=document.createElement('div');panel.id='saSupplierEnableDisableDemo';panel.className='sa-lp-demo';
    panel.innerHTML='<div class="sa-lp-demo__title">供应商启停用验收开关</div><p class="sa-lp-demo__hint" id="saSupplierDemoName"></p><label class="sa-lp-demo__row">实际状态<select id="saSupplierDemoStatus" aria-label="供应商实际状态"><option value="enabled">启用</option><option value="disabled">停用</option></select></label><p class="sa-lp-demo__hint">模拟当前供应商状态，验证新供货限制和历史业务。正式启停用须在 PC 提交申请并审核。</p><button type="button" class="sa-lp-demo__apply" id="saSupplierDemoApply">应用并刷新</button>';
    panel.querySelector('#saSupplierDemoName').textContent=org.name;
    panel.querySelector('#saSupplierDemoStatus').value=g.LfSupplierAvailability&&g.LfSupplierAvailability.isDisabled(org)?'disabled':'enabled';
    panel.querySelector('#saSupplierDemoApply').onclick=function(){
      var off=panel.querySelector('#saSupplierDemoStatus').value==='disabled';
      var map=JSON.parse(localStorage.getItem('lferp_supplier_disabled_v1')||'{}');
      [org.id,org.name].forEach(function(k){if(off)map[k]={id:org.id,name:org.name,disabled:true};else delete map[k];});
      localStorage.setItem('lferp_supplier_disabled_v1',JSON.stringify(map));
      var workflow=JSON.parse(localStorage.getItem('lferp_enable_disable_workflow_v1')||'null');
      if(workflow&&workflow.entities&&workflow.entities['supplier:'+org.id]){workflow.entities['supplier:'+org.id].disabled=off;localStorage.setItem('lferp_enable_disable_workflow_v1',JSON.stringify(workflow));}
      if(off&&g.LfContract&&typeof g.LfContract.deactivateArchive==='function'){
        try{g.LfContract.deactivateArchive({kind:'supplier',id:org.id,name:org.name},'DEMO-SUPPLIER-DISABLE');}catch(e){}
      }
      location.reload();
    };
    (document.querySelector('.sa-shell')||document.body).appendChild(panel);
    if(g.LfAppDemoPanels)g.LfAppDemoPanels.refresh();
  }
  function render(){
    var org=current(),old=document.getElementById('saSupplierDisabledBanner');if(old)old.remove();
    ['sa-store-pause-demo','sa-lp-demo','sa857DemoPanel'].forEach(function(id){var p=document.getElementById(id);if(p)p.hidden=!!(org&&org.role==='supplier');});
    mountDemo(org);
    if(!org||org.role!=='supplier')return;
    var disabled=g.LfSupplierAvailability&&g.LfSupplierAvailability.isDisabled(org),name=document.getElementById('saHomeStoreName');
    if(name){var tag=name.querySelector('.sa-store-disabled-tag');if(tag)tag.remove();if(disabled){tag=document.createElement('span');tag.className='sa-store-disabled-tag';tag.textContent='停用';name.appendChild(tag);}}
    if(!disabled)return;
    var banner=document.createElement('div');banner.id='saSupplierDisabledBanner';banner.className='sa-store-disabled-banner';banner.setAttribute('role','status');
    banner.textContent='本供应商已停用，暂不承接新供货业务。原订单发货、责任内售后、结算、退款查询及合同查看仍可操作。';
    banner.style.cssText='padding:12px 16px;background:#fff7e6;color:#ad6800;font-size:14px;line-height:1.7;';
    var header=document.querySelector('.sa-header,.sa-sup-nav,.sa-ct-nav,.sa-biz-nav');if(header)header.insertAdjacentElement('afterend',banner);else (document.querySelector('.sa-shell')||document.body).prepend(banner);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render);else render();
  g.addEventListener('fyb-org-change',function(){setTimeout(render,0);});g.addEventListener('focus',render);
  g.addEventListener('storage',function(e){if(['lferp_supplier_disabled_v1','lf_contract_proto_v1','lferp_store_disabled_v1'].includes(e.key))location.reload();});
})(window);
