(function(g){
  function current(){return g.FybOrg&&g.FybOrg.current();}
  function render(){
    var org=current(),old=document.getElementById('saSupplierDisabledBanner');if(old)old.remove();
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
