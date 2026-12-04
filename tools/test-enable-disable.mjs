import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root = new URL('../', import.meta.url);
const source = name => fs.readFile(new URL(name, root), 'utf8');
const memory = new Map();
const storage = { getItem: k => memory.get(k) || null, setItem: (k,v) => memory.set(k,String(v)), removeItem: k => memory.delete(k) };
const context = {
  console, Date, URL, URLSearchParams, setTimeout, clearTimeout,
  localStorage: storage, sessionStorage: storage, navigator: {},
  document: {
    readyState: 'loading', addEventListener() {}, body: { getAttribute() { return null; } },
    createElement() { const attrs={}; return {setAttribute:(k,v)=>attrs[k]=String(v),getAttribute:k=>attrs[k]||null,hasAttribute:k=>k in attrs}; }
  },
  location: {origin:'http://localhost:8765',pathname:'/MDM/mdm_audit_enable_disable.html',href:'http://localhost:8765/MDM/mdm_audit_enable_disable.html'},
  CustomEvent: function(name,options) {this.type=name;this.detail=options?.detail;},
  addEventListener() {}, dispatchEvent() {}, alert() {}
};
context.window=context;
vm.createContext(context);
for(const file of ['js/contract-bodies.js','js/basic-settings-contract.js','js/mdm-archive-enable-disable.js','js/mdm-trader-archive-store.js','js/mdm-provider-archive-store.js','RBT/rbt-demand-data.js','js/mdm-enable-disable-seed.js','js/mdm-enable-disable-store.js','js/lf-supplier-availability.js']) {
  vm.runInContext(await source(file),context,{filename:file});
}
const api=context.MdmEnableDisable;
const report=[];
function test(name,run) { try {run();report.push({name,ok:true});} catch(error) {report.push({name,error:error.message});} }
function get(id) {return api.load().requests.find(r=>r.id===id);}
let storeRequest;
test('停用提交保持实际状态，重复和反向申请均阻断',()=>{
  storeRequest=api.submit('store:HGH00002','disable','经营调整');
  assert.equal(api.load().entities['store:HGH00002'].disabled,false);
  assert.throws(()=>api.submit('store:HGH00002','disable','重复'),/待审核/);
  assert.throws(()=>api.submit('store:HGH00002','enable','反向'),/待审核/);
});
test('对应人员审核，驳回原因必填',()=>{
  assert.throws(()=>api.review(storeRequest.id,'approve','','主体审核员'),/档案审核员/);
  assert.throws(()=>api.review(storeRequest.id,'reject','','档案审核员'),/驳回原因/);
});
test('待审核申请已记录合同当前状态及拟撤销内容，预览不执行合同变更',()=>{
  const r=get(storeRequest.id), plan=r.contractPlan;
  assert(plan.some(c=>c.id==='CT20261027001'&&c.beforeStatus==='sign_progress'&&c.action==='cancel'&&c.targetStatus==='cancelled'));
  assert.equal(context.LfContract.findTask('CT20261027001').status,'sign_progress');
  const before=storage.getItem('lf_contract_proto_v1');
  api.contractPlan(api.load().entities[storeRequest.entityKey],'disable');
  assert.equal(storage.getItem('lf_contract_proto_v1'),before);
});
test('审核通过复检新增 RBF：执行失败保留原状态，清理后重试成功',()=>{
  api.patch(storeRequest.entityKey,{'data-rbf-active':'1'});
  api.review(storeRequest.id,'approve','','档案审核员');
  assert.equal(get(storeRequest.id).execution,'failed');
  assert.equal(api.load().entities[storeRequest.entityKey].disabled,false);
  api.patch(storeRequest.entityKey,{'data-rbf-active':'0'});
  api.retry(storeRequest.id,'档案审核员');
  assert.equal(get(storeRequest.id).execution,'success');
  assert.equal(api.load().entities[storeRequest.entityKey].disabled,true);
  assert(get(storeRequest.id).contracts.some(c=>c.status==='cancelled'));
  assert(get(storeRequest.id).contracts.some(c=>c.beforeStatus==='sign_progress'&&c.action==='cancel'));
  assert(get(storeRequest.id).reviewedContractPlan.some(c=>c.action==='cancel'));
});
test('默认店及进行中的 RBF 需求均硬阻断',()=>{
  storage.setItem('mdm_system_default_store_v1',JSON.stringify({storeId:'HGH00001'}));
  assert(api.precheck(api.load(),api.load().entities['store:HGH00001'],'disable').some(x=>x.includes('默认门店')));
  storage.removeItem('mdm_system_default_store_v1');
  const demands=context.RbtDemandData.list();
  context.RbtDemandData.save(demands.concat({code:'RBF-ED-TEST',storeCode:'SHA00001',storeName:'测试RBF门店',status:'待接单'}));
  assert(api.precheck(api.load(),api.load().entities['store:SHA00001'],'disable').some(x=>x.includes('RBF')));
  context.RbtDemandData.save(demands);
});
test('已签合同发起作废并关联解除协议，重复处理不重复创建',()=>{
  const r=api.submit('store:HGH00001','disable','合同处置测试');
  assert(r.contractPlan.some(c=>c.beforeStatus==='sign_completed'&&c.action==='abolish'&&c.targetStatus==='voiding'));
  api.review(r.id,'approve','','档案审核员');
  assert(get(r.id).contracts.some(c=>c.status==='voiding'&&c.abolishTaskId));
  const before=JSON.parse(storage.getItem('lf_contract_proto_v1')).tasks.filter(t=>t.kind==='abolish').length;
  context.LfContract.deactivateArchive(api.load().entities[r.entityKey],'重复处置');
  assert.equal(JSON.parse(storage.getItem('lf_contract_proto_v1')).tasks.filter(t=>t.kind==='abolish').length,before);
});
test('仓库提交后新增库存及同步失败均执行失败，不假报停用',()=>{
  const r=api.submit('warehouse:WH005','disable','仓库测试');
  api.patch(r.entityKey,{'data-disable-warns':'stock:5'});api.review(r.id,'approve','','档案审核员');
  assert.equal(get(r.id).execution,'failed');assert(get(r.id).latestBlocks.some(x=>x.includes('5')));
  assert.equal(api.load().entities[r.entityKey].disabled,false);
  api.patch(r.entityKey,{'data-disable-warns':'stock:0','data-sync-failed':'1'});api.retry(r.id,'档案审核员');
  assert.equal(get(r.id).execution,'failed');assert(get(r.id).latestBlocks.some(x=>x.includes('同步失败')));
  api.patch(r.entityKey,{'data-sync-failed':'0'});api.retry(r.id,'档案审核员');assert.equal(get(r.id).execution,'success');
});
test('仓库检查未知、负库存和有效入库配置均阻断',()=>{
  const e=api.load().entities['warehouse:WH005'];
  api.patch(api.key(e),{'data-check-failed':'1'});assert(api.precheck(api.load(),api.load().entities[api.key(e)],'disable').some(x=>x.includes('检查')));
  api.patch(api.key(e),{'data-check-failed':'0','data-disable-warns':'stock:-2'});assert(api.precheck(api.load(),api.load().entities[api.key(e)],'disable').some(x=>x.includes('-2')));
  api.patch(api.key(e),{'data-disable-warns':'stock:0'});
  storage.setItem('mdm_supplier_inbound_warehouse_bindings_v1',JSON.stringify({'id:SUP20188302':'WH005'}));
  assert(api.precheck(api.load(),api.load().entities[api.key(e)],'disable').some(x=>x.includes('入库仓配置')));storage.removeItem('mdm_supplier_inbound_warehouse_bindings_v1');
});
test('贸易商和服务商启用状态阻断主体停用',()=>{
  const s=api.load();assert(api.precheck(s,s.entities['party:TRD-SUB-001'],'disable').some(x=>x.includes('贸易商')&&x.includes('无停用入口')));
  assert(api.precheck(s,s.entities['party:PRV-SUB-001'],'disable').some(x=>x.includes('服务商')));
});
test('关联档案审核启用成功后，主体待审停用自动驳回',()=>{
  api.register([{kind:'party',id:'QA-P',name:'联动主体',disabled:false,attrs:{}},{kind:'supplier',id:'QA-S',name:'联动供应商',subjectId:'QA-P',subjectName:'联动主体',disabled:true,attrs:{}}]);
  const p=api.submit('party:QA-P','disable','主体测试'),c=api.submit('supplier:QA-S','enable','恢复');
  assert.equal(api.load().entities['supplier:QA-S'].disabled,true);
  api.review(c.id,'approve','','档案审核员');assert.equal(get(p.id).review,'rejected');assert.equal(get(p.id).reviewer,'系统');
});
test('主体停用阻断下属启用；主体启用也审核且不级联恢复档案',()=>{
  api.register([{kind:'party',id:'QA-P2',name:'停用主体',disabled:true,attrs:{}},{kind:'supplier',id:'QA-S2',name:'停用供应商',subjectId:'QA-P2',subjectName:'停用主体',disabled:true,attrs:{}}]);
  assert.throws(()=>api.submit('supplier:QA-S2','enable','恢复'),/所属主体/);
  const p=api.submit('party:QA-P2','enable','恢复');assert.equal(api.load().entities['party:QA-P2'].disabled,true);
  api.review(p.id,'approve','','主体审核员');assert.equal(api.load().entities['party:QA-P2'].disabled,false);assert.equal(api.load().entities['supplier:QA-S2'].disabled,true);
});
test('供应商停用拦截新供货，启用审核后解除',()=>{
  const r=api.submit('supplier:sup-ss','disable','经营调整');api.review(r.id,'approve','','档案审核员');
  assert(context.LfSupplierAvailability.isDisabled({id:'sup-ss'}));
  const e=api.submit('supplier:sup-ss','enable','恢复经营');assert(context.LfSupplierAvailability.isDisabled({id:'sup-ss'}));
  api.review(e.id,'approve','','档案审核员');assert(!context.LfSupplierAvailability.isDisabled({id:'sup-ss'}));
});
test('驳回保留原状态且可重新申请，已处理审核不能重复操作',()=>{
  const r=api.submit('supplier:sup-mq','disable','经营调整');api.review(r.id,'reject','材料不全','档案审核员');
  assert.equal(api.load().entities[r.entityKey].disabled,false);assert.throws(()=>api.review(r.id,'approve','','档案审核员'),/已处理/);
  assert(api.submit(r.entityKey,'disable','补充后重提').id);
});
test('解除协议签完才将原已签合同改为已作废',()=>{
  const data=JSON.parse(storage.getItem('lf_contract_proto_v1'));
  const task=data.tasks.find(t=>t.kind==='abolish'&&t.archiveRequestId);
  assert(task);assert.equal(data.tasks.find(t=>t.id===task.originalTaskId).status,'voiding');
  context.LfContract.markTemplateSigned(task.id,'DOC-ABOLISH');
  const after=JSON.parse(storage.getItem('lf_contract_proto_v1'));
  assert.equal(after.tasks.find(t=>t.id===task.originalTaskId).status,'voided');
});
test('审核页面打开后合同签署完成：旧清单不能通过，重新核对按作废处理',()=>{
  api.register([{kind:'supplier',id:'QA-CONTRACT',name:'合同变更核对供应商',disabled:false,attrs:{}}]);
  const db=JSON.parse(storage.getItem('lf_contract_proto_v1'));
  db.parties.push({id:'P-QA-CONTRACT',name:'合同变更核对供应商',type:'supplier'});
  db.tasks.push({id:'CT-QA-CHANGE',name:'状态变化合同',scene:'supplier',partyId:'P-QA-CONTRACT',templateId:'TPL003',status:'sign_progress',createdAt:'2026-12-03 09:00',deadline:'2030-01-01 09:00',signedDocIds:[]});
  storage.setItem('lf_contract_proto_v1',JSON.stringify(db));
  const r=api.submit('supplier:QA-CONTRACT','disable','合同核对');
  const revision=api.contractRevision(api.contractPlan(api.load().entities[r.entityKey],'disable'));
  const next=JSON.parse(storage.getItem('lf_contract_proto_v1'));next.tasks.find(t=>t.id==='CT-QA-CHANGE').status='sign_completed';storage.setItem('lf_contract_proto_v1',JSON.stringify(next));
  assert.throws(()=>api.review(r.id,'approve','','档案审核员',revision),/合同状态或关联范围已变化/);
  assert.equal(get(r.id).review,'pending');assert.equal(api.load().entities[r.entityKey].disabled,false);
  const fresh=api.contractPlan(api.load().entities[r.entityKey],'disable');
  api.review(r.id,'approve','','档案审核员',api.contractRevision(fresh));
  assert.equal(get(r.id).contractPlan[0].action,'cancel');assert.equal(get(r.id).reviewedContractPlan[0].action,'abolish');assert.equal(get(r.id).contracts[0].status,'voiding');
});
test('未核实的合同状态不能审核通过，启用预览不自动恢复旧合同',()=>{
  const db=JSON.parse(storage.getItem('lf_contract_proto_v1'));
  db.parties.push({id:'P-QA-UNKNOWN',name:'未知合同状态供应商',type:'supplier'});
  db.tasks.push({id:'CT-QA-UNKNOWN',name:'状态未知合同',scene:'supplier',partyId:'P-QA-UNKNOWN',templateId:'TPL003',status:'result_unknown',createdAt:'2026-12-03 09:00',signedDocIds:[]});
  storage.setItem('lf_contract_proto_v1',JSON.stringify(db));
  api.register([{kind:'supplier',id:'QA-CONTRACT-UNKNOWN',name:'未知合同状态供应商',disabled:false,attrs:{}}]);
  const r=api.submit('supplier:QA-CONTRACT-UNKNOWN','disable','状态未知');
  assert(r.contractPlan.some(c=>c.action==='verify'));
  assert.throws(()=>api.review(r.id,'approve','','档案审核员',api.contractRevision(r.contractPlan)),/未核实/);
  const plan=api.contractPlan(api.load().entities['store:HGH00001'],'enable');
  assert(plan.length>0&&plan.every(c=>c.action==='keep'&&c.targetStatus===c.beforeStatus));
});
test('合并后保留 main 的 RBF 双合同生成及签署完成能力',()=>{
  const contract=context.LfContract;
  const made=contract.generateDemandSignTasks({code:'RBF-ED-MERGE',storeName:'合并验证门店',traderName:'合并验证贸易商'});
  assert.equal(made.length,2);
  assert.equal(new Set(made.map(t=>t.partyId)).size,2);
  assert(made.some(t=>t.name.includes('销售合同')));
  assert(made.some(t=>t.name.includes('采购合同')));
  contract.completeDemandSignTasks('RBF-ED-MERGE');
  assert(made.every(t=>t.status==='sign_completed'));
});
await fs.mkdir(new URL('outputs/enable-disable-20261203/',root),{recursive:true});
await fs.writeFile(new URL('outputs/enable-disable-20261203/state-flow-checks.json',root),JSON.stringify(report,null,2));
console.log(report);
assert.equal(report.filter(r=>!r.ok).length,0,'启停用状态流程验证失败');
export {report};
