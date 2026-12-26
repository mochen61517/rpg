/* Exploration is stored separately from long-term practice and legacy monthly plans. */
const EXPLORATION_THEMES=['积极心理学','法律','摇滚民谣','古典乐','乐器','健身解剖','经济学','金融','佛学','道教','基督教','人物传记','哲学','英语','粤语','日语','经典电影','经典话剧歌剧','经典文学'];
let explorationPeriod='';
function explorationStore(){
  S.exploration||={cycles:[]};
  // v7.0.7：主题月正式从 2026-11 开始；此前（9–10 月）的累计投入并入 11 月这一期，不再单开期次/主题
  const legacy=(S.exploration.cycles||[]).filter(c=>c.id<'2026-11');
  if(legacy.length){
    let main=S.exploration.cycles.find(c=>c.id==='2026-11');
    if(!main){
      const b=explorationBounds('2026-11-01');
      main={...b,theme:legacy[legacy.length-1].theme,targetMinutes:3600,tasks:[],logs:[]};
      S.exploration.cycles.push(main);
    }
    legacy.forEach(function(c){
      const map={};
      (c.tasks||[]).forEach(function(t){const nid=id();map[t.id]=nid;main.tasks.push({...t,id:nid});});
      (c.logs||[]).forEach(function(l){main.logs.push({...l,taskId:map[l.taskId]||l.taskId});});
      if((c.previousThemes||[]).length)main.previousThemes=(main.previousThemes||[]).concat(c.previousThemes);
    });
    S.exploration.cycles=S.exploration.cycles.filter(c=>c.id>='2026-11');
    save();
  }
  return S.exploration;
}
function explorationBounds(date){
  const y=Number(date.slice(0,4)),m=Number(date.slice(5,7)),first=m%2?m:m-1;
  const start=y+'-'+String(first).padStart(2,'0')+'-01',end=new Date(y,first+1,0);
  return {id:start.slice(0,7),start,end:y+'-'+String(first+1).padStart(2,'0')+'-'+String(end.getDate()).padStart(2,'0')};
}
function ensureExplorationCycle(date=todayStr()){
  const store=explorationStore(),bounds=explorationBounds(date<'2026-11-01'?'2026-11-01':date);let c=store.cycles.find(c=>c.id===bounds.id);
  if(!c){const used=new Set(store.cycles.map(c=>c.theme));let choices=EXPLORATION_THEMES.filter(t=>!used.has(t));if(!choices.length)choices=EXPLORATION_THEMES;
    c={...bounds,theme:choices[Math.floor(Math.random()*choices.length)],targetMinutes:3600,tasks:[],logs:[]};store.cycles.push(c);save();}
  return c;
}
function explorationCycle(id){return explorationStore().cycles.find(c=>c.id===id);}
function explorationMinutes(c){return c.logs.reduce((sum,l)=>sum+l.minutes,0);}
// 9–10 月累计投入并入 11 月期后，最早可编辑日期取本期起始与已有记录中的较早者
function explorationMinDate(c){return (c.logs||[]).reduce((m,l)=>l.date<m?l.date:m,c.start);}
function explorationAllMinutes(c){return explorationMinutes(c)+(c.previousThemes||[]).reduce((n,x)=>n+explorationMinutes(x),0);}
function explorationTotals(){const totals=new Map(EXPLORATION_THEMES.map(t=>[t,0]));explorationStore().cycles.forEach(c=>[...(c.previousThemes||[]),c].forEach(x=>totals.set(x.theme,(totals.get(x.theme)||0)+explorationMinutes(x))));return [...totals].sort((a,b)=>b[1]-a[1]);}
function addExplorationTask(cycleId,title,template=''){
  const c=explorationCycle(cycleId);title=String(title||'').trim();if(!c||!title)return false;
  if(template&&c.tasks.some(t=>t.template===template))return false;
  c.tasks.push({id:id(),title,template,done:false});save();return true;
}
// 删除任务：只移除任务条目，保留该任务已有的投入记录（时长与经验不丢；记录归入「探索」）
function deleteExplorationTask(cycleId,taskId){
  const c=explorationCycle(cycleId);if(!c)return false;
  const before=c.tasks.length;
  c.tasks=c.tasks.filter(t=>t.id!==taskId);
  if(c.tasks.length===before)return false;
  save();return true;
}
function explorationLog(cycleId,taskId,date,minutes,finished,logId=''){
  const c=explorationCycle(cycleId),task=c?.tasks.find(t=>t.id===taskId);minutes=Number(minutes);
  if(!task||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(new Date(date+'T00:00:00Z').getTime())||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date||date<explorationMinDate(c)||date>c.end||date>todayStr()||!Number.isInteger(minutes)||minutes<1||minutes>1440)throw Error('请填写本期内且不晚于今天的日期，以及 1–1440 分钟的实际投入。');
  const previous=logId?c.logs.find(l=>l.id===logId):null;if(logId&&!previous)throw Error('这条记录已不存在，请刷新后重试。');
  if(previous)S.attrs.MIND=Math.max(0,(S.attrs.MIND||0)-previous.awardedXP);
  const before=S.attrs.MIND||0;grant('MIND',minutes*RATE,false);const awardedXP=(S.attrs.MIND||0)-before;
  const record={id:previous?.id||id(),taskId,date,minutes,awardedXP,finished:!!finished};
  if(previous)c.logs[c.logs.indexOf(previous)]=record;else c.logs.push(record);
  task.done=c.logs.some(l=>l.taskId===taskId&&l.finished);
  touchActivity(date);addHist('探索 · '+c.theme+' · '+task.title+' '+minutes+' 分钟'+(previous?'（修改）':''),awardedXP-(previous?.awardedXP||0),date);save();return record;
}
function deleteExplorationLog(cycleId,logId){
  const c=explorationCycle(cycleId),log=c?.logs.find(l=>l.id===logId);if(!log)return;
  S.attrs.MIND=Math.max(0,(S.attrs.MIND||0)-log.awardedXP);c.logs=c.logs.filter(l=>l.id!==logId);
  const task=c.tasks.find(t=>t.id===log.taskId);if(task)task.done=c.logs.some(l=>l.taskId===task.id&&l.finished);
  addHist('撤销探索投入 · '+c.theme+' '+log.minutes+' 分钟',-log.awardedXP,log.date);save();
}
function explorationDialog(title){
  let d=document.getElementById('explorationEditor');if(!d){d=document.createElement('dialog');d.id='explorationEditor';d.className='plan-editor';document.body.append(d);}
  d.innerHTML='<form><h2>'+title+'</h2><div class="exploration-fields"></div><p class="exploration-error" role="alert"></p><div class="plan-editor-actions"><button type="button" class="btn ghost">取消</button><button class="btn primary" type="submit">保存</button></div></form>';
  d.querySelector('button[type=button]').onclick=()=>d.close();return d;
}
function openExplorationTask(cycleId){
  const c=explorationCycle(cycleId);if(!c)return;const d=explorationDialog('添加探索任务');
  d.querySelector('.exploration-fields').innerHTML='<label>任务名称<input name="title" required maxlength="200" placeholder="书名、视频名，或你想做的探索"></label>';
  d.querySelector('form').onsubmit=e=>{e.preventDefault();if(addExplorationTask(cycleId,e.target.elements.title.value)){d.close();render();}};d.showModal();
}
function openExplorationLog(cycleId,taskId,logId=''){
  const c=explorationCycle(cycleId),t=c?.tasks.find(t=>t.id===taskId),log=c?.logs.find(l=>l.id===logId);if(!t)return;if(todayStr()<c.start){alert('本期从 '+c.start+' 开始，届时再记录实际投入。');return;}
  const d=explorationDialog(log?'修改投入记录':'记录投入'),latest=todayStr()<c.end?todayStr():c.end;
  d.querySelector('.exploration-fields').innerHTML='<p>'+escHtml(t.title)+'</p><label>日期<input type="date" name="date" required min="'+explorationMinDate(c)+'" max="'+latest+'" value="'+(log?.date||latest)+'"></label><label>本次实际投入（分钟）<input type="number" name="minutes" min="1" max="1440" step="1" required value="'+(log?.minutes||'')+'" placeholder="例如 45"></label><label class="editor-check"><input name="finished" type="checkbox" '+(log?.finished?'checked':'')+'>这次已完成整项任务</label><small>可以分多次记录；完成标记不会额外增加时长。</small>';
  d.querySelector('form').onsubmit=e=>{e.preventDefault();try{const f=e.target.elements;explorationLog(cycleId,taskId,f.date.value,f.minutes.value,f.finished.checked,logId);d.close();checkAch();render();}catch(err){d.querySelector('.exploration-error').textContent=err.message;}};d.showModal();
}
function renderMonthPlanEdit(){
  const el=document.getElementById('monthPlanEdit');if(!el)return;const current=ensureExplorationCycle(),c=explorationCycle(explorationPeriod)||current;
  const minutes=explorationMinutes(c),pct=Math.min(100,minutes/36),taskMinutes=t=>c.logs.filter(l=>l.taskId===t.id).reduce((s,l)=>s+l.minutes,0);
  const options=explorationStore().cycles.filter(x=>x.id>='2026-11'||explorationAllMinutes(x)>0).slice().sort((a,b)=>b.id.localeCompare(a.id)).map(x=>'<option value="'+x.id+'"'+(x.id===c.id?' selected':'')+'>'+x.start.slice(0,7)+' — '+x.end.slice(0,7)+' · '+escHtml(x.theme)+'</option>').join('');
  el.innerHTML='<section class="exploration-cycle"><header><div><small>双月探索 · '+c.start+' — '+c.end+'</small><h2>'+escHtml(c.theme)+'</h2><button class="text-action" data-explore-reroll '+((c.rerolls||0)>=2||c.id<'2026-11'?'disabled':'')+'>更换主题 · 剩余 '+Math.max(0,2-(c.rerolls||0))+' 次</button></div><select aria-label="探索周期" onchange="explorationPeriod=this.value;renderMonthPlanEdit()">'+options+'</select></header>'+(todayStr()<c.start?'<p class="hint">11 月 1 日开始计时，现在可以选主题和准备任务。</p>':'')+'<div class="exploration-target"><strong>'+(minutes/60).toFixed(2)+' <small>/ 60 小时</small></strong><span>'+(minutes>=3600?'本期已达标':'还差 '+((3600-minutes)/60).toFixed(2)+' 小时')+'</span></div><div class="plan-progress"><i style="width:'+pct+'%"></i></div><div class="exploration-task-heading">本期任务 <button class="text-action" data-explore-add>＋ 自定义任务</button></div>'+c.tasks.slice().sort((a,b)=>Number(a.done)-Number(b.done)).map(t=>'<div class="exploration-task'+(t.done?' is-done':'')+'"><span>'+(t.done?'✓ ':'')+escHtml(t.title)+'</span><small>'+ (taskMinutes(t)/60).toFixed(2)+'h</small><button class="text-action" data-explore-record="'+escHtml(t.id)+'">记录投入</button><button class="text-action" data-explore-rename="'+escHtml(t.id)+'">编辑</button></div>').join('')+(!c.tasks.length?'<p class="hint">点上方「＋ 自定义任务」添加自己的探索。</p>':'')+'<details class="exploration-history"><summary>投入记录 · '+c.logs.length+' 条</summary>'+c.logs.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(l=>'<div class="exploration-log"><span>'+l.date+' · '+escHtml(c.tasks.find(t=>t.id===l.taskId)?.title||'探索')+'</span><small>'+l.minutes+' 分钟</small><button class="text-action" data-explore-log="'+l.id+'">修改</button><button class="text-action" data-explore-delete="'+l.id+'">删除</button></div>').join('')+'</details><p class="exploration-note">按实际投入累计，1 分钟 = 1 原始灵台经验；已在其他任务记过的时长请勿重复记录。</p></section>';
  el.querySelector('[data-explore-reroll]').onclick=()=>{if(c.logs.length&&!confirm('更换后本期按新主题重新累计。已有投入会保留在原主题探索累计里，成长经验不变。继续更换？'))return;if(rerollExploration(c.id))render();};
  if(c.previousThemes?.length)el.insertAdjacentHTML('beforeend','<details class="exploration-history"><summary>更换前的主题记录</summary>'+c.previousThemes.map(x=>'<p>'+escHtml(x.theme)+' · '+(explorationMinutes(x)/60).toFixed(2)+'h</p>'+x.logs.map(l=>'<p>'+l.date+' · '+escHtml(x.tasks.find(t=>t.id===l.taskId)?.title||'探索')+' · '+l.minutes+' 分钟</p>').join('')).join('')+'</details>');
  el.querySelector('[data-explore-add]').onclick=()=>openExplorationTask(c.id);
  el.querySelectorAll('[data-explore-record]').forEach(b=>b.onclick=()=>openExplorationLog(c.id,b.dataset.exploreRecord));
  el.querySelectorAll('[data-explore-rename]').forEach(b=>b.onclick=()=>{const t=c.tasks.find(t=>t.id===b.dataset.exploreRename);const d=explorationDialog('编辑任务');d.querySelector('.exploration-fields').innerHTML='<label>任务名称<input name="title" required maxlength="200" value="'+escHtml(t.title)+'"></label>';d.querySelector('.plan-editor-actions').insertAdjacentHTML('afterbegin','<button type="button" class="text-action editor-delete">删除任务</button>');d.querySelector('.editor-delete').onclick=()=>{const rel=c.logs.filter(l=>l.taskId===t.id).length;if(confirm(rel?('删除任务「'+t.title+'」？该任务下 '+rel+' 条投入记录会保留（累计时长与经验不变），仅移除任务条目。'):('删除任务「'+t.title+'」？'))){deleteExplorationTask(c.id,t.id);d.close();render();}};d.querySelector('form').onsubmit=e=>{e.preventDefault();const title=e.target.elements.title.value.trim();if(title){t.title=title;save();d.close();render();}};d.showModal();});
  el.querySelectorAll('[data-explore-log]').forEach(b=>b.onclick=()=>{const l=c.logs.find(l=>l.id===b.dataset.exploreLog);openExplorationLog(c.id,l.taskId,l.id);});
  el.querySelectorAll('[data-explore-delete]').forEach(b=>b.onclick=()=>{if(confirm('删除这次投入，并撤回对应的时长和经验？')){deleteExplorationLog(c.id,b.dataset.exploreDelete);render();}});
  // v6.30.1 累计分区与本期内容同页，重绘本期时一并刷新
  try{ renderExplorationOverview(); }catch(e){}
}
// v7.0.1 每期主题月汇总数据：一期 = 一个双月探索周期，含换主题前的历史记录。
// 统一模板，后续每开一期自动多一张卡，渲染代码无需改动。
function explorationPeriodSummary(c){
  const parts=[...(c.previousThemes||[]),c];
  const themes=new Map();
  parts.forEach(function(p){
    const m=explorationMinutes(p);
    if(m>0) themes.set(p.theme,(themes.get(p.theme)||0)+m);
  });
  const logs=parts.reduce((a,p)=>a.concat(p.logs||[]),[]);
  const total=explorationAllMinutes(c),target=c.targetMinutes||3600;
  return {id:c.id,start:c.start,end:c.end,theme:c.theme,
    total:total,target:target,pct:Math.min(100,total/target*100),
    themes:[...themes].sort((a,b)=>b[1]-a[1]),
    days:new Set(logs.map(l=>l.date)).size,logs:logs.length,
    tasks:parts.reduce((n,p)=>n+(p.tasks||[]).length,0),
    finished:parts.reduce((n,p)=>n+(p.tasks||[]).filter(t=>t.done).length,0)};
}
function explorationOverviewCard(s,cur){
  return '<article class="eo-card'+(cur?' eo-cur':'')+'" data-period="'+escHtml(s.id)+'">'
    +'<div class="eo-card-head"><span class="eo-period">'+escHtml(s.start.slice(0,7)+' — '+s.end.slice(0,7))+'</span>'
      +(cur?'<span class="eo-tag">本期</span>':'')+'</div>'
    +'<div class="eo-theme-name">'+escHtml(s.theme)+(s.total>=s.target?'<span class="eo-done">已达标</span>':'')+'</div>'
    +'<div class="eo-metrics"><strong class="eo-total">'+(s.total/60).toFixed(2)+'h</strong><small>/ '+(s.target/60).toFixed(0)+'h 目标</small></div>'
    +'<div class="eo-bar"><i style="width:'+s.pct.toFixed(1)+'%"></i></div>'
    +(s.themes.length?'<div class="eo-breakdown">'+s.themes.map(([t,m])=>'<div class="eo-item"><span>'+escHtml(t)+'</span><b>'+(m/60).toFixed(2)+'h</b></div>').join('')+'</div>':'<div class="eo-empty">本期暂无投入</div>')
    +'<div class="eo-foot">'+s.days+' 个投入日 · '+s.logs+' 条记录 · '+s.tasks+' 个任务'+(s.finished?'（完成 '+s.finished+'）':'')+'</div>'
  +'</article>';
}
function renderExplorationOverview(){
  // v6.30.1 从长期复利轨道移到「主题月」底部：本期与累计同页对照
  // v7.0.1 改为可扩展的「每期主题月汇总」模板：总览 → 按主题累计 → 各期卡片
  const host=document.getElementById('ltMonth');if(!host)return;
  const rows=explorationTotals().filter(([,n])=>n>0);
  const cycles=explorationStore().cycles.slice().sort((a,b)=>b.id.localeCompare(a.id));
  const curId=explorationBounds(todayStr()).id;
  const summaries=cycles.filter(c=>(c.logs&&c.logs.length)||(c.previousThemes||[]).length||c.id===curId).map(explorationPeriodSummary);
  const totalMin=rows.reduce((n,[,m])=>n+m,0);
  let section=document.getElementById('explorationOverview');
  if(!section){section=document.createElement('section');section.id='explorationOverview';}
  if(section.parentElement!==host)host.append(section);
  section.innerHTML='<h2>探索 · 主题累计 <span class="tip" data-tip="按主题汇总各期投入；下方每期一张汇总卡，新开一期会自动追加">ⓘ</span></h2>'
    +'<p class="hint">各期投入按主题累加，含换主题前的历史记录；与主题月「本期」口径不同，与长期练习分别统计。</p>'
    +'<div class="eo-stats">'
      +'<div class="eo-stat"><b>'+(totalMin/60).toFixed(2)+'h</b><span>累计投入</span></div>'
      +'<div class="eo-stat"><b>'+summaries.length+'</b><span>已汇总主题月</span></div>'
      +'<div class="eo-stat"><b>'+rows.length+'</b><span>覆盖主题</span></div>'
    +'</div>'
    +'<div class="eo-subh">按主题累计 <span class="hint">全部期次合计</span></div>'
    +(rows.length?'<div class="eo-theme-list">'+rows.map(([title,n])=>'<div class="exploration-total"><span>'+escHtml(title)+'</span><strong>'+(n/60).toFixed(2)+'h</strong></div>').join('')+'</div>':'<p class="hint">主题月记录投入后，会在这里按分类累计。</p>')
    +'<div class="eo-subh">各期主题月汇总 <span class="hint">每期一张卡，新开一期自动追加</span></div>'
    +(summaries.length?'<div class="eo-periods">'+summaries.map(s=>explorationOverviewCard(s,s.id===curId)).join('')+'</div>':'<p class="hint">暂无主题月周期。</p>');
}

function rerollExploration(cycleId){
  const c=explorationCycle(cycleId);if(!c||c.id<'2026-11'||(c.rerolls||0)>=2)return false;
  const rejected=new Set([c.theme,...(c.previousThemes||[]).map(x=>x.theme)]);
  const used=new Set(explorationStore().cycles.flatMap(x=>[x.theme,...(x.previousThemes||[]).map(y=>y.theme)]));
  let choices=EXPLORATION_THEMES.filter(t=>!rejected.has(t)&&!used.has(t));if(!choices.length)choices=EXPLORATION_THEMES.filter(t=>!rejected.has(t));
  c.previousThemes||=[];c.previousThemes.push({theme:c.theme,tasks:c.tasks,logs:c.logs});
  c.theme=choices[Math.floor(Math.random()*choices.length)];c.tasks=[];c.logs=[];c.rerolls=(c.rerolls||0)+1;save();return true;
}
