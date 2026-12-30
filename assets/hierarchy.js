/* Clear action hierarchy; existing task and archive data remain the source of truth. */
let taskTypeFilter='',habitManagement=false,memoryQuery='',memoryMonth='',memoryAll=false,calendarPendingGoal=null;
function renderSaveSafety(){
  const el=document.getElementById('saveSafetyBox');if(!el)return;const points=restorePoints(),last=points[0];
  el.innerHTML='<strong>'+(typeof SAVE_OK!=='undefined'&&SAVE_OK===false?'本次保存失败，请立即导出备份':'本机存档')+'</strong><div class="hint">'+(last?'最近本机恢复点：'+escHtml(new Date(last.ts).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})):'尚无本机恢复点')+'</div>';
}
function taskDateGroup(t,date=todayStr()){
  const due=t.due||t.schedule?.date||'';
  return !due?'无日期':due<date?(t.due?'已逾期':'今天'):due===date?'今天':'之后';
}
function taskListHtml(rows,row){
  rows=rows.filter(t=>!taskTypeFilter||(t.a||'MIND')===taskTypeFilter);
  if(!rows.length)return '<p class="hint">这个分类下没有未完成任务。</p>';
  if(S.taskOrder==='created')return rows.map(t=>row(t,false)).join('');
  const groups=new Map();
  if(S.taskOrder!=='type')['已逾期','今天','之后','无日期'].forEach(k=>groups.set(k,[]));
  rows.forEach(t=>{const k=S.taskOrder==='type'?(ATTRS[t.a||'MIND']||ATTRS.MIND).name:taskDateGroup(t);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);});
  return Array.from(groups).filter(([,v])=>v.length).map(([k,v])=>'<section class="task-date-group"><h3 class="task-group-label'+(k==='已逾期'?' late':'')+'">'+escHtml(k)+' <span>'+v.length+'</span></h3>'+v.map(t=>row(t,false)).join('')+'</section>').join('');
}
function clarityTaskTools(){
  const mode=S.taskOrder||'due';
  return '<div class="clarity-task-tools"><label>类型 <select aria-label="筛选任务类型" onchange="taskTypeFilter=this.value;renderDayTasks()"><option value="">全部类型</option>'+Object.entries(ATTRS).map(([k,a])=>'<option value="'+k+'"'+(taskTypeFilter===k?' selected':'')+'>'+escHtml(a.name)+'</option>').join('')+'</select></label><label>排列 <select aria-label="任务排序" onchange="setTaskOrder(this.value)">'+[['due','按日期分组'],['type','按类型分组'],['created','添加顺序']].map(([k,t])=>'<option value="'+k+'"'+(mode===k?' selected':'')+'>'+t+'</option>').join('')+'</select></label></div>';
}
function editYearGoal(i,anchor){
  const c=S.year[i];if(!c)return;
  startInlineRename(anchor,c.t,value=>{c.titleHistory=c.titleHistory||[];c.titleHistory.push({date:todayStr(),from:c.t,to:value});c.t=value;c.editCount=(c.editCount||0)+1;save();renderLongterm();});
}
function yearNextText(c){return c.nextAction||((c.items||[]).find(x=>!isDoneEver(x))||{}).t||'';}
function yearStepsHtml(c,i){
  return (c.items||[]).map((x,j)=>'<div class="year-step"><span>'+escHtml(x.t)+'</span>'+(x.mode==='time'?'<input aria-label="本次实际分钟" id="min_year_'+i+'_'+j+'" type="number" min="1" placeholder="分钟">':'')+'<button class="text-action" onclick="toggleChecklistItem(\'year\','+i+','+j+')">'+(isDone(x,recordDateStr())?'撤销今天记录':'完成')+'</button></div>').join('');
}
function editYearNext(i,anchor){const c=S.year[i];if(!c)return;startInlineRename(anchor,yearNextText(c),v=>{c.nextAction=v;save();renderLongterm();});}
function yearNextTask(i){
  if(typeof optionalEnabled==='function'&&!optionalEnabled('calendar')){addGoalTodo(i);return;}
  const c=S.year[i],title=yearNextText(c);if(!title)return;
  const task=(S.dayTasks||[]).find(t=>t.id===c.nextTaskId&&!t.done);
  openCalendarEditor(task?task.id:null);calendarPendingGoal=c;
  if(!task){document.getElementById('calTitle').value=title;document.getElementById('calAttr').value=yearGoalAnalysis(c,i).track?.a||'MIND';}
}
function yearAnalysisCard(c,i){
  const a=yearGoalAnalysis(c,i),next=yearNextText(c);
  const progress=c.done?'已完成':a.total?(a.doneEv+' / '+a.total+' 个步骤完成'):'以实际结果确认完成';
  const pct=c.done?100:a.total?Math.round(a.doneEv/a.total*100):0;
  const records=(c.records||[]).length;
  const histories=(c.titleHistory||[]).slice().reverse().map(x=>'<p>'+escHtml(x.date+' · '+x.from+' → '+x.to)+'</p>').join('');
  return '<article class="goal-row'+(c.done?' goal-done':'')+'"><div class="goal-heading"><div><div class="goal-eyebrow">'+(c.paused?'已暂停':c.done?'已完成':'年度目标')+(a.track?' · '+escHtml(a.track.n):'')+'</div><h3>'+escHtml(c.t)+'</h3></div><button class="text-action" onclick="editYearGoal('+i+',this)">编辑目标</button></div>'+
    '<div class="goal-next"><span>下一步</span><div><strong>'+escHtml(next||'写下一个具体、可以开始的行动')+'</strong><div class="goal-next-actions"><button class="text-action" onclick="editYearNext('+i+',this)">'+(next?'编辑下一步':'设置下一步')+'</button>'+(next&&!c.done&&!c.paused?'<button class="btn sm primary" onclick="yearNextTask('+i+')">'+(typeof optionalEnabled==='function'&&!optionalEnabled('calendar')?'加入待办':'安排时间')+'</button>':'')+'</div></div></div>'+
    '<div class="goal-progress"><span>'+progress+'</span>'+(a.total||c.done?'<div class="goal-meter"><i style="width:'+pct+'%"></i></div>':'')+'</div>'+
    clarityFold('year-'+i,'进展记录'+(records?' · '+records+' 条':''),yearRecordBlock(c,i))+
    clarityFold('year-more-'+i,'目标详情与管理',yearStepsHtml(c,i)+'<p class="hint">关联轨道的投入量不等于目标完成度。以下为辅助参考，不代表结果预测。</p><p class="hint">参考进度 '+a.progressPct+'% '+escHtml(a.progressNote||'')+'</p><ul class="hint">'+a.advice.map(t=>'<li>'+escHtml(t)+'</li>').join('')+'</ul>'+histories+'<div class="goal-next-actions">'+(!a.total?'<button class="btn ghost" onclick="toggleYearDone('+i+')">'+(c.done?'恢复进行中':'标记目标完成')+'</button>':'')+'<button class="btn ghost" onclick="delYearQuest('+i+')">删除目标</button></div>')+'</article>';
}
function renderMonthPlanEdit(){
  const el=document.getElementById('monthPlanEdit');if(!el)return;
  const current=thisMonth(),year=current.slice(0,4),month=Number(current.slice(5));
  const plans=S.monthPlansByYear?.[year]||{};
  const labels={'':'未回顾',done:'已达成',part:'部分达成',miss:'未达成'};
  const one=m=>{
    const key=year+'-'+String(m).padStart(2,'0'),r=plans[key]||{},cur=m===month,future=m>month,editing=mpOpen.has(key)||(cur&&!r.plan);
    const field=(suffix)=>cur?suffix:suffix+'_'+key;
    const status='<select id="'+field('mStatus')+'"'+(future?' disabled':'')+'>'+Object.entries(labels).map(([v,t])=>'<option value="'+v+'"'+((r.status||'')===v?' selected':'')+'>'+t+'</option>').join('')+'</select>';
    const editReview='<div class="month-review-fields"><label>实际推进<textarea id="'+field('mActual')+'"'+(future?' disabled':'')+'>'+escHtml(r.actual||'')+'</textarea></label><label>复盘与调整<textarea id="'+field('mReason')+'"'+(future?' disabled':'')+'>'+escHtml(r.reason||'')+'</textarea></label><label>达成情况'+status+'</label></div>';
    const review=editing?editReview:'<div class="month-review-text"><h4>实际推进</h4><p>'+escHtml(r.actual||'尚未记录')+'</p><h4>复盘与调整</h4><p>'+escHtml(r.reason||'尚未记录')+'</p><small>'+labels[r.status||'']+'</small></div>';
    const body='<article class="month-focus"><div class="month-heading"><span>'+m+' 月'+(cur?' · 当前主线':'')+'</span>'+(!editing?'<button class="text-action" onclick="toggleMpOpen(\''+key+'\')">编辑</button>':'')+'</div><div class="goal-eyebrow">这个月，优先推进</div>'+
      (editing?'<label class="sr-label">本月计划<textarea class="month-plan-input" id="'+field('mPlan')+'" placeholder="写下本月最想推进的一件事">'+escHtml(r.plan||'')+'</textarea></label>':'<p class="month-plan-text">'+escHtml(r.plan||'尚未安排')+'</p>')+
      (!future?clarityFold('review-'+key,'月末回顾'+(r.actual?' · 已有记录':''),review):editReview.replace('month-review-fields','month-review-fields future-review'))+
      (editing?'<div class="month-save"><button class="btn primary" onclick="'+(cur?'saveMonthPlan()':"saveMonthPlanKey('"+key+"')")+'">保存计划</button></div>':'')+'</article>';
    return cur?body:clarityFold('month-'+key,m+' 月 · '+escHtml((r.plan||'尚未安排').slice(0,48)),body);
  };
  let future='',past='';for(let m=month+1;m<=12;m++)future+=one(m);for(let m=month-1;m>=1;m--)past+=one(m);
  el.innerHTML=one(month)+(future?clarityFold('months-future','之后的月份',future):'')+(past?clarityFold('months-past','过去的月份',past):'');
}
function toggleHabitManagement(){habitManagement=!habitManagement;applyHabitManagement();}
function applyHabitManagement(){
  const panel=document.getElementById('dailyList')?.closest('.panel');if(!panel)return;
  panel.classList.toggle('habit-managing',habitManagement);panel.classList.add('habit-panel');
  let b=document.getElementById('habitManage');if(!b){b=document.createElement('button');b.id='habitManage';b.className='text-action';b.onclick=toggleHabitManagement;panel.querySelector('h2').append(b);}
  b.textContent=habitManagement?'完成管理':'管理习惯与补剂';b.setAttribute('aria-expanded',String(habitManagement));
  panel.querySelectorAll('.addrow').forEach(n=>n.hidden=!habitManagement);
  panel.querySelectorAll('.supp-ic').forEach(button=>{
    let edit=button.querySelector('.habit-edit');
    if(!edit){edit=document.createElement('span');edit.className='habit-edit';edit.textContent='编辑';edit.setAttribute('role','button');edit.tabIndex=0;
      const change=e=>{e.stopPropagation();const arr=button.closest('#dailyList')?S.daily:S.supps;const item=arr[Array.from(button.parentElement.children).indexOf(button)];if(!item)return;startInlineRename(edit,item.t,v=>{item.t=v;save();render();});};
      edit.onclick=change;edit.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();change(e);}};button.append(edit);
    }
    edit.hidden=!habitManagement;
  });
}
function memoryMatches(rows,q,month){return rows.filter(m=>(!month||String(m.d).startsWith(month))&&(!q||(m.text||'').toLowerCase().includes(q.toLowerCase()))).slice().sort((a,b)=>String(b.d).localeCompare(String(a.d)));}
function refreshMemoryBrowser(){
  const box=document.getElementById('memoryResults');if(!box)return;
  const rows=memoryMatches(realMemories(),memoryQuery,memoryMonth),shown=memoryAll?rows:rows.slice(0,12);
  box.innerHTML='<p class="hint">'+rows.length+' 条记录'+(shown.length<rows.length?' · 先显示最近 '+shown.length+' 条':'')+'</p>'+shown.map(m=>'<button class="memory-result" data-memory-id="'+escHtml(m.id)+'"><time>'+escHtml(m.d)+'</time><span>'+escHtml(m.text||'一张照片')+'</span>'+(m.img?'<small>含照片</small>':'')+'</button>').join('')+(rows.length>shown.length?'<button class="text-action" onclick="memoryAll=true;refreshMemoryBrowser()">显示全部匹配记录</button>':'');
  box.querySelectorAll('[data-memory-id]').forEach(b=>b.onclick=()=>openLifeFragmentModal(b.dataset.memoryId));
}
function setupMemoryBrowser(){
  const source=document.querySelector('#lifeBlendBox .lc-memory-list');if(!source)return;
  let tools=document.getElementById('memoryBrowser');
  if(!tools){tools=document.createElement('div');tools.id='memoryBrowser';tools.innerHTML='<h3 class="memory-heading">最近记录</h3><div class="memory-tools"><label>搜索<input type="search" id="memorySearch" placeholder="关键词"></label><label>月份<select id="memoryMonth"><option value="">全部月份</option></select></label></div><div id="memoryResults"></div>';source.before(tools);
    const search=tools.querySelector('input');search.value=memoryQuery;search.oninput=()=>{memoryQuery=search.value;memoryAll=false;refreshMemoryBrowser();};
    tools.querySelector('select').onchange=e=>{memoryMonth=e.target.value;memoryAll=false;refreshMemoryBrowser();};
  }
  source.hidden=true;const months=[...new Set(realMemories().map(m=>String(m.d).slice(0,7)))].sort().reverse();
  const select=document.getElementById('memoryMonth');select.innerHTML='<option value="">全部月份</option>'+months.map(m=>'<option value="'+escHtml(m)+'">'+escHtml(m)+'</option>').join('');select.value=memoryMonth;refreshMemoryBrowser();
}
function openActiveTasks(){switchShortTaskTab('jianghu',false,'my');}
function renderActiveCommissions(){
  // v6.14.0 旧「我的揭榜」pane 已隐藏，不再主动注入旧委托块（故人来信已取代）
  return;
  const host=document.getElementById('jh-my-pane');if(!host)return;
  let box=document.getElementById('activeCommissions');if(!box){box=document.createElement('div');box.id='activeCommissions';host.prepend(box);}
  const quests=(S.npc?.active||[]).filter(q=>!q.done);
  box.innerHTML='<div class="panel"><h2>进行中的委托</h2>'+quests.map(q=>{const npc=NPCS.find(n=>n.id===q.npc);return '<div class="active-commission"><div><strong>'+escHtml(q.t)+'</strong><small>'+escHtml(npc?.n||'故人')+' · 每周委托</small></div><button class="text-action" data-commission="'+escHtml(q.id)+'">查看委托</button></div>';}).join('')+(!quests.length?'<p class="hint">本周委托已完成，或尚未刷新。</p>':'')+'</div>';
  box.querySelectorAll('[data-commission]').forEach(b=>b.onclick=()=>{switchJianghuTab('npc');document.getElementById('qi_'+b.dataset.commission)?.scrollIntoView({block:'center',behavior:'smooth'});});
}
function setupHierarchy(){
  applyHabitManagement();setupMemoryBrowser();
  // v6.14.0 旧「已揭榜」tab 已移除，不再重排/改名
  const weekTab=document.querySelector('[data-st="week"]');if(weekTab)weekTab.hidden=true;
  const tabs=document.getElementById('stTabs');
  if(tabs&&!document.getElementById('reviewAccess')){const b=document.createElement('button');b.id='reviewAccess';b.className='text-action review-access';b.textContent='历史与回顾';b.onclick=()=>switchShortTaskTab('week');tabs.after(b);}
  const week=document.getElementById('st-week-pane');
  if(week&&!week.dataset.simplified){week.dataset.simplified='1';
    const note=week.querySelector(':scope > .panel');if(note?.textContent.includes('每日有用感'))note.hidden=true;
    const current=week.querySelector('#weeklyReviewBox')?.closest('.panel');if(current){const title=document.createElement('h2');title.textContent='本周回顾';current.prepend(title);}
    const reports=week.querySelector('#reportWeek')?.closest('.panel');if(reports)clarityWrap(reports,'周报 / 月报 · 生成与导出','reports');
    const histories=week.querySelector('#weeklyHistoryBox')?.closest('.panel');if(histories)clarityWrap(histories,'以前的回顾','past-reviews');
  }
  setupSimpleSettings();
}
function rankedTrackKeys(keys,logs,chosen,date){
  const cutoff=calAdd(date,-27),scores=new Map(keys.map(k=>[k,new Set()]));
  logs.forEach(x=>{if(scores.has(x.key)&&x.d>=cutoff&&x.d<=date&&Number(x.min)>0)scores.get(x.key).add(x.d);});
  return keys.slice().sort((a,b)=>Number(chosen.includes(b))-Number(chosen.includes(a))||scores.get(b).size-scores.get(a).size);
}
function setGrowthFocus(key,on){
  const picks=(S.growthFocus||[]).filter(k=>LIFE_TRACKS[k]&&!LIFE_TRACKS[k].paused&&!(typeof trackHidden==='function'&&trackHidden(k)));
  if(on&&!picks.includes(key)){if(picks.length>=2){alert('最多突出两个方向，请先取消一个。');renderTrackOverview();return;}picks.push(key);}
  S.growthFocus=on?picks:picks.filter(k=>k!==key);save();renderTrackOverview();
}
/* v6.29.0 长期复利轨道重做：
   ① 去掉顶部「近期常练 / 本周投入最多」的大卡片；
   ② 改为 4 个 tab（健康管理 / 财富管理 / 食伤输出 / 学习输入），分组直接读 TRACK_GROUPS，与日常任务时间录入同步；
   ③ 卡片信息层级：标题 > 累计投入 > 本周投入 > 注释样式的投入日/境界距离；
   ④ 投入日与境界距离、「成长详情」一律展开，不再折叠；
   ⑤ 周/月/年/累计投入最多的轨道在标题旁挂【周度热爱】【月度热爱】【年度热爱】【人生热爱】标签。
   v7.1.2 职业发展（career）不算热爱：不参与以上四类热爱标签；若它在年度投入上排第一，改挂【年度投入King】。 */
