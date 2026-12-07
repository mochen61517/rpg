/* 时间记忆：日记工作流（v6.12.0）
   原文 → WorkBuddy 优化版 + 教练回信 → 一起归档（年/月/日）。 */
let diaryCurrentId = '';

function ensureDiary(){
  if(!S.diary || typeof S.diary!=='object' || !S.diary.years || typeof S.diary.years!=='object') S.diary={years:{}};
  return S.diary;
}
function diaryAll(){
  const years=ensureDiary().years, out=[];
  Object.keys(years).sort().forEach(y=>{
    Object.keys(years[y]).sort().forEach(m=>{
      Object.keys(years[y][m]).sort().forEach(d=>{
        (years[y][m][d]||[]).forEach(e=>out.push(e));
      });
    });
  });
  return out;
}
function diarySet(entry){
  const y=entry.d.slice(0,4), m=entry.d.slice(5,7), d=entry.d.slice(8,10);
  const years=ensureDiary().years;
  if(!years[y]) years[y]={};
  if(!years[y][m]) years[y][m]={};
  if(!years[y][m][d]) years[y][m][d]=[];
  const arr=years[y][m][d];
  const i=arr.findIndex(x=>x.id===entry.id);
  if(i>=0) arr[i]=entry; else arr.push(entry);
}
function diaryFind(id){
  return diaryAll().find(x=>x.id===id)||null;
}
function diaryNow(){
  const p=n=>String(n).padStart(2,'0');
  const d=new Date();
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
}
function diaryStamp(){
  const d=new Date(), p=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());
}

/* v6.12.4 日记输入框随内容自动长高：无内部滚动条，高度 = 全文高度 */
function autoGrowDiaryTA(el){
  if(!el) return;
  el.style.height='auto';
  const cs=getComputedStyle(el);
  const min=parseFloat(cs.minHeight)||0;
  const bd=(parseFloat(cs.borderTopWidth)||0)+(parseFloat(cs.borderBottomWidth)||0);
  el.style.height=Math.max(min, el.scrollHeight+bd)+'px';
}
function autoGrowDiaryBoxes(){
  autoGrowDiaryTA(document.getElementById('diaryOriginal'));
  autoGrowDiaryTA(document.getElementById('diaryAIBox'));
}
document.addEventListener('input',function(e){
  if(e.target&&e.target.classList&&e.target.classList.contains('diary-ta')) autoGrowDiaryTA(e.target);
});
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',autoGrowDiaryBoxes);
else autoGrowDiaryBoxes();

function saveDiary(){
  const dateEl=document.getElementById('diaryDate');
  const ta=document.getElementById('diaryOriginal');
  const d=(dateEl&&dateEl.value)||diaryNow();
  const original=(ta&&ta.value||'').trim();
  if(!original){ alert('先写点什么再保存。'); if(ta)ta.focus(); return; }
  const old=diaryCurrentId?diaryFind(diaryCurrentId):null;
  const now=diaryStamp();
  const e=old && old.d===d ? old : {
    id:'diary:'+Date.now()+':'+Math.random().toString(36).slice(2,7),
    d, original:'', improved:'', letter:'', feedback:'',
    createdAt:now, updatedAt:now
  };
  e.original=original; e.updatedAt=now;
  diarySet(e);
  diaryCurrentId=e.id;
  save(); render();
  alert('日记已存入 '+d+'。可以点「复制给 WorkBuddy 处理」了。');
}
function clearDiaryForm(){
  diaryCurrentId='';
  const date=document.getElementById('diaryDate'), ta=document.getElementById('diaryOriginal'), box=document.getElementById('diaryAIBox');
  if(date)date.value=diaryNow();
  if(ta)ta.value='';
  if(box)box.value='';
  autoGrowDiaryBoxes();
}
function setCurrentDiary(id){
  const e=diaryFind(id); if(!e)return;
  diaryCurrentId=id;
  const date=document.getElementById('diaryDate'), ta=document.getElementById('diaryOriginal');
  if(date)date.value=e.d;
  if(ta)ta.value=e.original||'';
  switchTimeMemoryTab('diary');
  autoGrowDiaryTA(ta);
  try{document.getElementById('diaryCompose')?.scrollIntoView({behavior:'smooth',block:'start'});}catch(_){}
}
function deleteDiary(id){
  const e=diaryFind(id); if(!e)return;
  if(!confirm('删除 '+e.d+' 的这篇日记？此操作不可撤销。'))return;
  const y=e.d.slice(0,4), m=e.d.slice(5,7), d=e.d.slice(8,10), years=ensureDiary().years;
  const arr=(years[y]&&years[y][m]&&years[y][m][d])||[];
  const i=arr.findIndex(x=>x.id===id);
  if(i>=0)arr.splice(i,1);
  if(!arr.length && years[y]&&years[y][m]) delete years[y][m][d];
  if(diaryCurrentId===id) clearDiaryForm();
  save(); render();
}

