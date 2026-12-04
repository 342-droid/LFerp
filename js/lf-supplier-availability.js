/* 同源演示：新供货准入使用供应商停用状态；历史履约不使用此门槛。 */
(function(g){
  function disabled(meta){
    if(!meta)return false;
    var m=JSON.parse(localStorage.getItem('lferp_supplier_disabled_v1')||'{}');
    var id=meta.supplierId||meta.id, name=meta.supplierName||meta.name;
    return !!((m[id]||{}).disabled||(m[name]||{}).disabled);
  }
  function guard(meta){if(!disabled(meta))return true;var text='该供应商已停用，暂不可新增供货订单';if(g.showToast)g.showToast(text,'error');else if(g.UaSaleability&&g.UaSaleability.showToast)g.UaSaleability.showToast(text);else g.alert(text);return false;}
  g.LfSupplierAvailability={isDisabled:disabled,guard:guard};
})(window);
