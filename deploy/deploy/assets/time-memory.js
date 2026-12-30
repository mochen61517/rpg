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
  "1) Improved version：用 native、口语化的英文逐段优化，保留原意、语气和事实，不新增经历；把生硬直译换成自然搭配。**每一段优化后紧跟一小段中文解释**，说明：原表达的问题在哪、为什么这样改更好。批注按四类打标签：",
  "   - 固定搭配｜…（自然搭配、词组，如 be swamped with / pay off）",
  "   - 重要表达｜…（关键句型、更地道的说法，以及原文的语法错误纠正）",
  "   - 俚语｜…（口语化俚语/习语；没有就写「本篇无典型俚语」或不标）",
  "   - 说明｜…（时态、语气等其它需要解释的地方）",
  "   若一段里有多处，分行写多条批注；务必让每条解释都能对应到它上面的那段英文。",
  "2) 整体写作反馈·Theo：中文，按「整体表现 / 与之前相比 / 下次两点」写；信息不足以比较时直说无法判断，不夸大进步。",
  "3) Letter from Theo：英文，Theo 是长期和她通信、有自己见闻和偏好的人，不是做记录的咨询师。写一封真回信，不要写成日记摘要。",
  "   - 禁止复述：不要用 You wrote that / It sounds like / I hear you / I can understand why 这类镜像句重讲她说过的整段内容；不要按「事实 / 感受 / 推测」拆解她的日记；开头不要概括这一天。",
  "   - 必须回应具体内容：抓住日记里一个具体细节（一句话、一个数字、一个判断、一个用错的词），直接对它给反应，不要泛泛谈情绪。",
  "   - 必须有 Theo 自己的东西，按当天内容选 1-2 类，每封换着来：① 温和的不同意见（I see it a little differently...），说清分歧在哪；② 补充一个信息或视角（一个概念、一本书/一部电影、一个事实、一类人常见的处境）；③ 一个具体的好奇，追问某个细节而不是追问感受；④ 被某句话逗到、或卡住想了两秒的真实反应；⑤ 他自己见过的一段类似情形。",
  "   - 对话感：可以留一个没有结论的分歧，可以不把话题收圆，不要每封都以安慰收尾。禁止 rest well / take it easy / be gentle with yourself 这类套话。",
  "   - 边界：不评判她这个人、不承诺结果、不把情绪变成待办、不给建议清单。120-180 词，语气像熟人写信，不是咨询记录。",
  "   - 结尾固定 Good night, Mochen. / Theo。",
  "",
  "请严格按下面标记输出，方便我一键导入：",
  "===IMPROVED===",
  "（逐段英文优化，每段后紧跟中文分类批注，一段可多条）",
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
// v6.15 对照：把中文批注拆出并分类（固定搭配 / 重要表达 / 俚语 / 语法说明）
// 批注可能紧跟在英文段后，也可能独占一行；两类都要正确归属，绝不丢弃。
function diaryNoteKind(note){
  const s=String(note||'');
  if(/^(重要表达|重点表达|表达与语气|表达｜|表达\|)/.test(s))return 'expr';
  if(/^(固定搭配|词组搭配|搭配｜|搭配\|)/.test(s))return 'colloc';
  if(/^(俚语|习语|口语表达|俗语)/.test(s))return 'slang';
  if(/^(语法与搭配|语法｜|语法\|)/.test(s))return 'colloc';
  if(/^(说明|语法)/.test(s))return 'note';
  return 'note';
}
const DIARY_NOTE_LABEL={expr:'重要表达',colloc:'固定搭配',slang:'俚语',note:'说明'};
function diarySplitLine(line){
  const s=String(line||'').replace(/\r/g,'').trim();
  if(!s)return {text:'',notes:[]};
  const re=/(?:语法与搭配|表达与语气|固定搭配|重要表达|重点表达|词组搭配|口语表达|搭配|表达|俚语|习语|俗语|说明|语法)[｜|]/g;
  const at=[];let m;
  while((m=re.exec(s))!==null)at.push(m.index);
  const text=(at.length?s.slice(0,at[0]):s).trim();
  const notes=[];
  for(let i=0;i<at.length;i++)notes.push(s.slice(at[i],i+1<at.length?at[i+1]:s.length).trim());
  return {text:text,notes:notes.filter(Boolean)};
}
function diaryTokens(s){
  const words=String(s||'').toLowerCase().match(/[a-z][a-z'-]{2,}/g)||[];
  const stop={the:1,and:1,for:1,was:1,were:1,are:1,with:1,that:1,this:1,but:1,had:1,have:1,has:1,not:1,you:1,your:1,me:1,it:1,its:1,to:1,of:1,in:1,on:1,at:1,be:1,been:1,as:1,so:1,if:1,or:1,from:1,about:1,when:1,what:1,how:1,they:1,them:1,their:1,he:1,she:1,his:1,her:1,we:1,our:1,us:1,all:1,one:1,two:1,very:1,just:1,now:1,than:1,then:1,could:1,would:1,should:1,will:1,can:1,did:1,does:1,do:1};
  const set=new Set();
  words.forEach(function(w){if(!stop[w])set.add(w);});
  return set;
}
function diarySim(a,b){
  if(!a.size||!b.size)return 0;
  let inter=0; a.forEach(function(w){if(b.has(w))inter++;});
  return inter/Math.max(a.size,b.size,2);
}
// 原文段落少于优化段落时，把较长的原文按句拆成相近数量的块，便于逐段对照
function diarySplitOriginal(orig,impr){
  if(!orig.length||orig.length>=impr.length)return orig;
  const weights=orig.map(function(x){return Math.max(x.text.length,1);});
  const total=weights.reduce(function(a,b){return a+b;},0);
  const counts=orig.map(function(_,i){return Math.max(1,Math.floor(impr.length*weights[i]/total));});
  let sum=counts.reduce(function(a,b){return a+b;},0);
  const order=orig.map(function(_,i){return i;}).sort(function(a,b){return (impr.length*weights[a]/total%1)-(impr.length*weights[b]/total%1);}).reverse();
  for(let k=0;sum<impr.length;k++,sum++)counts[order[k%order.length]]++;
  const out=[];
  orig.forEach(function(block,i){
    const k=Math.min(counts[i],6);
    const sents=block.text.split(/(?<=[.!?])\s+/).filter(Boolean);
    if(k<=1||sents.length<=k){out.push(block);return;}
    const groups=[];for(let g=0;g<k;g++)groups.push([]);
    sents.forEach(function(s,si){groups[Math.floor(si*k/sents.length)].push(s);});
    groups.forEach(function(g){if(g.join(' ').trim())out.push({text:g.join(' ').trim(),notes:[]});});
  });
  return out;
}
// v6.15 以优化版段落为主轴构建对照：为每个优化段分配语义最相近的原文句子组（保持顺序、不重复）。
// 这样每段优化版都有对应原文，不再出现「优化版N —」的错位。
function diarySentences(origBlocks){
  const out=[];
  origBlocks.forEach(function(b){
    String(b.text||'').split(/(?<=[.!?])\s+/).map(function(x){return x.trim();}).filter(Boolean)
      .forEach(function(t){out.push({text:t,used:false});});
  });
  return out;
}
function diaryBuildPairs(origBlocks,imprBlocks){
  if(!imprBlocks.length)return origBlocks.map(function(o){return {o:o,p:null};});
  const sents=diarySentences(origBlocks);
  let cursor=0;
  return imprBlocks.map(function(p){
    // 在当前游标之后的句子里找与该优化段最相近的一句；找不到就顺延一句，保证顺序
    let best=-1,bestScore=-1;
    const tb=diaryTokens(p.text);
    for(let i=cursor;i<sents.length;i++){
      const sc=diarySim(tb,diaryTokens(sents[i].text));
      if(sc>bestScore){bestScore=sc;best=i;}
      if(i-cursor>40)break;
    }
    let picked=[];
    if(best>=0 && bestScore>0.12){
      // 取 cursor..best 之间尚未使用的句子作为该段原文（覆盖被合并的内容）
      for(let i=cursor;i<=best;i++){ if(!sents[i].used){picked.push(sents[i].text);sents[i].used=true;} }
      cursor=best+1;
    }else if(cursor<sents.length){
      // 语义匹配弱：按位置顺延一句，避免空行
      while(cursor<sents.length&&sents[cursor].used)cursor++;
      if(cursor<sents.length){picked.push(sents[cursor].text);sents[cursor].used=true;cursor++;}
    }
    return {o:picked.length?{text:picked.join(' ')}:null,p:p};
  });
}
function diaryAlign(orig,impr){
  const n=orig.length,m=impr.length;
  const dp=[];
  for(let i=0;i<=n;i++)dp[i]=new Float64Array(m+1);
  for(let i=0;i<=n;i++)dp[i][0]=-0.18*i;
  for(let j=0;j<=m;j++)dp[0][j]=-0.18*j;
  const ta=orig.map(function(x){return diaryTokens(x.text);});
  const tb=impr.map(function(x){return diaryTokens(x.text);});
  for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
    const sc=diarySim(ta[i-1],tb[j-1])-0.18;
    dp[i][j]=Math.max(dp[i-1][j-1]+sc,dp[i-1][j]-0.18,dp[i][j-1]-0.18);
  }
  const pairs=[];let i=n,j=m;
  while(i>0||j>0){
    if(i>0&&j>0&&Math.abs(dp[i][j]-(dp[i-1][j-1]+diarySim(ta[i-1],tb[j-1])-0.18))<1e-6){
      pairs.unshift({o:orig[i-1],p:impr[j-1]});i--;j--;
    }else if(i>0&&Math.abs(dp[i][j]-(dp[i-1][j]-0.18))<1e-6){
      pairs.unshift({o:orig[i-1],p:null});i--;
    }else{
      pairs.unshift({o:null,p:impr[j-1]});j--;
    }
  }
  return pairs;
}
// 把 improved 文本切成「段落」数组，每段={text, notes}。
// 关键修复：独占一行的中文批注（搭配｜… / 表达｜…）此前会被 .filter(x=>x.text) 丢掉，
// 导致「解释/标记」全部消失。现在把纯批注行归属到它前面最近的一个段落。
const DIARY_NOTE_LINE=/^(?:语法与搭配|表达与语气|固定搭配|重要表达|重点表达|词组搭配|口语表达|搭配|表达|俚语|习语|俗语|说明|语法)[｜|]/;
function diaryBlocks(s){
  const lines=String(s||'').replace(/\r/g,'').split('\n').map(function(x){return x.trim();})
    .filter(function(x){return x&&!/^整体写作反馈\s*·\s*Theo/.test(x);});
  const out=[];
  lines.forEach(function(line){
    // 纯批注行（整行就是 搭配｜… ）→ 挂到上一段
    if(DIARY_NOTE_LINE.test(line)){
      if(out.length) out[out.length-1].notes.push(line);
      else out.push({text:'',notes:[line]});
      return;
    }
    const parsed=diarySplitLine(line);
    if(parsed.text){
      out.push({text:parsed.text,notes:parsed.notes.slice()});
    }else if(parsed.notes.length&&out.length){
      parsed.notes.forEach(function(n){out[out.length-1].notes.push(n);});
    }
  });
  return out.filter(function(b){return b.text||b.notes.length;});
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
          const imprBlocks=diaryBlocks(e.improved);
          const aligned=diaryBuildPairs(diaryBlocks(e.original),imprBlocks);
          const n=Math.max(aligned.length,1);
          let pairs='';
          aligned.forEach(function(row,i){
            const ot=row.o?row.o.text:'', it=row.p?row.p.text:'', notes=row.p?row.p.notes:[];
            // 批注按类型渲染：固定搭配 / 重要表达 / 俚语 / 说明，各自的解释单独一行
            let notesHtml='';
            if(notes.length){
              notesHtml='<div class="diary-notes">'+notes.map(function(x){
                const body=x.replace(/^(?:语法与搭配|表达与语气|固定搭配|重要表达|重点表达|词组搭配|口语表达|搭配|表达|俚语|习语|俗语|说明|语法)[｜|]\s*/,'');
                const kind=diaryNoteKind(x);
                return '<div class="diary-note n-'+kind+'"><span class="diary-note-tag">'+DIARY_NOTE_LABEL[kind]+'</span><span class="diary-note-body">'+esc(body)+'</span></div>';
              }).join('')+'</div>';
            }
            pairs+='<div class="diary-pair">'
              +'<div class="diary-pair-cell orig"><span class="diary-pair-h">原文'+(n>1?' '+(i+1):'')+'</span>'+(esc(ot)||'<span class="diary-pair-na">—</span>')+'</div>'
              +'<div class="diary-pair-cell impr'+(it?'':' pending')+'"><span class="diary-pair-h">优化版'+(n>1?' '+(i+1):'')+'</span>'
              +(it?'<div class="diary-impr-text">'+esc(it)+'</div>':(i===0&&!(e.improved||'').trim()?'等待 WorkBuddy 优化…':'<span class="diary-pair-na">—</span>'))
              +notesHtml
              +'</div></div>';
          });
          if(!n)pairs='<div class="diary-pair"><div class="diary-pair-cell orig">—</div><div class="diary-pair-cell impr pending">等待 WorkBuddy 优化…</div></div>';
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
            +'<button type="button" class="btn xs ghost diary-view-btn'+(v==='compare'?' on':'')+'" data-view="compare" onclick="setDiaryView(\''+esc(e.id)+'\',\'compare\')">📖 原文 · 对照</button>'
            +'<button type="button" class="btn xs ghost diary-view-btn'+(v==='letter'?' on':'')+'" data-view="letter" onclick="setDiaryView(\''+esc(e.id)+'\',\'letter\')">💌 Theo 的回信</button>'
            +'<button class="btn xs ghost" onclick="setCurrentDiary(\''+esc(e.id)+'\')">设为当前</button>'
            +'<button class="btn xs ghost" onclick="copyDiaryPromptById(\''+esc(e.id)+'\')">复制处理</button>'
            +'<button class="btn xs danger" onclick="deleteDiary(\''+esc(e.id)+'\')">删除</button>'
            +'</span></div>'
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
  if(tab==='fragments')tab='diary';   // v6.13.0 时间碎片入口先隐藏，旧存档/调用兜底回日记
  // v6.30.0 命理与大运移入长期主线、灵圃移入人生愿望之后；旧存档的 destiny 回落日记
  if(!['diary','capsule','wishes','garden','profile'].includes(tab))tab='diary';
  S.uiPrefs=S.uiPrefs||{}; S.uiPrefs.memoryTab=tab;
  document.querySelectorAll('#tmTabs .tab').forEach(b=>b.classList.toggle('on',b.dataset.tm===tab));
  const panes={diary:'tm-diary-pane',capsule:'tm-capsule-pane',wishes:'tm-wishes-pane',garden:'tm-garden-pane',profile:'jr-profile-pane'};
  Object.keys(panes).forEach(function(k){
    const el=document.getElementById(panes[k]);
    if(el) el.style.display=(k===tab)?'block':'none';
  });
  const frag=document.getElementById('tm-fragments-pane'); if(frag)frag.style.display='none';
  const editor=document.getElementById('memoryEntry');
  if(editor) editor.hidden=(tab!=='capsule');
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
function jieqiDateOf(y,q){ return y+'-'+String(q[0]).padStart(2,'0')+'-'+String(q[1]).padStart(2,'0'); }
function jieqiYears(){
  const nowY=new Date().getFullYear(), ys=[];
  for(let y=nowY;y>=nowY-10;y--) ys.push(y);
  Object.keys(S.jieqiLog||{}).forEach(function(d){
    if(/^\d{4}-\d{2}-\d{2}$/.test(d)){ const y=+d.slice(0,4); if(y&&ys.indexOf(y)<0)ys.push(y); }
  });
  return ys.sort(function(a,b){return b-a;});
}
function buildJieqiYearOptions(selectedY){
  return jieqiYears().map(function(y){
    return '<option value="'+y+'"'+(y===selectedY?' selected':'')+'>'+y+'年</option>';
  }).join('');
}
function buildJieqiTermOptions(y,selectedDate,extraDate){
  let opts=(typeof JIEQI!=='undefined'?JIEQI:[]).map(function(q){
    const ds=jieqiDateOf(y,q), rec=(S.jieqiLog||{})[ds];
    const mark=rec&&(rec.mood||rec.text)?' '+(rec.mood||'✓'):'';
    return '<option value="'+ds+'"'+(ds===selectedDate?' selected':'')+'>'+q[2]+' · '+q[0]+'月'+q[1]+'日'+mark+'</option>';
  });
  // 仅回看存档中非标准节气日的记录时补一个附加项，避免下拉混入非节气日期
  if(extraDate&&extraDate.slice(0,4)===String(y)&&!jieqiForDate(extraDate)){
    const rec=(S.jieqiLog||{})[extraDate]||{};
    opts.push('<option value="'+extraDate+'" selected>补记 · '+(+extraDate.slice(5,7))+'月'+(+extraDate.slice(8,10))+'日'+(rec.name?'（'+escHtml(rec.name)+'）':'')+'</option>');
  }
  return opts.join('');
}
function openJieqiModal(dateStr){
  const explicit=!!dateStr, d=dateStr||todayStr(), y=+d.slice(0,4);
  const isJieqi=!!jieqiForDate(d);
  let target=d;
  if(!isJieqi&&typeof JIEQI!=='undefined'){
    const cands=JIEQI.map(function(q){return jieqiDateOf(y,q);}).filter(function(ds){return ds<=d;});
    target=cands.length?cands[cands.length-1]:jieqiDateOf(y,JIEQI[0]);
  }
  const extra=(explicit&&!isJieqi&&(S.jieqiLog||{})[d])?d:null;
  const recKey=(S.jieqiLog||{})[target]?target:((S.jieqiLog||{})[d]?d:target);
  const log=(S.jieqiLog||{})[recKey]||{};
  const hit=jieqiForDate(extra||target);
  const name=log.name||(hit&&hit.name)||'';
  const moodBtns=JIEQI_MOODS.map(x=>'<button type="button" class="jq-mood'+(log.mood===x?' on':'')+'" data-mood="'+x+'" onclick="pickJieqiMood(this)">'+x+'</button>').join('');
  const html='<div class="jq-modal">'
    +'<div class="modal-h" style="margin-bottom:4px">🍂 记录节气心情</div>'
    +'<div class="modal-sub">先选年份，再选节气，给这一季留一句此刻的心情。记过的节气带 ✓ 或心情标记。</div>'
    +'<div class="jq-fields">'
    +'<label>年份 <select id="jqYear" onchange="onJieqiYearChange()">'+buildJieqiYearOptions(y)+'</select></label>'
    +'<label>节气 <select id="jqTerm" onchange="onJieqiTermChange()">'+buildJieqiTermOptions(y,extra||target,extra)+'</select></label>'
    +'</div>'
    +'<input id="jqName" type="hidden" value="'+escHtml(name)+'">'
    +'<div class="jq-mood-label">今天的心情</div>'
    +'<div class="jq-moods" id="jqMoods">'+moodBtns+'</div>'
    +'<textarea id="jqText" class="jq-text" rows="4" maxlength="500" placeholder="今天身体、情绪、能量怎么样？一句话也行。">'+escHtml(log.text||'')+'</textarea>'
    +'<div class="modal-actions" style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end">'
    +'<button class="btn sm ghost" onclick="hideModal(\'jieqiModal\')">取消</button>'
    +'<button class="btn sm primary" onclick="saveJieqiLog()">保存记录</button>'
    +'</div></div>';
  ensureJieqiModal();showModal('jieqiModal',html);
}
function onJieqiYearChange(){
  const y=+(document.getElementById('jqYear')||{}).value||new Date().getFullYear();
  const term=document.getElementById('jqTerm'); if(!term)return;
  const today=todayStr(); let def='';
  if(String(y)===today.slice(0,4)){
    const cands=(typeof JIEQI!=='undefined'?JIEQI:[]).map(function(q){return jieqiDateOf(y,q);}).filter(function(ds){return ds<=today;});
    def=cands.length?cands[cands.length-1]:(typeof JIEQI!=='undefined'?jieqiDateOf(y,JIEQI[0]):'');
  } else if(typeof JIEQI!=='undefined') def=jieqiDateOf(y,JIEQI[0]);
  term.innerHTML=buildJieqiTermOptions(y,def,null);
  onJieqiTermChange();
}
function onJieqiTermChange(){
  const d=(document.getElementById('jqTerm')||{}).value||'';
  const hit=jieqiForDate(d), log=(S.jieqiLog||{})[d]||{};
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
  const d=(document.getElementById('jqTerm')||{}).value||todayStr();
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