const DIARY_PROMPT_HEAD=[
  "请按飞书文档《Mochen's Dairy》的处理方式，处理下面的英文日记。",
  "",
  "1) Improved version：用 native、口语化的英文整段优化，保留原意、语气和事实，不新增经历；把生硬直译换成自然搭配。关键改写处用简短中文批注：搭配｜… 或 表达｜…。",
  "2) 整体写作反馈·Theo：中文，按「整体表现 / 与之前相比 / 下次两点」写；信息不足以比较时直说无法判断，不夸大进步。",
  "3) Letter from Theo：英文，以积极心理学教练 / 咨询师身份回信。先接住感受，区分事实 / 感受 / 推测；不评判、不承诺结果、不把情绪变成待办。语气温和有边界，结尾 Good night, Mochen. / Theo。",
  "",
  "请严格按下面标记输出，方便我一键导入：",
  "===IMPROVED===",
  "（优化后的英文，含简短中文批注）",
  "===FEEDBACK===",
  "（中文整体写作反馈）",
  "===LETTER===",
  "（Theo 的英文回信）",
  ""
].join('\n');

function diaryCopy(text,msg){
  const done=()=>{ try{ alert(msg); }catch(_){} };
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(()=>diaryCopyFallback(text,done));
  }else diaryCopyFallback(text,done);
}
function diaryCopyFallback(text,done){
  const ta=document.createElement('textarea');
  ta.value=text; ta.style.position='fixed'; ta.style.opacity='0';
  document.body.appendChild(ta); ta.select();
  try{document.execCommand('copy');done();}catch(_){alert('复制失败，请手动复制。');}
  ta.remove();
}
function copyDiaryPrompt(){
  const ta=document.getElementById('diaryOriginal');
  const e=diaryCurrentId?diaryFind(diaryCurrentId):null;
  const original=(ta&&ta.value||'').trim()||(e&&e.original)||'';
  if(!original){ alert('先写日记再复制。'); return; }
  const d=(document.getElementById('diaryDate')||{}).value||(e&&e.d)||diaryNow();
  diaryCopy(DIARY_PROMPT_HEAD+'\nDiary date: '+d+'\n\n'+original,'已复制。粘贴到 WorkBuddy 对话即可。');
}
function copyPendingDiaries(){
  const pending=diaryAll().filter(x=>!(x.improved||'').trim()||!(x.letter||'').trim());
  if(!pending.length){ alert('没有待处理的日记。'); return; }
  const body=pending.map(x=>'--- '+x.d+' ('+x.id+') ---\n'+(x.original||'')).join('\n\n');
  diaryCopy(DIARY_PROMPT_HEAD+'\nBelow are '+pending.length+' diary entries.\n\n'+body,
    '已复制 '+pending.length+' 篇待处理日记。');
}
function importDiaryAI(){
  const e=diaryCurrentId?diaryFind(diaryCurrentId):null;
  if(!e){ alert('请先保存一篇日记，或点下方日记卡片把它设为当前篇。'); return; }
  const raw=(document.getElementById('diaryAIBox')||{}).value||'';
  if(!raw.trim()){ alert('先粘贴 WorkBuddy 返回的内容。'); return; }
  const pick=(name,next)=>{
    const re=new RegExp('==='+name+'===\\s*([\\s\\S]*?)(?=(?:==='+next+'===)|$)','i');
    const m=raw.match(re); return m?m[1].trim():'';
  };
  const improved=pick('IMPROVED','FEEDBACK'), feedback=pick('FEEDBACK','LETTER'), letter=pick('LETTER','END');
  if(!improved&&!letter){ alert('没识别到 ===IMPROVED=== / ===LETTER=== 标记，请检查粘贴内容。'); return; }
  if(improved)e.improved=improved;
  if(letter)e.letter=letter;
  if(feedback)e.feedback=feedback;
  e.updatedAt=diaryStamp();
  diarySet(e); save(); render();
  alert('已把优化版与回信填回 '+e.d+'。');
}