const TK_BADGE_ORDER=['周度热爱','月度热爱','年度热爱','年度投入King','人生热爱'];
// 不算「热爱」的轨道（职业发展只算投入）
const TK_NOT_LOVE=['career'];
// v7.0.2 分组顺序 / 配色不再写死，改读 S.trackConfig（与今日行动时间投入共用）
function tkGroupOrder(){ return (typeof trackRenderGroups==='function')?trackRenderGroups().map(g=>g.id):['health','wealth','expression','learning']; }
function switchTrackGroup(gid){
  if(tkGroupOrder().indexOf(gid)<0) return;
  S.compoundGroup=gid;
  try{ save(); }catch(e){}
  renderTrackOverview();
}
function tkBadges(keys,data){
  const today=todayStr(),badges={};
  const rangeMin=(k,a,b)=>practiceLogs(k).filter(x=>x.d>=a&&x.d<=b).reduce((n,x)=>n+(+x.min||0),0);
  const isLove=k=>TK_NOT_LOVE.indexOf(k)<0;
  const loveKeys=keys.filter(isLove);
  const topOf=(pool,from,to)=>{
    let best=null,bv=0;
    pool.forEach(k=>{const v=rangeMin(k,from,to);if(v>bv){bv=v;best=k;}});
    return {best:best,bv:bv};
  };
  const periods=[
    {label:'周度热爱',from:monday(),to:shiftDate(monday(),6)},
    {label:'月度热爱',from:calAdd(today,-29),to:today},
    {label:'年度热爱',from:today.slice(0,4)+'-01-01',to:today}
  ];
  const mark=(label,k)=>{if(k)(badges[k]=badges[k]||[]).push(label);};
  // 周/月/年热爱：只在「热爱类」轨道里选第一（职业发展不参与）
  periods.forEach(p=>{
    const r=topOf(loveKeys,p.from,p.to);
    if(r.bv>0)mark(p.label,r.best);
  });
  // 年度投入King：全部轨道里年度投入第一、且该轨道不算热爱（如职业发展）时，给 King 不给热爱
  const yearTop=topOf(keys,today.slice(0,4)+'-01-01',today);
  if(yearTop.bv>0&&!isLove(yearTop.best))mark('年度投入King',yearTop.best);
  // 人生热爱：累计投入最多（同样排除职业发展）
  let lifeBest=null,lv=0;
  loveKeys.forEach(k=>{const v=data(k).total;if(v>lv){lv=v;lifeBest=k;}});
  mark('人生热爱',lifeBest);
  return badges;
}
function renderTrackOverview(){
  const host=document.getElementById('longPracticeBox');if(!host)return;
  // v7.0.2 分组与名称一律走可编辑配置，保证与「今日行动 · 时间投入」完全同步
  const keys=(typeof liveTrackKeys==='function')?liveTrackKeys():Object.keys(LIFE_TRACKS).filter(k=>!LIFE_TRACKS[k].paused);
  const groups=(typeof trackRenderGroups==='function')?trackRenderGroups():[];
  const data=k=>{const t=LIFE_TRACKS[k],total=getLifeBaseMin(k)+practiceNewMinutes(k),stage=trackStage(total,t.realms);return {t:t,total:total,stage:stage};};
  const badges=tkBadges(keys,data);
  const active=groups.some(g=>g.id===S.compoundGroup)?S.compoundGroup:((groups[0]||{}).id||'health');
  const card=k=>{
    const d=data(k),bs=(badges[k]||[]).slice().sort((a,b)=>TK_BADGE_ORDER.indexOf(a)-TK_BADGE_ORDER.indexOf(b));
    const pick=bs[0]||'';
    return '<article class="tk-card'+(pick?' tk-loved':'')+'">'
      +'<div class="tk-card-head"><h3 class="tk-name">'+d.t.ic+' '+escHtml(trackName(k))+'</h3>'
        +(bs.map(x=>'<span class="tk-badge">【'+x+'】</span>').join(''))
        +'<span class="tk-stage">'+escHtml(d.stage.n)+'</span></div>'
      +'<div class="tk-metrics"><span class="tk-total">'+(d.total/60).toFixed(1)+'<small>h 累计投入</small></span>'
        +'<span class="tk-week">本周 '+(practiceWeekMinutes(k)/60).toFixed(1)+'h</span></div>'
      +'<div class="tk-note">'+practiceDays(k)+' 个投入日 · '+(d.stage.next?'距离「'+escHtml(d.stage.next.n)+'」还差 '+Math.max(0,d.stage.next.h-d.total/60).toFixed(0)+'h':'已达最高境界')
        +'<button class="text-action" onclick="editLifeBase(\''+k+'\')">调整历史累计</button></div>'
    +'</article>';
  };
  const panes=groups.map((G,i)=>{
    const gid=G.id;
    const members=(G.keys||[]).filter(k=>keys.indexOf(k)>=0)
      .sort((a,b)=>data(b).total-data(a).total);
    return '<section class="tk-pane '+trackGroupAClass(gid,i)+'" data-tk="'+escHtml(gid)+'"'+(gid===active?'':' style="display:none"')+'>'
      +'<div class="tk-pane-head"><span class="tk-pane-ic">'+G.ic+'</span><h3 class="tk-pane-n">'+escHtml(G.n)+'</h3>'
        +(G.wx?'<span class="tk-pane-wx">'+escHtml(G.wx)+'</span>':'')
        +(G.desc?'<span class="tk-pane-desc">'+escHtml(G.desc)+'</span>':'')+'</div>'
      +'<div class="tk-cards">'+(members.length?members.map(card).join(''):'<div class="hint">这一组还没有轨道，可在「编辑分组与轨道」里添加。</div>')+'</div>'
    +'</section>';
  }).join('');
  const tabs=groups.map((G,i)=>{
    const gid=G.id;
    return '<button class="tk-tab '+trackGroupAClass(gid,i)+(gid===active?' on':'')+'" data-tk="'+escHtml(gid)+'" onclick="switchTrackGroup(\''+gid+'\')">'+G.ic+' '+escHtml(G.n)+'</button>';
  }).join('');
  host.innerHTML='<div class="track-overview-head"><button class="text-action tcfg-open" style="margin-left:auto" onclick="toggleTrackCfgEdit()">✏️ 编辑分组与轨道</button></div>'
    +lifeThesisHtml()
    +(window._trackCfgEdit&&typeof trackCfgForm==='function'?trackCfgForm():'')
    +'<div class="tk-tabs" id="tkTabs">'+tabs+'</div>'
    +'<div class="tk-panes">'+panes+'</div>';
  if(typeof renderExplorationOverview==='function')renderExplorationOverview();
}
// v7.1.9 长期复利轨道顶部可编辑色块：人生主线 + 兴趣爱好（色块内不再重复「长期复利轨道」小标题）
function lifeThesisHtml(){
  const th=(S.lifeThesis||{});
  const main=(th.main||'').trim(), hobbies=(th.hobbies||'').trim();
  return '<div class="lt-thesis" id="lifeThesisBox">'
    +'<button class="text-action lt-thesis-edit" onclick="openLifeThesisModal()">✏️ 编辑</button>'
    +'<div class="lt-thesis-row"><span class="lt-thesis-k">人生主线</span><span class="lt-thesis-v">'+(main?escHtml(main):'<span class="hint">点右上角编辑，写下你的人生主线</span>')+'</span></div>'
    +'<div class="lt-thesis-row"><span class="lt-thesis-k">兴趣爱好</span><span class="lt-thesis-v">'+(hobbies?escHtml(hobbies):'<span class="hint">点右上角编辑，写下你的兴趣爱好</span>')+'</span></div>'
    +'</div>';
}
function ensureLifeThesisModal(){
  let m=document.getElementById('lifeThesisModal');
  if(!m){
    m=document.createElement('div');m.id='lifeThesisModal';m.className='modal-mask';m.style.display='none';
    m.innerHTML='<div class="modal" style="width:min(500px,94vw)"><div class="modal-x" onclick="hideModal(\'lifeThesisModal\')">×</div><div class="modal-body" id="lifeThesisModalBody"></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click',function(e){if(e.target===m)hideModal('lifeThesisModal');});
  }
  return m;
}
function openLifeThesisModal(){
  const th=(S.lifeThesis||{});
  const html='<div class="jq-modal">'
    +'<div class="modal-h" style="margin-bottom:4px">🎯 编辑人生主线与兴趣爱好</div>'
    +'<div class="modal-sub">这两行会显示在「长期复利轨道」顶部，随时可改。</div>'
    +'<div class="lt-thesis-fields">'
    +'<label>人生主线<textarea id="ltMain" rows="2" maxlength="200" placeholder="如：体制内主业+内容创作副业+康复副业+理财">'+escHtml(th.main||'')+'</textarea></label>'
    +'<label>兴趣爱好<textarea id="ltHobbies" rows="2" maxlength="200" placeholder="如：羽毛球/唱歌/钢琴/法律">'+escHtml(th.hobbies||'')+'</textarea></label>'
    +'</div>'
    +'<div class="modal-actions" style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">'
    +'<button class="btn sm ghost" onclick="hideModal(\'lifeThesisModal\')">取消</button>'
    +'<button class="btn sm primary" onclick="saveLifeThesis()">保存</button>'
    +'</div></div>';
  ensureLifeThesisModal();showModal('lifeThesisModal',html);
}
function saveLifeThesis(){
  const main=((document.getElementById('ltMain')||{}).value||'').trim();
  const hobbies=((document.getElementById('ltHobbies')||{}).value||'').trim();
  if(!S.lifeThesis||typeof S.lifeThesis!=='object')S.lifeThesis={};
  S.lifeThesis.main=main; S.lifeThesis.hobbies=hobbies;
  hideModal('lifeThesisModal');save();
  if(typeof renderTrackOverview==='function')renderTrackOverview();
  try{celebrateTask('🎯 人生主线已更新');}catch(_){}
}
// v6.13.1 仪表盘「本周复利投入」：直接复用长期复利轨道的周时长口径，点击进长期复利轨道。
function renderDashTrackWeek(){
  const host=document.getElementById('dashTrackWeekBody'); if(!host) return;
  const keys=(typeof liveTrackKeys==='function')?liveTrackKeys():Object.keys(LIFE_TRACKS).filter(k=>!LIFE_TRACKS[k].paused);
  const start=monday(), end=(typeof shiftDate==='function')?shiftDate(start,6):start;
  const logs=(S.lifeCompound&&Array.isArray(S.lifeCompound.logs))?S.lifeCompound.logs:[];
  const rows=keys.map(function(k){ return {k:k,t:LIFE_TRACKS[k],min:practiceWeekMinutes(k)}; })
    .filter(function(x){ return x.min>0; }).sort(function(a,b){ return b.min-a.min; });
  if(!rows.length){ host.innerHTML='<div class="dtw-empty">本周还没有复利投入记录，从今天的一个小动作开始。</div>'; return; }
  const total=rows.reduce(function(s,x){return s+x.min;},0);
  const days=new Set();
  logs.forEach(function(x){ if(keys.indexOf(x.key)>=0&&x.d>=start&&x.d<=end&&Number(x.min)>0) days.add(x.d); });
  const max=rows[0].min;
  host.innerHTML='<div class="dtw-total"><span class="dtw-num">'+(total/60).toFixed(1)+'</span><span class="dtw-unit">小时</span><span class="dtw-meta">'+days.size+' 天有投入 · '+rows.length+' 条轨道</span></div>'
    +'<div class="dtw-list">'+rows.map(function(x){
      const pct=Math.max(6,Math.round(x.min/max*100));
      const cls='a-'+String(x.t.a||'MIND').toLowerCase();
      return '<div class="dtw-row '+cls+'"><span class="dtw-ic">'+x.t.ic+'</span><span class="dtw-name">'+escHtml(x.t.n)+'</span><span class="dtw-bar"><i style="width:'+pct+'%"></i></span><span class="dtw-h">'+(x.min/60).toFixed(1)+'h</span></div>';
    }).join('')+'</div>';
}
function gotoCompoundTrack(){
  showPage('longterm');
  try{ switchLtTab('compound'); }catch(e){}
  setTimeout(function(){
    const el=document.getElementById('longPracticeBox')||document.getElementById('gpCompound');
    if(el) el.scrollIntoView({behavior:'smooth',block:'start'});
  },120);
}
