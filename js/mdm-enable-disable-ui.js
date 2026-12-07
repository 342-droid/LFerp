(function(g){
  'use strict';
  var api=g.MdmEnableDisable, page=location.pathname.split('/').pop().replace(/\.html$/,''), audit=page==='mdm_audit_enable_disable';
  var kind=page==='mdm_party_all'?'party':({mdm_archive_store:'store',mdm_archive_supplier:'supplier',mdm_archive_warehouse:'warehouse',mdm_archive_trader:'trader',mdm_archive_provider:'provider'})[page];
  var activeId='', pageIndex=1;
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function say(msg){if(g.showToast)g.showToast(msg,'success');}
  function verb(r){return r.mode==='enable'?'启用':'停用';}
  function status(r){return r.review==='pending'?'待审核':r.review==='rejected'?'已驳回':r.execution==='success'?'已生效':r.execution==='failed'?'执行失败':r.execution==='closed'?'已结束':'审核通过待执行';}
  function link(id){return 'mdm_audit_enable_disable.html?request='+encodeURIComponent(id);}
  function modal(title,body,buttons){
    var old=document.getElementById('edModal');if(old)old.remove();
    var m=document.createElement('div');m.id='edModal';m.className='ed-mask';
    m.innerHTML='<section class="ed-dialog" role="dialog" aria-modal="true" aria-labelledby="edTitle"><header><h2 id="edTitle">'+esc(title)+'</h2><button class="ed-close" aria-label="关闭">×</button></header><div class="ed-body">'+body+'<div id="edError" class="ed-error" role="alert"></div></div><footer>'+buttons+'</footer></section>';
    document.body.appendChild(m);m.querySelector('.ed-close').onclick=function(){m.remove();activeId='';};
    m.querySelectorAll('[data-close]').forEach(function(b){b.onclick=function(){m.remove();activeId='';};});
    m.querySelector('.ed-close').focus();return m;
  }
  function errors(err){var el=document.getElementById('edError');if(el)el.textContent=err.message||err;}
  function list(items){return '<ul>'+items.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul>';}
  function impacts(e,mode){
    if(mode==='enable')return e.kind==='party'?['启用主体后，关联档案仍保持停用，需分别申请启用','已关闭订单和已撤销、作废合同不会自动恢复']:e.kind==='warehouse'?['恢复本仓作业能力，不自动启用关联门店']:['恢复新业务，仍受当前商品、仓库及合同规则约束','不自动恢复已关闭订单、已撤销或作废的合同；门店不自动切回已转走用户'];
    if(e.kind==='store')return ['停止新零售、代采、直播及扫码进店；工作台不可开直播和进货','已付订单继续履约，核销、合法售后、充值和提现保留','待支付自提单在执行成功后关闭；已发起支付的成功订单继续履约','关联仓库不自动停用；未签完合同撤销，已签完合同发起作废'];
    if(e.kind==='supplier')return ['停止承接新供货业务，历史订单仍可发货和处理责任内售后','结算、退款和合同查看保留；未签完合同撤销，已签完合同发起作废'];
    if(e.kind==='party')return ['主体停用后不能新建或启用关联档案','待审核期间任一关联档案重新启用或新增启用档案，本申请自动驳回'];
    return ['执行前重新检查全部库存、引用、作业与义务；等待审核期间仍可产生业务','停用后本仓禁止出入库、调拨、波次等库存变更，历史数据只读','不自动停用门店；档案和仓储同步失败将在审核详情记录'];
  }
  function request(k){
    var s=api.load(),e=s.entities[k],p=api.pending(s,k);if(!e)return;
    /* 停用后不可再启用：已停用对象不再发起启用申请 */
    if(e.disabled){if(g.showToast)g.showToast('已停用的档案不可再启用','warning');return;}
    if(p){if(g.showToast)g.showToast('已有'+verb(p)+'申请（'+status(p)+'），请到审核中心查看','warning');return;}
    var mode=e.disabled?'enable':'disable',v=mode==='enable'?'启用':'停用',blocks=api.precheck(s,e,mode);
    var body='<p>'+esc(api.labels[e.kind]+'「'+e.name+'」（'+e.id+'）')+'</p>';
    if(blocks.length){modal('无法申请'+v,body+'<div class="ed-alert ed-alert--error">'+list(blocks)+'</div>','<button class="btn btn-secondary" data-close>关闭</button>');return;}
    body+='<div class="ed-alert">提交后实际状态保持“'+(e.disabled?'停用':'启用')+'”，由'+esc(e.kind==='party'?'主体审核员':'档案审核员')+'审核。审核通过并执行成功后生效。</div>'+list(impacts(e,mode));
    body+='<label for="edReason">'+v+'原因 <span style="color:#cf1322">*</span></label><textarea id="edReason" maxlength="500" placeholder="请填写申请原因"></textarea><label><input id="edAck" type="checkbox"> 我已知晓'+v+'影响</label>';
    var m=modal(v+'申请',body,'<button class="btn btn-secondary" data-close>取消</button><button class="btn btn-primary" id="edSubmit">提交申请</button>');
    m.querySelector('#edSubmit').onclick=function(){try{
      if(!m.querySelector('#edAck').checked)throw Error('请确认已知晓影响');
      api.submit(k,mode,m.querySelector('#edReason').value.trim());m.remove();applyRows();say('已提交'+v+'申请，请到审核中心查看；当前实际状态保持不变');
    }catch(err){errors(err);}};
  }
  function assignedActor(){var el=document.getElementById('edActor');return el?el.value:'运营人员';}
  function contractStatus(code){return ({sign_progress:'签署中',sign_completed:'已完成',overdue:'已逾期',cancelled:'已撤销',terminated:'已终止',voiding:'作废中',voided:'已作废',draft:'待签准备',wait_auth:'待对方授权'})[code]||code||'未留存';}
  function contractLink(id,label){return '<a href="../SCM/basic_settings_contract_task_detail.html?id='+encodeURIComponent(id)+'">'+esc(label||id)+'</a>';}
  function contractRows(e,r){
    /* 主体没有合同内容，不展示合同清单 */
    if(r.kind==='party')return {revision:api.contractRevision([]),html:''};
    var live;
    try{live=api.contractPlan(e,r.mode);}catch(error){return {error:error.message,html:'<div class="ed-alert ed-alert--error">'+esc(error.message)+'，无法核对本次合同变更内容。请刷新详情后重试。</div>'};}
    var snapshot=r.contractPlan||[], reviewed=r.reviewedContractPlan, results=r.contracts||[];
    var historyMissing=!r.contractPlan&&!reviewed;
    var plan=(r.review==='pending'||r.execution==='failed')?live:(reviewed||r.contractPlan);
    if(!plan)plan=results.length?results.map(function(c){return Object.assign({},c,{beforeStatus:c.beforeStatus||'',beforeLabel:c.beforeLabel||'历史未留存',targetLabel:contractStatus(c.status),actionLabel:c.actionLabel||'历史未留存'});}):live;
    var html='';
    if(r.kind==='warehouse')return {revision:api.contractRevision(live),html:'<p class="ed-muted">本次仓库启停不涉及合同状态变更。</p>'};
    if(r.mode==='disable')html+='<div class="ed-alert">本次停用审批包含关联合同处置：未完成签署的撤销；已完成的按合同管理的作废流程处理——新建「解除协议 · 原合同名称」（签署中），原合同先变为作废中，原签署方签完解除协议后，原合同才变为已作废。'+(r.review==='pending'?'点击“通过”即同意按下列清单处理；停用执行失败或审核驳回时不执行合同变更。':'')+'</div>';
    else html+='<p>本次启用不自动恢复、作废或撤销合同，以下关联合同保留当前状态。</p>';
    if(historyMissing)html+='<p class="ed-muted">历史申请未留存提交时合同快照；当前合同状态与历史审核内容分别展示，缺失项标为“未留存”。</p>';
    if(!plan.length)html+='<p class="ed-muted">'+(r.review==='pending'?'当前未查到关联合同，本次无合同状态变更。':'本次审核未涉及关联合同状态变更。')+'</p>';
    else{
      html+='<p class="ed-contract-summary">关联合同 '+plan.length+' 项；'+(r.mode==='disable'?'撤销 '+plan.filter(function(c){return c.action==='cancel';}).length+' 项，发起作废 '+plan.filter(function(c){return c.action==='abolish';}).length+' 项。':'本次变更 0 项。')+'</p>';
      html+='<div class="ed-contract-table-wrap"><table class="table ed-contract-table"><thead><tr><th>合同任务／名称</th><th>申请时状态</th><th>当前状态</th><th>本次审核操作</th><th>目标状态</th></tr></thead><tbody>'+plan.map(function(c){
        var submitted=snapshot.find(function(x){return x.id===c.id;}), current=live.find(function(x){return x.id===c.id;});
        /* 仅待审核时比对：审核通过后合同状态是本次处置造成的，不再算「较申请时变化」 */
        var changed=r.review==='pending'&&submitted&&current&&submitted.beforeStatus!==current.beforeStatus;
        var from=submitted?submitted.beforeLabel:(historyMissing?'未留存':'新增关联');
        var actual=current?current.beforeLabel:'无法读取';
        return '<tr><td>'+contractLink(c.id,c.id)+'<div>'+esc(c.name)+'</div></td><td>'+esc(from)+'</td><td>'+esc(actual)+(changed?'<div class="ed-contract-changed">较申请时变化</div>':'')+'</td><td>'+esc(c.actionLabel||'未留存')+'</td><td>'+esc(r.review==='rejected'?'未执行（已驳回）':c.targetLabel||'未留存')+(c.action==='abolish'?'<div class="ed-muted">原签署方签完「解除协议」后，原合同才变为已作废</div>':'')+'</td></tr>';
      }).join('')+'</tbody></table></div>';
    }
    if(r.contractReviewedAt)html+='<p class="ed-muted">合同清单审核人：'+esc(r.reviewer)+'；核对时间：'+esc(r.contractReviewedAt)+'</p>';
    if(r.contractError)html+='<div class="ed-alert ed-alert--error">营业状态已生效，合同处理失败：'+esc(r.contractError)+'。请处理后重试合同操作。</div>';
    if(results.length){
      html+='<h4>合同执行结果</h4><div class="ed-contract-table-wrap"><table class="table ed-contract-table"><thead><tr><th>合同任务／名称</th><th>执行前状态</th><th>执行操作</th><th>当前处置状态</th><th>解除协议进度</th></tr></thead><tbody>'+results.map(function(c){
        var current=live.find(function(x){return x.id===c.id;});
        var abolishId=current?current.abolishTaskId:c.abolishTaskId;
        return '<tr><td>'+contractLink(c.id,c.id)+'<div>'+esc(c.name||'')+'</div></td><td>'+esc(c.beforeLabel||'历史未留存')+'</td><td>'+esc(c.actionLabel||'历史未留存')+'</td><td>'+esc(current?current.beforeLabel:contractStatus(c.status))+'</td><td>'+(abolishId?contractLink(abolishId,abolishId)+'<div>'+esc(current&&current.abolishLabel||'请查看解除协议')+'</div>':'—')+'</td></tr>';
      }).join('')+'</tbody></table></div>';
    }
    return {revision:api.contractRevision(live),html:html};
  }
  function details(id){
    activeId=id;var s=api.load(),r=s.requests.find(function(x){return x.id===id;});if(!r)return;
    var e=s.entities[r.entityKey],can=audit&&assignedActor()===r.assigned,body='<div class="ed-grid"><div>申请单号：'+esc(r.id)+'</div><div>申请类型：'+esc(api.labels[r.kind]+' · '+verb(r))+'</div><div>对象：'+esc(r.name)+'（'+esc(r.entityId)+'）</div><div>实际状态：'+(e.disabled?'停用':'启用')+'</div><div>申请人：'+esc(r.applicant)+'</div><div>申请时间：'+esc(r.createdAt)+'</div><div>指定审核角色：'+esc(r.assigned)+'</div><div>申请状态：'+status(r)+'</div></div><p>申请原因：'+esc(r.reason)+'</p><h3>审核结果</h3><p>'+esc(r.review==='pending'?'待对应人员审核':r.review==='approved'?'审核通过':'审核驳回')+'；审核人：'+esc(r.reviewer||'—')+'；时间：'+esc(r.reviewedAt||'—')+'</p><p>审核意见：'+esc(r.note||'—')+'</p><h3>检查与执行结果</h3>';
    var current=api.precheck(s,e,r.mode);
    var snapBlocks=(r.snapshot&&r.snapshot.blocks)||[];
    body+='<p>提交时预检：'+(snapBlocks.length?'见下列快照':'通过')+'；最新复检时间：'+esc(r.checkedAt||'尚未执行')+'</p>';
    if(snapBlocks.length)body+='<div class="ed-alert">提交时预检快照'+list(snapBlocks)+'</div>';
    if(r.latestBlocks&&r.latestBlocks.length)body+='<div class="ed-alert ed-alert--error">执行失败'+list(r.latestBlocks)+'</div>';
    else if(r.execution==='success')body+='<div class="ed-alert ed-alert--success">'+verb(r)+'已生效；执行时间：'+esc(r.executedAt)+'</div>';
    if(r.review==='pending'&&current.length)body+='<div class="ed-alert ed-alert--error">当前存在阻断项，审核通过后执行将失败：'+list(current)+'</div>';
    if(e.kind==='party'){body+='<h3>全部关联档案</h3>'+list(api.related(s,e).map(function(x){return (api.labels[x.kind]||x.kind)+'：'+x.name+'（'+x.id+'） · '+(x.disabled?'停用':'启用');}));}
    var contractView=contractRows(e,r);
    body+=(contractView.html?'<h3>合同状态变更审核</h3>'+contractView.html:'')+'<h3>流转记录</h3>'+r.logs.map(function(l){return '<div class="ed-log"><time>'+esc(l.at)+'</time>'+esc(l.text)+'</div>';}).join('');
    if(can&&r.review==='pending')body+='<label for="edReviewNote">审核意见（驳回必填）</label><textarea id="edReviewNote" maxlength="500"></textarea>';
    if(can&&(r.review==='pending'||r.execution==='failed'))body+='<details class="ed-scenario"><summary>演示场景</summary><p class="ed-muted">用于查看提交后业务变化产生的复检结果。</p><select id="edScenario"><option value="clear">清除本次模拟阻断</option><option value="unknown">检查失败</option>'+(e.kind==='warehouse'?'<option value="stock">新增实物库存</option><option value="sync">仓储状态同步失败</option>':'')+(e.kind==='store'?'<option value="rbf">新增进行中的 RBF 业务</option>':'')+'</select><button class="btn btn-secondary" id="edApplyScenario" style="margin-top:8px">应用场景</button></details>';
    var buttons='<button class="btn btn-secondary" data-close>关闭</button>';
    if(can&&r.review==='pending')buttons+='<button class="btn btn-secondary" id="edReject">驳回</button><button class="btn btn-primary" id="edApprove">通过</button>';
    if(can&&r.execution==='failed')buttons+='<button class="btn btn-secondary" id="edFinish">结束申请</button><button class="btn btn-primary" id="edRetry">重试执行</button>';
    if(can&&r.contractError)buttons+='<button class="btn btn-primary" id="edRetry">重试合同处理</button>';
    if(!audit)buttons+='<a class="btn btn-primary" href="'+link(id)+'">前往审核中心</a>';
    var m=modal('启停用审核详情',body,buttons);
    ['Approve','Reject','Retry','Finish'].forEach(function(act){var b=m.querySelector('#ed'+act);if(b)b.onclick=function(){try{
      b.disabled=true;
      var noteEl=m.querySelector('#edReviewNote'), note=noteEl?noteEl.value.trim():'';
      if(act==='Approve'&&contractView.error)throw Error(contractView.error);
      if(act==='Approve'||act==='Reject')api.review(id,act==='Approve'?'approve':'reject',note,assignedActor(),contractView.revision);
      else api.retry(id,assignedActor(),act==='Finish');
      renderAudit();applyRows();details(id);
      if(act==='Approve')say('已审核通过，并完成复检执行');
      else if(act==='Reject')say('已驳回申请');
    }catch(err){b.disabled=false;errors(err);}};});
    var demo=m.querySelector('#edApplyScenario');if(demo)demo.onclick=function(){var v=m.querySelector('#edScenario').value, attrs={'data-check-failed':'0','data-sync-failed':'0','data-rbf-active':'0'};if(v==='unknown')attrs['data-check-failed']='1';if(v==='sync')attrs['data-sync-failed']='1';if(v==='rbf')attrs['data-rbf-active']='1';if(v==='stock'||v==='clear')attrs['data-disable-warns']=v==='stock'?'stock:5':'stock:0';api.patch(r.entityKey,attrs);details(id);};
  }
  function cells(row){return Array.from(row.querySelectorAll('td:not(.lf-row-no-td)'));}
  function registerRows(){
    if(!kind)return;var rows=[];
    document.querySelectorAll('#tableBody tr').forEach(function(row){var c=cells(row);if(c.length<5)return;
      var id=c[0].textContent.trim(),nameEl=c[kind==='party'?1:kind==='trader'||kind==='provider'?3:2];
      var name=(nameEl.querySelector('.subject-name-link')||nameEl.querySelector('a')||nameEl).textContent.trim();
      name=name.replace(/系统默认$/,'').trim();var stateEl=row.querySelectorAll('.status'), st=stateEl[stateEl.length-1];
      if(!id||!name)return;var attrs={};Array.from(row.attributes).forEach(function(a){if(a.name.indexOf('data-')===0)attrs[a.name]=a.value;});
      /* 冻结≠停用：启停工作流只认启用／停用（及历史「禁用」文案） */
      rows.push({kind:kind,id:id,name:name,subjectName:kind==='party'?'':c[1].textContent.trim(),disabled:st?/停用|禁用/.test(st.textContent):false,attrs:attrs});
      row.dataset.edEntity=kind+':'+id;
    });
    /* 始终 register：除名称外还需把 legacy 停用态同步进工作流实体，再 applyRows */
    if(rows.length)api.register(rows);
    applyRows();
  }
  function applyRows(){
    if(!kind||!document.getElementById('tableBody'))return;var s=api.load();
    document.querySelectorAll('#tableBody tr').forEach(function(row){var c=cells(row),k=row.dataset.edEntity;if(!k&&c[0])k=kind+':'+c[0].textContent.trim();var e=s.entities[k];if(!e)return;
      var action=row.querySelector('.action-links')||c[c.length-1];if(!action)return;
      if(['store','warehouse','supplier','party'].includes(kind)){
        /* 停用后不可再启用：已停用行不展示启停操作链接 */
        if(e.disabled){action.querySelectorAll('.ed-toggle,.mdm-store-service-toggle,.mdm-store-disable,.mdm-disable-toggle,.disable-btn').forEach(function(x){x.remove();});}
        else{
        var toggle=action.querySelector('.ed-toggle')||action.querySelector('.mdm-store-service-toggle,.mdm-store-disable,.mdm-disable-toggle,.disable-btn');
        if(!toggle){toggle=document.createElement('a');toggle.href='#';action.appendChild(toggle);}
        toggle.className='ed-toggle';toggle.dataset.edKey=k;if(toggle.textContent!=='停用')toggle.textContent='停用';
        }
        action.querySelectorAll('.ed-application-link').forEach(function(link){link.remove();});
      }
      var index=kind==='store'?14:kind==='warehouse'?11:kind==='supplier'?16:kind==='party'?9:-1;
      var st=index>=0&&c[index]&&c[index].querySelector('.status');if(st&&st.textContent!==(e.disabled?'停用':'启用')){st.textContent=e.disabled?'停用':'启用';st.className='status '+(e.disabled?'inactive':'active');}
    });
  }
  function renderAudit(){
    if(!audit)return;var s=api.load(),q=document.getElementById('edQuery').value.trim().toLowerCase(),kindFilter=document.getElementById('edKind').value,mode=document.getElementById('edMode').value,st=document.getElementById('edStatus').value;
    var rows=s.requests.filter(function(r){return (!q||(r.id+r.name+r.entityId+r.applicant).toLowerCase().includes(q))&&(!kindFilter||kindFilter===r.kind)&&(!mode||mode===r.mode)&&(!st||status(r)===st);});
    pageIndex=Math.min(pageIndex,Math.max(1,Math.ceil(rows.length/10)));
    document.getElementById('edAuditBody').innerHTML=rows.slice((pageIndex-1)*10,pageIndex*10).map(function(r){return '<tr><td><a href="#" data-ed-request="'+r.id+'">'+esc(r.id)+'</a></td><td>'+esc(api.labels[r.kind])+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.entityId)+'</td><td>'+verb(r)+'</td><td>'+esc(r.applicant)+'</td><td>'+esc(r.createdAt)+'</td><td>'+esc(r.assigned)+'</td><td>'+status(r)+'</td><td>'+esc(r.reviewer||'—')+'</td><td class="action-links"><a href="#" data-ed-request="'+r.id+'">审核详情</a>'+(r.review==='pending'&&assignedActor()===r.assigned?' <a href="#" data-ed-request="'+r.id+'">审核</a>':'')+'</td></tr>';}).join('')||'<tr><td colspan="11" style="text-align:center;padding:36px;color:#888">暂无启停用申请，请从主体或档案提交申请</td></tr>';
    document.getElementById('edCount').textContent='共 '+rows.length+' 条，第 '+pageIndex+' / '+Math.max(1,Math.ceil(rows.length/10))+' 页';
    document.getElementById('edPrev').disabled=pageIndex<=1;document.getElementById('edNext').disabled=pageIndex*10>=rows.length;
  }
  document.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-ed-request],.ed-toggle,.mdm-store-service-toggle,.mdm-store-disable,.mdm-disable-toggle,.disable-btn');if(!b)return;
    if(b.dataset.edRequest){ev.preventDefault();ev.stopImmediatePropagation();details(b.dataset.edRequest);return;}
    if(!kind||!['party','store','warehouse','supplier'].includes(kind))return;
    var tr=b.closest('tr');if(!tr)return;var c=cells(tr),k=b.dataset.edKey||kind+':'+c[0].textContent.trim();
    ev.preventDefault();ev.stopImmediatePropagation();request(k);
  },true);
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){var m=document.getElementById('edModal');if(m)m.remove();activeId='';}});
  function init(){
    if(audit){['edKind','edMode','edStatus','edActor'].forEach(function(id){document.getElementById(id).onchange=function(){pageIndex=1;renderAudit();};});document.getElementById('edSearch').onclick=function(){pageIndex=1;renderAudit();};document.getElementById('edReset').onclick=function(){['edQuery','edKind','edMode','edStatus'].forEach(function(id){document.getElementById(id).value='';});pageIndex=1;renderAudit();};document.getElementById('edPrev').onclick=function(){pageIndex--;renderAudit();};document.getElementById('edNext').onclick=function(){pageIndex++;renderAudit();};renderAudit();var id=new URLSearchParams(location.search).get('request');if(id)details(id);}
    else if(kind){registerRows();var timer;var tbody=document.getElementById('tableBody');if(tbody)new MutationObserver(function(){clearTimeout(timer);timer=setTimeout(registerRows,80);}).observe(tbody,{childList:true,subtree:true});}
  }
  g.addEventListener('storage',function(e){if([api.KEY,api.KEY+'__entities',api.KEY+'__requests',api.KEY+'__meta','rbt_h5_fund_demand_v2','lferp_store_disabled_v1','lferp_warehouse_disabled_v1','lferp_supplier_disabled_v1','mdm_archive_status_v1'].includes(e.key)){if(kind)registerRows();renderAudit();applyRows();if(activeId&&document.getElementById('edModal'))details(activeId);}});
  /* 同源页内变更只刷新展示，避免 register→save→再 register 循环 */
  g.addEventListener('lferp-enable-disable-change',function(){renderAudit();applyRows();if(activeId&&document.getElementById('edModal'))details(activeId);});
  g.MdmEnableDisableUi={request:request,registerRows:registerRows,applyRows:applyRows,details:details};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(window);