// 从飞书《Mochen's Dairy》等历史 JSON 批量导入：[{d,original,improved,letter,feedback}]
// 去重键：日期 + 原文前 80 字。重复导入不会生成双份。
function importDiaryHistory(input){
  const f=input&&input.files&&input.files[0]; if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>{
    let rows;
    try{ rows=JSON.parse(rd.result); }catch(e){ alert('文件不是有效的 JSON。'); input.value=''; return; }
    if(!Array.isArray(rows)){ alert('文件格式应为日记数组。'); input.value=''; return; }
    const stamp=diaryStamp();
    let added=0,skipped=0;
    rows.forEach(r=>{
      const d=String(r.d||''), orig=String(r.original||'').trim();
      if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!orig){ skipped++; return; }
      const sig=o=>String(o||'').trim().slice(0,80);
      const exists=diaryAll().some(x=>x.d===d&&sig(x.original)===sig(orig));
      if(exists){ skipped++; return; }
      diarySet({
        id:'diary:history:'+Date.now()+':'+Math.random().toString(36).slice(2,7),
        d, original:orig,
        improved:String(r.improved||'').trim(),
        letter:String(r.letter||'').trim(),
        feedback:String(r.feedback||'').trim(),
        createdAt:stamp, updatedAt:stamp
      });
      added++;
    });
    input.value='';
    if(added){ save(); render(); }
    alert('历史日记导入完成：新增 '+added+' 篇，跳过 '+skipped+' 篇（重复或格式不符）。');
  };
  rd.readAsText(f,'utf-8');
}

