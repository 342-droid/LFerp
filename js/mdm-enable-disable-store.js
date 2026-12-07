/* 启停申请共享模型。仅演示数据，PC / App 同源读取；申请与实际状态独立保存。 */
(function (g) {
  'use strict';
  var KEY = 'lferp_enable_disable_workflow_v1';
  var ENT_KEY = KEY + '__entities';
  var REQ_KEY = KEY + '__requests';
  var META_KEY = KEY + '__meta';
  var REQUEST_SEED_VERSION = 2;
  var labels = {store:'门店', warehouse:'仓库', supplier:'供应商', party:'主体', trader:'贸易商', provider:'服务商', carrier:'承运商', live_room:'直播间'};
  function read(key, fallback) { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  function now() { return new Date().toLocaleString('sv-SE', {timeZone:'Asia/Shanghai'}); }
  function key(e) { return e.kind + ':' + e.id; }
  /* 未手动设置时，演示数据的系统默认门店为 HGH00002（与用户 APP 兜底默认店一致），不允许停用 */
  function defaultStoreId() {
    var def=(g.MdmSystemDefaultStore && g.MdmSystemDefaultStore.readEffectiveDefault)?g.MdmSystemDefaultStore.readEffectiveDefault():(read('mdm_system_default_store_v1',null)||{storeId:'HGH00002'});
    return String((def && def.storeId) || '');
  }
  function load() {
    var legacy = read(KEY, null);
    var entities = read(ENT_KEY, null);
    var requests = read(REQ_KEY, null);
    var meta = read(META_KEY, null) || {};
    if (!entities || !requests) {
      entities = entities || (legacy && legacy.entities) || {};
      requests = requests || (legacy && legacy.requests) || [];
      meta = Object.assign({version:1}, legacy || {}, meta);
      localStorage.setItem(ENT_KEY, JSON.stringify(entities));
      localStorage.setItem(REQ_KEY, JSON.stringify(requests));
      localStorage.setItem(META_KEY, JSON.stringify({version:meta.version||1, requestSeedVersion:meta.requestSeedVersion||0}));
    }
    return {entities:entities, requests:requests, version:meta.version||1, requestSeedVersion:meta.requestSeedVersion||0};
  }
  function persist(s, opts) {
    opts = opts || {};
    if (opts.entities !== false) localStorage.setItem(ENT_KEY, JSON.stringify(s.entities || {}));
    if (opts.requests !== false) localStorage.setItem(REQ_KEY, JSON.stringify(s.requests || []));
    localStorage.setItem(META_KEY, JSON.stringify({version:s.version||1, requestSeedVersion:s.requestSeedVersion||0}));
    /* 兼容旧读取方：整包快照仍写 KEY，但档案 register 可选择不覆盖 requests 分键 */
    localStorage.setItem(KEY, JSON.stringify({entities:read(ENT_KEY, {}), requests:read(REQ_KEY, []), version:s.version||1, requestSeedVersion:s.requestSeedVersion||0}));
    g.dispatchEvent(new CustomEvent('lferp-enable-disable-change'));
  }
  function save(s) { persist(s, {entities:true, requests:true}); }
  function legacyOff(e) {
    if (e.kind === 'store' && e.id === defaultStoreId()) return false;
    var k = e.kind === 'store' ? 'lferp_store_disabled_v1' : e.kind === 'warehouse' ? 'lferp_warehouse_disabled_v1' : 'lferp_supplier_disabled_v1';
    var m = read(k, {}), status = read('mdm_archive_status_v1', {})[key(e)];
    return !!((m[e.id] || m[e.name] || {}).disabled) || ['已禁用','已停用','停用','禁用'].indexOf(status) >= 0;
  }
  function register(rows) {
    var s=load(), dirty=false, computed={};
    rows.forEach(function(e) {
      var k=key(e), old=s.entities[k];
      var next=Object.assign({},e,old || {}, {name:e.name,subjectName:e.subjectName || (old && old.subjectName) || '',attrs:Object.assign({},e.attrs,old && old.attrs)});
      /* 无在途申请时与 legacy 直写（验收开关 / setStoreDisabled）对齐，避免 PC 列表被工作流旧状态刷回 */
      if (!pending(s,k)) next.disabled=legacyOff(next);
      else if (!old && legacyOff(e)) next.disabled=true;
      if (!old || old.name!==next.name || old.subjectName!==next.subjectName || !!old.disabled!==!!next.disabled || JSON.stringify(old.attrs||{})!==JSON.stringify(next.attrs||{})) dirty=true;
      computed[k]=next;
      s.entities[k]=next;
    });
    if (autoReject(s)) dirty=true;
    if (!dirty) return;
    /* 只持久化实体；申请列表始终取磁盘最新，避免覆盖刚审核通过的结果 */
    var latest=load();
    Object.keys(computed).forEach(function(k) {
      var old=latest.entities[k], next=Object.assign({}, computed[k]);
      if (pending(latest,k) && old) next.disabled=old.disabled;
      else if (!pending(latest,k)) next.disabled=legacyOff(next);
      latest.entities[k]=next;
    });
    var rejected=autoReject(latest);
    persist(latest, {entities:true, requests:rejected});
  }
  function entities(s) { return Object.values((s || load()).entities); }
  function related(s,p) { return entities(s).filter(function(e) { return e.kind!=='party' && (e.subjectId===p.id || e.subjectName===p.name); }); }
  function activeDemands(e) {
    var rows=g.RbtDemandData ? g.RbtDemandData.list() : read('rbt_h5_fund_demand_v2', []);
    return rows.filter(function(r) { return (r.storeCode===e.id || r.storeName===e.name || r.storeName===e.subjectName) && ['已完成','已作废','已驳回','已取消'].indexOf(r.status)<0; });
  }
  function precheck(s,e,mode) {
    if (!e) return ['档案不存在，无法完成检查'];
    var a=e.attrs || {}, blocks=[];
    if (a['data-check-failed']==='1') blocks.push('检查失败或结果未知，请稍后重试');
    if (mode==='enable') {
      var p=entities(s).find(function(x){return x.kind==='party' && (x.id===e.subjectId || x.name===e.subjectName);});
      if(p && p.disabled) blocks.push('所属主体已停用，请先申请启用主体');
      if(e.kind==='store' || e.kind==='supplier') {
        var binding=read(e.kind==='store'?'mdm_store_warehouse_bindings_v1':'mdm_supplier_inbound_warehouse_bindings_v1',{})[e.id];
        var whId=typeof binding==='string'?binding:(binding||{}).warehouseId;
        if(whId){var bound=entities(s).find(function(x){return x.kind==='warehouse'&&(whId.split('/').map(function(p){return p.trim();}).includes(x.id)||whId.split('/').map(function(p){return p.trim();}).includes(x.name));});whId=bound?bound.id:whId;}
        whId=whId || a['data-warehouse-id'];
        var w=whId && s.entities['warehouse:'+whId];
        if(whId && (!w || w.disabled)) blocks.push('所需关联仓库不可用，请先启用仓库或调整绑定');
        if(a['data-enable-invalid']==='1') blocks.push('主体、仓库、结算配置或必要资质未通过启用检查');
      }
      return blocks;
    }
    if(e.kind==='party') related(s,e).filter(function(x){return !x.disabled;}).forEach(function(x){blocks.push((labels[x.kind]||x.kind)+'「'+x.name+'」（'+x.id+'）仍为启用状态'+(['trader','provider'].includes(x.kind)?'，本期无停用入口':''));});
    if(e.kind==='store') {
      if(defaultStoreId()===e.id) blocks.push('系统默认门店不允许停用，请先更换默认门店');
      activeDemands(e).forEach(function(r){blocks.push('RBF 需求单 '+r.code+'：'+r.status+'，须先完成或关闭相关业务');});
      if(Number(a['data-rbf-active']||0)>0) blocks.push('存在进行中的 RBF 需求单／履行／付款业务');
    }
    if(e.kind==='warehouse') {
      var tr=document.createElement('tr');
      Object.keys(a).forEach(function(k){if(k.indexOf('data-')===0)tr.setAttribute(k,a[k]);});
      tr.setAttribute('data-disable-blocks',a['data-disable-blocks'] || '');
      tr.setAttribute('data-disable-warns',a['data-disable-warns'] || '');
      if(g.MdmArchiveEnableDisable) blocks=blocks.concat(g.MdmArchiveEnableDisable.buildWarehousePrecheck(tr).hardBlocks.map(function(x){return x.message;}));
      else blocks.push('仓库预检服务未就绪');
      var bindings=read('mdm_store_warehouse_bindings_v1',{});
      Object.keys(bindings).forEach(function(id){
        var b=bindings[id], refs=typeof b==='string'?b:JSON.stringify(b), st=s.entities['store:'+id];
        if(refs.indexOf(e.id)>=0 && (!st || !st.disabled))blocks.push('启用门店 '+id+' 仍引用本仓库');
      });
      var suppliers=read('mdm_supplier_inbound_warehouse_bindings_v1',{});
      Object.keys(suppliers).forEach(function(id){if(JSON.stringify(suppliers[id]).indexOf(e.id)>=0 || JSON.stringify(suppliers[id]).indexOf(e.name)>=0)blocks.push('供应商入库仓配置 '+id.replace(/^(id|name):/,'')+' 仍引用本仓，请先改绑或解除');});
      entities(s).filter(function(x){return x.kind!=='party' && !x.disabled && x.attrs && x.attrs['data-warehouse-id']===e.id;}).forEach(function(x){blocks.push((labels[x.kind]||x.kind)+'「'+x.name+'」仍有效引用本仓库');});
      var bd=read('mdm_bd_warehouse_bindings_v1',{});
      if(JSON.stringify(bd).indexOf(e.id)>=0)blocks.push('仍存在 BD 仓库绑定配置，请先解除或改绑');
    }
    return Array.from(new Set(blocks));
  }
  function autoReject(s) {
    var changed=false;
    s.requests.forEach(function(r){
      var e=s.entities[r.entityKey];
      if(r.review!=='pending' || r.mode!=='disable' || !e || e.kind!=='party')return;
      var active=related(s,e).filter(function(x){return !x.disabled;});
      if(active.length){r.review='rejected';r.execution='none';r.reviewer='系统';r.reviewedAt=now();r.note='关联档案重新启用或新增启用档案，申请自动驳回：'+active.map(function(x){return x.name+'（'+x.id+'）';}).join('、');r.logs.push({at:now(),text:r.note});changed=true;}
    });
    return changed;
  }
  /* 演示种子申请没有提交时的合同快照：合同服务就绪后补一份，避免「申请时状态」被当成新增关联 */
  function backfillSeedContractPlans(s) {
    if(!g.LfContract || !g.LfContract.previewArchiveChange)return false;
    var changed=false;
    s.requests.forEach(function(r){
      if(!/^ED-DEMO-/.test(r.id) || r.review!=='pending' || r.contractPlanAt || (r.contractPlan && r.contractPlan.length))return;
      var e=s.entities[r.entityKey];
      if(!e || ['store','supplier'].indexOf(e.kind)<0)return;
      try{r.contractPlan=contractPlan(e,r.mode);r.contractPlanAt=r.createdAt;changed=true;}catch(ignore){}
    });
    return changed;
  }
  /* 历史数据若残留「默认门店已停用」，恢复为启用（默认门店不允许停用） */
  function healDefaultStore(s) {
    var e=s.entities['store:'+defaultStoreId()];
    if(!e || !e.disabled)return false;
    e.disabled=false;
    return true;
  }
  /* 停用后不可再启用：清理历史残留的启用申请（只保留停用申请记录） */
  function purgeEnableRequests(s) {
    var kept=[], changed=false;
    s.requests.forEach(function(r){
      if(r.mode!=='enable'){kept.push(r);return;}
      changed=true;
      /* 删除前把仍处于停用的实际状态写回 legacy，避免无在途申请时被重算为启用 */
      var e=s.entities[r.entityKey];
      if(e && e.disabled){try{syncLegacy(e);}catch(ignore){}}
    });
    s.requests=kept;
    return changed;
  }
  /* 主体没有合同内容：清掉历史申请中残留的主体合同快照，避免仍展示合同信息 */
  function purgePartyContracts(s) {
    var changed=false;
    s.requests.forEach(function(r){
      if(r.kind!=='party')return;
      if((r.contractPlan&&r.contractPlan.length)||(r.reviewedContractPlan&&r.reviewedContractPlan.length)||(r.contracts&&r.contracts.length)||r.contractError){
        r.contractPlan=[];r.reviewedContractPlan=[];r.contracts=[];r.contractError='';changed=true;
      }
    });
    return changed;
  }
  function refresh() {var s=load(); var a=autoReject(s), b=backfillSeedContractPlans(s), c=healDefaultStore(s), d=purgeEnableRequests(s), f=purgePartyContracts(s); if(a||b||c||d||f)save(s);return s;}
  function pending(s,k) {return s.requests.find(function(r){return r.entityKey===k && (r.review==='pending' || r.execution==='running' || r.execution==='failed');});}
  /* 主体没有合同内容：合同清单只按门店、供应商关联合同计算 */
  function contractPlan(e,mode){
    if(!e || ['store','supplier'].indexOf(e.kind)<0)return [];
    if(!g.LfContract || !g.LfContract.previewArchiveChange)throw Error('合同状态读取失败，请稍后重试');
    return g.LfContract.previewArchiveChange(e,mode);
  }
  function contractRevision(plan){return JSON.stringify(plan.map(function(c){return [c.id,c.beforeStatus,c.beforeLabel,c.action,c.abolishTaskId,c.abolishStatus];}));}
  function submit(k,mode,reason) {
    /* 业务伙伴停用后不可再启用：启用申请入口已删除，提交层同样拦截 */
    if(mode==='enable')throw Error('已停用的档案不可再启用');
    var s=refresh(), e=s.entities[k];
    if(pending(s,k))throw Error('存在待审核或待处理申请，请先查看申请详情');
    if(!reason.trim())throw Error('请填写申请原因');
    if(!e || e.disabled!==(mode==='enable'))throw Error('对象状态已变化，请刷新后重试');
    var blocks=precheck(s,e,mode); if(blocks.length)throw Error(blocks.join('；'));
    var r={id:'ED'+Date.now()+Math.random().toString(36).slice(2,5),entityKey:k,kind:e.kind,name:e.name,entityId:e.id,mode:mode,reason:reason,applicant:'运营人员',createdAt:now(),assigned:e.kind==='party'?'主体审核员':'档案审核员',review:'pending',execution:'none',contracts:[],snapshot:{disabled:e.disabled,blocks:blocks.slice()},logs:[{at:now(),text:'运营人员提交'+(mode==='enable'?'启用':'停用')+'申请，对象状态保持不变'}]};
    r.contractPlan=contractPlan(e,mode);r.contractPlanAt=now();
    s.requests.unshift(r);save(s);return r;
  }
  function syncLegacy(e) {
    var m=read('mdm_archive_status_v1',{});m[key(e)]=e.disabled?'停用':'启用';localStorage.setItem('mdm_archive_status_v1',JSON.stringify(m));
    var api=g.MdmArchiveEnableDisable;
    if(e.kind==='store' && api)api.setStoreDisabled({id:e.id,name:e.name,disabled:e.disabled});
    else if(e.kind==='warehouse' && api)api.setWarehouseDisabled({id:e.id,name:e.name,disabled:e.disabled});
    else if(e.kind==='supplier'){
      var map=read('lferp_supplier_disabled_v1',{});
      [e.id,e.name].forEach(function(k){if(e.disabled)map[k]={id:e.id,name:e.name,disabled:true};else delete map[k];});
      localStorage.setItem('lferp_supplier_disabled_v1',JSON.stringify(map));
    }
  }
  function run(s,r) {
    var e=s.entities[r.entityKey], blocks=precheck(s,e,r.mode);
    if(!e || e.disabled!==(r.mode==='enable'))blocks.push('对象实际状态已变化');
    if(e && (e.attrs||{})['data-sync-failed']==='1')blocks.push('档案与仓储状态同步失败');
    r.checkedAt=now();r.latestBlocks=blocks;
    if(blocks.length){r.execution='failed';r.logs.push({at:now(),text:'执行失败：'+blocks.join('；')});return;}
    r.execution='running';
    var previous=e.disabled;
    var stateKeys=['mdm_archive_status_v1','lferp_store_disabled_v1','lferp_warehouse_disabled_v1','lferp_supplier_disabled_v1'];
    var prior=stateKeys.map(function(k){return localStorage.getItem(k);});
    try {
      e.disabled=r.mode==='disable';syncLegacy(e);
      r.execution='success';r.executedAt=now();r.logs.push({at:now(),text:'执行成功，实际状态变更为'+(e.disabled?'停用':'启用')});
    }catch(err){
      e.disabled=previous;
      stateKeys.forEach(function(k,i){try{if(prior[i]===null)localStorage.removeItem(k);else localStorage.setItem(k,prior[i]);}catch(ignore){}});
      r.execution='failed';r.latestBlocks=['状态保存或同步失败：'+err.message];r.logs.push({at:now(),text:r.latestBlocks[0]});return;
    }
    if(e.disabled && ['store','supplier'].includes(e.kind)){
      try{
        if(!g.LfContract || !g.LfContract.deactivateArchive)throw Error('合同服务未就绪');
        r.contracts=g.LfContract.deactivateArchive(e,r.id);r.contractError='';
        r.contracts.forEach(function(c){if(c.action==='cancel'||c.action==='abolish')r.logs.push({at:now(),text:'合同 '+c.id+'：'+c.beforeLabel+' → '+c.statusLabel+'（'+c.actionLabel+'）'});});
      }
      catch(err){r.contractError=err.message;r.logs.push({at:now(),text:'营业状态已生效，合同处理失败：'+err.message});}
    }
    autoReject(s);
    if(g.MdmOperationLog)g.MdmOperationLog.record(e.kind,e.id,r.mode==='disable'?'停用':'启用',{'状态':previous?'停用':'启用'},{'状态':e.disabled?'停用':'启用','申请单号':r.id,'原因':r.reason});
  }
  function review(id,decision,note,actor,expectedContractRevision) {
    var s=refresh(),r=s.requests.find(function(x){return x.id===id;});
    if(!r || r.review!=='pending')throw Error('申请已处理，请刷新');
    if(actor!==r.assigned)throw Error('该申请须由'+r.assigned+'审核');
    if(decision==='reject' && !note.trim())throw Error('请填写驳回原因');
    if(decision==='approve'){
      var plan=contractPlan(s.entities[r.entityKey],r.mode);
      if(expectedContractRevision!=null && expectedContractRevision!==contractRevision(plan))throw Error('合同状态或关联范围已变化，请重新打开审核详情核对后再通过');
      if(plan.some(function(c){return c.action==='verify';}))throw Error('存在状态未核实的合同，请先核实合同状态');
      r.reviewedContractPlan=plan;r.contractReviewedAt=now();
      r.logs.push({at:now(),text:actor+'核对合同变更清单：'+plan.length+' 项'});
    }
    r.review=decision==='approve'?'approved':'rejected';r.note=note;r.reviewer=actor;r.reviewedAt=now();
    r.logs.push({at:now(),text:actor+(decision==='approve'?'审核通过':'审核驳回')+(note?'：'+note:'')});
    if(decision==='approve')run(s,r);
    /* 申请写入独立分键；实体取当前计算结果，避免被档案页旧快照带回 */
    var latest=load(), idx=latest.requests.findIndex(function(x){return x.id===id;});
    if(idx<0){latest.requests.unshift(r);idx=0;}
    latest.requests[idx]=r;
    if(s.entities[r.entityKey]) latest.entities[r.entityKey]=s.entities[r.entityKey];
    autoReject(latest);
    save(latest);return r;
  }
  function retry(id,actor,close) {
    var s=refresh(),r=s.requests.find(function(x){return x.id===id;});
    if(!r || actor!==r.assigned || r.review!=='approved')throw Error('无权处理该申请');
    if(close && r.execution==='failed'){r.execution='closed';r.logs.push({at:now(),text:actor+'结束失败申请，实际状态保持不变'});}
    else if(r.execution==='failed')run(s,r);
    else if(r.contractError){r.contracts=g.LfContract.deactivateArchive(s.entities[r.entityKey],r.id);r.contractError='';r.logs.push({at:now(),text:'合同处理重试完成'});}
    save(s);return r;
  }
  function patch(k,attrs){var s=load();if(!s.entities[k])throw Error('档案不存在');s.entities[k].attrs=Object.assign({},s.entities[k].attrs,attrs);save(s);}
  function seedRequests() {
    var demos=(g.MdmEnableDisableRequestSeed||[]).slice();
    if(!demos.length)return;
    var s=load();
    if((s.requestSeedVersion||0)>=REQUEST_SEED_VERSION)return;
    var have={};s.requests.forEach(function(r){have[r.id]=true;});
    demos.forEach(function(r){
      if(have[r.id])return;
      s.requests.push(JSON.parse(JSON.stringify(r)));
      var e=s.entities[r.entityKey];
      if(!e)return;
      /* 示例申请与对象实际状态对齐，避免一点“通过”就因状态不一致执行失败 */
      if(r.review==='pending') e.disabled=r.mode==='enable';
      else if(r.review==='approved' && r.execution==='success') e.disabled=r.mode==='disable';
    });
    s.requests.sort(function(a,b){return String(b.createdAt||'').localeCompare(String(a.createdAt||''));});
    s.requestSeedVersion=REQUEST_SEED_VERSION;
    save(s);
  }
  g.MdmEnableDisable={KEY:KEY,labels:labels,key:key,load:refresh,register:register,entities:entities,related:related,precheck:precheck,pending:pending,submit:submit,review:review,retry:retry,patch:patch,syncLegacy:syncLegacy,contractPlan:contractPlan,contractRevision:contractRevision};
  var seeds=(g.MdmEnableDisableSeed||[]).slice();
  ['trader','provider'].forEach(function(kind){var api=g[kind==='trader'?'MdmTraderArchiveStore':'MdmProviderArchiveStore'];if(api)api.list().forEach(function(x){seeds.push({kind:kind,id:x.id,name:x.name,subjectId:x.subjectId,subjectName:x.subjectName,disabled:false,attrs:{}});});});
  register(seeds);
  seedRequests();
  g.addEventListener('storage',function(ev){if([KEY,ENT_KEY,REQ_KEY,META_KEY].indexOf(ev.key)>=0)refresh();});
})(window);