/* 归档卡片 UI 态：默认按日期折叠；展开后两个视图（原文对照 / Theo 回信） */
const diaryOpenIds={};    // {entryId:true} 当前展开的日期
const diaryViewState={};  // {entryId:'compare'|'letter'}
function rememberDiaryOpen(id,el){ diaryOpenIds[id]=!!el.open; }
function setDiaryView(id,view){
  diaryViewState[id]=view;
  const host=document.getElementById('diaryView-'+id); if(!host)return;
  host.querySelectorAll('.diary-view').forEach(function(n){n.hidden=n.dataset.view!==view;});
  host.querySelectorAll('.diary-view-btn').forEach(function(b){b.classList.toggle('on',b.dataset.view===view);});
}
// 把原文/优化版按「一段原文 → 一段优化」拆块；中文批注行并入上一段
function diaryBlocks(s){
  const lines=String(s||'').replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean);
  const out=[];
  lines.forEach(function(line){
    if(/^(搭配|表达|说明|语法|语法与搭配)[｜|]/.test(line)&&out.length) out[out.length-1]+='\n'+line;
    else out.push(line);
  });
  return out;
}
function renderDiary(){
  const box=document.getElementById('diaryArchive'); if(!box)return;
  const dateEl=document.getElementById('diaryDate'); if(dateEl&&!dateEl.value)dateEl.value=diaryNow();
  const years=ensureDiary().years;
  const ys=Object.keys(years).sort().reverse();
  if(!ys.length){
    box.innerHTML='<div class="panel"><div class="hint">还没有日记。上面用英语写下第一篇吧。</div></div>';
    return;
  }
  const esc=s=>escHtml(String(s||''));
  let html='';
  ys.forEach(y=>{
    const months=Object.keys(years[y]).sort().reverse();
    html+='<details class="diary-year" open><summary>'+esc(y)+' 年</summary>';
    months.forEach(m=>{
      const days=Object.keys(years[y][m]).sort().reverse();
      html+='<details class="diary-month" open><summary>'+Number(m)+' 月</summary>';
      days.forEach(d=>{
        (years[y][m][d]||[]).slice().reverse().forEach(e=>{
          const pending=!(e.improved||'').trim()||!(e.letter||'').trim();
          const v=diaryViewState[e.id]||'compare';
          const origBlocks=diaryBlocks(e.original), imprBlocks=diaryBlocks(e.improved);
          const n=Math.max(origBlocks.length,imprBlocks.length,1);
          let pairs='';
          for(let i=0;i<n;i++){
            const ot=origBlocks[i]||'', it=imprBlocks[i]||'';
            pairs+='<div class="diary-pair">'
              +'<div class="diary-pair-cell orig"><span class="diary-pair-h">原文'+(n>1?' '+(i+1):'')+'</span>'+(esc(ot)||'—')+'</div>'
              +'<div class="diary-pair-cell impr'+(it?'':' pending')+'"><span class="diary-pair-h">优化版'+(n>1?' '+(i+1):'')+'</span>'
              +(it?esc(it):(i===0&&!(e.improved||'').trim()?'等待 WorkBuddy 优化…':'—'))+'</div></div>';
          }
          const compare=pairs+((e.feedback||'').trim()
            ?'<details class="diary-feedback-fold"><summary>整体写作反馈 · Theo</summary><div>'+esc(e.feedback)+'</div></details>':'');
          const letter='<div class="diary-letter'+((e.letter||'').trim()?'':' pending')+'">'
            +(esc(e.letter)||'等待回信…')+'</div>';
          html+='<details class="diary-card"'+(diaryOpenIds[e.id]?' open':'')
            +' ontoggle="rememberDiaryOpen(\''+esc(e.id)+'\',this)">'
            +'<summary class="diary-chip"><span class="diary-chip-date">'+esc(e.d)+'</span>'
            +'<span class="diary-chip-meta">'+(pending?'待 WorkBuddy 处理':'已整理')+' · 更新 '+esc(e.updatedAt||'')+'</span>'
            +'</summary>'
            +'<div class="diary-card-body" id="diaryView-'+esc(e.id)+'">'
            +'<div class="diary-card-head"><span class="diary-card-actions">'
            +'<button class="btn xs ghost" onclick="setCurrentDiary(\''+esc(e.id)+'\')">设为当前</button>'
            +'<button class="btn xs ghost" onclick="copyDiaryPromptById(\''+esc(e.id)+'\')">复制处理</button>'
            +'<button class="btn xs danger" onclick="deleteDiary(\''+esc(e.id)+'\')">删除</button>'
            +'</span></div>'
            +'<div class="diary-view-tabs">'
            +'<button type="button" class="btn xs diary-view-btn'+(v==='compare'?' on':'')+'" data-view="compare" onclick="setDiaryView(\''+esc(e.id)+'\',\'compare\')">📖 原文 · 对照</button>'
            +'<button type="button" class="btn xs diary-view-btn'+(v==='letter'?' on':'')+'" data-view="letter" onclick="setDiaryView(\''+esc(e.id)+'\',\'letter\')">💌 Theo 的回信</button>'
            +'</div>'
            +'<div class="diary-view" data-view="compare"'+(v==='compare'?'':' hidden')+'>'+compare+'</div>'
            +'<div class="diary-view" data-view="letter"'+(v==='letter'?'':' hidden')+'>'+letter+'</div>'
            +'</div></details>';
        });
      });
      html+='</details>';
    });
    html+='</details>';
  });
  box.innerHTML=html;
}
function copyDiaryPromptById(id){
  const e=diaryFind(id); if(!e)return;
  diaryCopy(DIARY_PROMPT_HEAD+'\nDiary date: '+e.d+'\n\n'+(e.original||''),'已复制 '+e.d+' 的日记。');
}

function switchTimeMemoryTab(tab,adjustEditor=true,persist=true){
  if(!['diary','fragments','capsule','wishes'].includes(tab))tab='diary';
  S.uiPrefs=S.uiPrefs||{}; S.uiPrefs.memoryTab=tab;
  document.querySelectorAll('#tmTabs .tab').forEach(b=>b.classList.toggle('on',b.dataset.tm===tab));
  ['diary','fragments','capsule','wishes'].forEach(k=>{
    const el=document.getElementById('tm-'+k+'-pane');
    if(el) el.style.display=(k===tab)?'block':'none';
  });
  const editor=document.getElementById('memoryEntry');
  if(editor) editor.hidden=!(tab==='fragments'||tab==='capsule');
  if(adjustEditor){
    if(tab==='capsule')memoryEntryKind='letter';
    else if(tab==='fragments'&&memoryEntryKind==='letter')memoryEntryKind='fragment';
  }
  const select=document.getElementById('memoryEntryKind'); if(select)select.value=memoryEntryKind;
  document.querySelectorAll('[data-memory-form]').forEach(n=>n.hidden=n.dataset.memoryForm!==memoryEntryKind);
  if(tab==='diary'){ try{ autoGrowDiaryBoxes(); }catch(_){} }
  if(persist)save();
}

/* ===== v6.12.3 节气心情记录 =====
   每个节气当天弹窗提示填写心情；收集册「走过的节气」chip 可点击回看/补记。
   数据存 S.jieqiLog[date]={name,el,mood,text,ts}。 */
const JIEQI_MOODS=['😊','🙂','😐','😔','😴','🥳','😌'];
function todayJieqi(){
  const now=new Date(), m=now.getMonth()+1, d=now.getDate();
  if(typeof JIEQI==='undefined')return null;
  for(let i=0;i<JIEQI.length;i++){
    const q=JIEQI[i];
    if(q[0]===m && q[1]===d) return {name:q[2],el:q[3],m:q[0],d:q[1]};
  }
  return null;
}
function jieqiForDate(dateStr){
  if(!dateStr||typeof JIEQI==='undefined')return null;
  const md=dateStr.slice(5), mm=+md.slice(0,2), dd=+md.slice(3,5);
  return JIEQI.filter(q=>q[0]===mm&&q[1]===dd).map(q=>({name:q[2],el:q[3]}))[0]||null;
}
function ensureJieqiModal(){
  let m=document.getElementById('jieqiModal');
  if(!m){
    m=document.createElement('div');m.id='jieqiModal';m.className='modal-mask';m.style.display='none';
    m.innerHTML='<div class="modal" style="width:min(480px,94vw)"><div class="modal-x" onclick="hideModal(\'jieqiModal\')">×</div><div class="modal-body" id="jieqiModalBody"></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click',function(e){if(e.target===m)hideModal('jieqiModal');});
  }
  return m;
}
function openJieqiModal(dateStr){
  const d=dateStr||todayStr();
  const hit=jieqiForDate(d)||todayJieqi();
  const log=(S.jieqiLog||{})[d]||{};
  const name=log.name||(hit&&hit.name)||'';
  const el=log.el||(hit&&hit.el)||'';
  const isJieqi=!!jieqiForDate(d);
  const moodBtns=JIEQI_MOODS.map(x=>'<button type="button" class="jq-mood'+(log.mood===x?' on':'')+'" data-mood="'+x+'" onclick="pickJieqiMood(this)">'+x+'</button>').join('');
  const dateOpts=buildJieqiDateOptions(d);
  const html='<div class="jq-modal">'
    +'<div class="modal-h" style="margin-bottom:4px">🍂 '+(isJieqi?'今日节气 · ':'记录节气心情 · ')+escHtml(d.slice(0,4)+' '+(name||'选一个节气'))+'</div>'
    +'<div class="modal-sub">'+(isJieqi?'今天是节气。留一句此刻的心情，给这一季做个记号。':'非节气日也能补记：选日期与节气，写下当天状态。')+'</div>'
    +'<div class="jq-fields">'
    +'<label>日期 <select id="jqDate" onchange="onJieqiDateChange()">'+dateOpts+'</select></label>'
    +'<label>节气 <input id="jqName" value="'+escHtml(name)+'" placeholder="如：大雪" '+(isJieqi?'readonly':'')+'></label>'
    +'</div>'
    +'<div class="jq-mood-label">今天的心情</div>'
    +'<div class="jq-moods" id="jqMoods">'+moodBtns+'</div>'
    +'<textarea id="jqText" class="jq-text" rows="4" maxlength="500" placeholder="今天身体、情绪、能量怎么样？一句话也行。">'+escHtml(log.text||'')+'</textarea>'
    +'<div class="modal-actions" style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">'
    +'<button class="btn sm ghost" onclick="hideModal(\'jieqiModal\')">取消</button>'
    +'<button class="btn sm primary" onclick="saveJieqiLog()">保存记录</button>'
    +'</div></div>';
  ensureJieqiModal();showModal('jieqiModal',html);
}
function buildJieqiDateOptions(selected){
  const seen={};
  const now=new Date(), yr=now.getFullYear();
  if(typeof JIEQI!=='undefined')JIEQI.forEach(function(q){
    const ds=yr+'-'+String(q[0]).padStart(2,'0')+'-'+String(q[1]).padStart(2,'0');
    seen[ds]=q[2];
  });
  Object.keys(S.jieqiLog||{}).forEach(function(d){if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&S.jieqiLog[d].name)seen[d]=S.jieqiLog[d].name;});
  if(selected&&!/^\d{4}-\d{2}-\d{2}$/.test(selected))selected='';
  const keys=Object.keys(seen).sort().reverse();
  if(selected&&!keys.includes(selected))keys.push(selected);
  const p=n=>String(n).padStart(2,'0');
  return keys.map(function(d){
    const q=jieqiForDate(d);
    return '<option value="'+d+'"'+(d===selected?' selected':'')+'>'+d.slice(0,4)+'年'+(+d.slice(5,7))+'月'+(+d.slice(8,10))+'日 · '+escHtml(seen[d]||(q&&q.name)||'节气')+'</option>';
  }).join('');
}
function onJieqiDateChange(){
  const d=(document.getElementById('jqDate')||{}).value||'';
  const hit=jieqiForDate(d);
  const log=(S.jieqiLog||{})[d]||{};
  const nameEl=document.getElementById('jqName'), textEl=document.getElementById('jqText');
  if(nameEl)nameEl.value=log.name||(hit&&hit.name)||'';
  if(textEl)textEl.value=log.text||'';
  document.querySelectorAll('#jqMoods .jq-mood').forEach(function(b){
    b.classList.toggle('on',b.dataset.mood===(log.mood||''));
  });
}
function pickJieqiMood(btn){
  document.querySelectorAll('#jqMoods .jq-mood').forEach(function(b){b.classList.remove('on');});
  btn.classList.add('on');
}
function saveJieqiLog(){
  const d=(document.getElementById('jqDate')||{}).value||todayStr();
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)){alert('请先选一个日期。');return;}
  const name=((document.getElementById('jqName')||{}).value||'').trim();
  if(!name){alert('节气名不能为空。');return;}
  const on=document.querySelector('#jqMoods .jq-mood.on');
  const mood=on?on.dataset.mood:'';
  const text=((document.getElementById('jqText')||{}).value||'').trim();
  if(!mood&&!text){alert('选一个心情，或写点什么再保存。');return;}
  if(!S.jieqiLog||typeof S.jieqiLog!=='object')S.jieqiLog={};
  const hit=jieqiForDate(d);
  S.jieqiLog[d]={name:name,el:(hit&&hit.el)||'',mood:mood,text:text,ts:new Date().toISOString()};
  hideModal('jieqiModal');save();render();
  try{celebrateTask('🍂 '+name+' 的心情已记录');}catch(_){}
}
// 节气当天首次进入时间记忆页时自动弹窗提示（同一会话/当天只弹一次，不写入存档）
let _jieqiPromptedSession='';
function maybePromptJieqi(){
  const hit=todayJieqi(); if(!hit)return;
  const d=todayStr();
  if((S.jieqiLog||{})[d])return;
  if(_jieqiPromptedSession===d)return;
  _jieqiPromptedSession=d;
  setTimeout(function(){openJieqiModal(d);},600);
}
