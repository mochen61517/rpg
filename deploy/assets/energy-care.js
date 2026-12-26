/* ============================================================
   v6.15.0 精力管理（今日行动 → 精力管理 tab）
   活力值 = 精神状态：睡眠 40% + 唱歌 15% + 钢琴 10% + 阅读 20% + 冥想/呼吸 15%
   体力值 = 身体状态：睡眠 30% + 力量 25% + 拉伸 15% + 羽毛球 20% + 补剂 10%
   0–100，健康基准 70；数据来自近 7 天复利轨道 / 补剂 / 每日习惯 + 睡眠手动录入。
   ============================================================ */
(function(){
  'use strict';

  // ---------- 维度配置 ----------
  // key 对应 lifeCompound.logs 的 track key；type=track|supp|habit|sleep
  const VITAL = [
    {key:'sleep',  n:'睡眠质量', type:'sleep', w:0.40},
    {key:'singing',n:'唱歌',     type:'track', w:0.15},
    {key:'piano',  n:'钢琴',     type:'track', w:0.10},
    {key:'reading',n:'阅读',     type:'track', w:0.20},
    {key:'meditation',n:'冥想呼吸',type:'track', w:0.15}
  ];
  const STRENGTH = [
    {key:'sleep',   n:'睡眠质量', type:'sleep', w:0.30},
    {key:'strength',n:'力量训练', type:'track', w:0.25},
    {key:'stretch', n:'拉伸',     type:'track', w:0.15},
    {key:'badminton',n:'羽毛球',  type:'track', w:0.20},
    {key:'supps',   n:'补剂打卡', type:'supp',  w:0.10}
  ];
  // 各轨道「达标」周目标（分钟/周）；达成度=实际/目标，封顶 1.2（超额略加分）
  const TRACK_GOAL = {
    singing:70, piano:60, reading:120, meditation:70,
    strength:90, stretch:60, badminton:120
  };

  // ---------- 数据读取 ----------
  function logs(){ return (S.lifeCompound&&S.lifeCompound.logs)||[]; }
  function weekDates(){
    const start=monday(); const out=[];
    for(let i=0;i<7;i++)out.push(shiftDate(start,i));
    return out;
  }
  function minutesBetween(dates,key){
    const set={}; dates.forEach(function(d){set[d]=1;});
    return logs().filter(function(x){return x.key===key&&set[x.d];}).reduce(function(n,x){return n+(+x.min||0);},0);
  }
  function daysWithMinutes(dates,key){
    const set={}; dates.forEach(function(d){set[d]=1;});
    const hit={}; logs().forEach(function(x){if(x.key===key&&set[x.d]&&(+x.min||0)>0)hit[x.d]=1;});
    return Object.keys(hit).length;
  }
  function suppRate(dates){
    // 补剂：近 7 天里，有任意补剂打卡的天数占比
    if(!dates.length)return 0;
    let hit=0;
    dates.forEach(function(d){
      const any=(S.supps||[]).some(function(x){return isDone(x,d);});
      if(any)hit++;
    });
    return hit/dates.length;
  }
  function sleepScore(dates){
    // 返回 {score, count, detail}；无记录返回 null
    const sleeps=(S.energyCare&&S.energyCare.sleeps)||{};
    const recs=dates.map(function(d){return {d:d,s:sleeps[d]};}).filter(function(x){return x.s&&x.s.hours>0;});
    if(!recs.length)return null;
    let sum=0;
    recs.forEach(function(x){
      const s=x.s, h=+s.hours||0;
      let sc=0;
      // v7.1.2 对齐 Apple 睡眠分口径，整体偏宽松：
      // 时长 50% · 深睡 20% · 清醒次数 10% · 清醒时长 20%
      // 时长：7.5h 满分，每偏离 1h 扣 10
      const dur=Math.max(0,100-Math.abs(h-7.5)*10);
      // 深睡：占比 >=15% 满分；未填按 75 分（不重罚）
      let deep=75;
      if(s.deep!=null && h>0){ const ratio=(+s.deep)/h; deep=Math.min(100,Math.max(0,ratio/0.15*100)); }
      // 清醒次数：1 次以内属正常不扣分，超出每次扣 5
      let awake=100;
      if(s.awakeN!=null) awake=Math.max(0,100-Math.max(0,(+s.awakeN)-1)*5);
      // 清醒总时长：<=20min 满分，超出每分钟扣 0.5
      let awakeMin=100;
      if(s.awakeMin!=null) awakeMin=Math.max(0,100-Math.max(0,(+s.awakeMin)-20)*0.5);
      sc=dur*0.50+deep*0.20+awake*0.10+awakeMin*0.20;
      sum+=Math.max(0,Math.min(100,sc));
    });
    return {score:sum/recs.length,count:recs.length};
  }

  // ---------- 核心计算 ----------
  // 维度达成度 0..1.2 → 分数贡献；整体基准 70：达成度约 0.85 时接近 70
  function dimScore(type,key,dates,weekGoal){
    if(type==='sleep'){
      const ss=sleepScore(dates);
      return ss?ss.score/100:0.85; // 无睡眠记录按基准处理，不惩罚也不虚高
    }
    if(type==='supp'){
      const r=suppRate(dates);
      return Math.min(1.2,r/0.85); // 7天里 6 天打卡 ≈ 达标
    }
    // track：按周目标达成度
    const min=minutesBetween(dates,key);
    const goal=weekGoal||TRACK_GOAL[key]||60;
    return Math.min(1.2,min/goal);
  }
  function computeScore(cfg,dates){
    let total=0, details=[], wsum=0;
    cfg.forEach(function(d){
      const attain=dimScore(d.type,d.key,dates,d.goal);
      // 映射：达成度 0→40分, 0.85→70, 1.2→100（线性）
      let score;
      if(attain<=0.85) score=40+(attain/0.85)*30;
      else score=70+((attain-0.85)/(1.2-0.85))*30;
      score=Math.max(0,Math.min(100,score));
      total+=score*d.w; wsum+=d.w;
      details.push({key:d.key,n:d.n,w:d.w,attain:attain,score:score});
    });
    const value=Math.round(total/wsum);
    return {value,details};
  }
  function level(v){
    if(v>=85)return {t:'充盈',cls:'good'};
    if(v>=70)return {t:'良好',cls:'ok'};
    if(v>=55)return {t:'偏低',cls:'low'};
    return {t:'透支',cls:'bad'};
  }

  // ---------- 预估完成某建议后的分值增益 ----------
  // 模拟往当天日志注入 minutes 后重算 cfg 分值，返回增量（与实际完成时口径一致）
  function gainOf(cfg,key,minutes,dates){
    const before=computeScore(cfg,dates).value;
    const d=dates[dates.length-1];
    const fake={key:key,d:d,min:minutes,src:'preview',a:''};
    logs().push(fake);
    const after=computeScore(cfg,dates).value;
    logs().pop();
    return after-before;
  }
  // 某维度离周目标还差多少分钟（用于建议按钮上写明「完成 X 分钟」）
  function gapMin(key){
    const goal=TRACK_GOAL[key]||60;
    const have=minutesBetween(weekDates(),key);
    return Math.max(5,Math.round(goal-have));
  }
  // 已完成建议（按当天，跨天自动失效）
  function doneIds(){
    const d=todayStr(),done=(S.energyCare&&S.energyCare.done)||{};
    return Array.isArray(done[d])?done[d]:[];
  }
  function isDoneTip(id){ return doneIds().indexOf(id)>=0; }

  // ---------- 建议生成 ----------
  // 每条建议带动作元数据：act=track(记复利时间)|sleep(去录睡眠)|ack(知道了)
  // track 类：key=轨道 key，val=vit|str，min=单次建议分钟数；点击「完成」走 addLifePractice 同步成长值+复利轨道
  function makeAdvice(vit,str,dates){
    const tips=[];
    const find=(res,key)=>res.details.filter(function(x){return x.key===key;})[0];
    const ss=sleepScore(dates);
    if(!ss){
      tips.push({id:'sleep-miss',act:'sleep',ic:'😴',t:'补录睡眠',d:'还没有睡眠记录。建议录入近几天的入睡/起床时间、深睡时长与清醒次数——睡眠同时是活力值和体力值的最大权重项（40% / 30%），不录会明显拉低判断准确度。'});
    }else if(ss.score<60){
      tips.push({id:'sleep-low',act:'sleep',ic:'😴',t:'优先修复睡眠',d:'近 '+ss.count+' 天睡眠得分 '+Math.round(ss.score)+'，偏低。目标：每天 7–7.5 小时、深睡占比 ≥15%、夜醒不超过 1 次。稳定的深睡是体力和情绪恢复的地基，比多打卡任何一项都划算。'});
    }
    // 活力侧
    const sing=find(vit,'singing'), read=find(vit,'reading'), med=find(vit,'meditation');
    if(med&&med.attain<0.6){
      tips.push({id:'meditation',act:'track',key:'meditation',val:'vit',min:15,ic:'🧘',t:'加冥想/呼吸',d:'近一周冥想或呼吸练习不足。建议每天 10–15 分钟腹式呼吸或正念冥想，每周至少 4 次——规律的低强度呼吸训练能降低交感神经张力，对压力期的情绪稳定有直接帮助。'});
    }
    if(read&&read.attain<0.6){
      tips.push({id:'reading',act:'track',key:'reading',val:'vit',min:20,ic:'📖',t:'恢复阅读节奏',d:'近一周阅读不足 '+TRACK_GOAL.reading+' 分钟。建议每天 15–20 分钟、每周累计 2 小时以上——轻量阅读是低成本的精神恢复方式，尤其适合用脑过载后的切换。'});
    }
    if(sing&&sing.attain<0.6){
      tips.push({id:'singing',act:'track',key:'singing',val:'vit',min:15,ic:'🎤',t:'开嗓放松',d:'近一周唱歌不足。建议每周 1–2 次、每次 15 分钟以上——唱歌同时锻炼呼吸肌和释放情绪，对你这样的高压备考/工作期是很好的免费调节。'});
    }
    // 体力侧
    const st=find(str,'strength'), bad=find(str,'badminton'), str2=find(str,'stretch');
    if(st&&st.attain<0.6){
      tips.push({id:'strength',act:'track',key:'strength',val:'str',min:30,ic:'🏋️',t:'补力量训练',d:'近一周力量训练不足 '+TRACK_GOAL.strength+' 分钟。建议每周 2 次、每次 30–45 分钟——维持肌肉量和基础代谢，是长期体力和体态的根基，也支撑你的羽毛球表现。'});
    }else if(st&&st.attain>1.1){
      tips.push({id:'strength-over',act:'ack',ic:'🏋️',t:'力量略过量',d:'本周力量训练已达标的 120% 以上。高强度力量后需 48 小时恢复，注意别连着两天练同一肌群，避免累积疲劳。'});
    }
    if(bad&&bad.attain<0.6){
      tips.push({id:'badminton',act:'track',key:'badminton',val:'str',min:60,ic:'🏸',t:'增加羽毛球',d:'近一周羽毛球不足 '+TRACK_GOAL.badminton+' 分钟。建议每周至少 1–2 次、每次 60 分钟——作为高强度有氧，它能维持心肺功能，也是你情绪和社交的正向来源。'});
    }
    if(str2&&str2.attain<0.6){
      tips.push({id:'stretch',act:'track',key:'stretch',val:'str',min:10,ic:'🤸',t:'加拉伸',d:'近一周拉伸不足。建议每天 5–10 分钟、重点颈肩髋——力量与羽毛球日尤其要拉伸，能缓解僵硬、降低伤病概率。'});
    }
    // 补剂
    const sup=find(str,'supps');
    if(sup&&sup.attain<0.6){
      tips.push({id:'supps',act:'ack',ic:'💊',t:'补剂规律',d:'近一周补剂打卡不足 6 天。补剂的效果依赖长期稳定摄入，漏服比剂量不足更影响结果——把打卡绑在固定时点（如早餐后）最容易坚持。'});
    }
    // 综合：两项都低
    if(vit.value<60&&str.value<60){
      tips.unshift({id:'balance',act:'ack',ic:'🌿',t:'先做减法',d:'活力与体力都偏低，说明近期负荷大于恢复。这周先不新增任务，把睡眠、1 次力量、1 次羽毛球、每天 10 分钟呼吸做到即可，其余允许放下。'});
    }
    if(!tips.length)tips.push({id:'keep',act:'ack',ic:'✅',t:'保持节奏',d:'各项都在合理区间，没有明显短板。维持现在的睡眠、运动和休息节律就好，不必再加码。'});
    // 过滤当天已完成的
    return tips.filter(function(t){return !isDoneTip(t.id);});
  }

  // ---------- 趋势数据（按周 / 月切片） ----------
  function sliceDates(mode,offset){
    // mode='week' 取第 offset 周（0=本周，-1=上周…）的 7 天；'month' 取第 offset 月的全部天
    const out=[];
    if(mode==='week'){
      const start=shiftDate(monday(),offset*7);
      for(let i=0;i<7;i++)out.push(shiftDate(start,i));
    }else{
      const now=new Date(); now.setDate(1); now.setMonth(now.getMonth()+offset);
      const y=now.getFullYear(),mo=now.getMonth();
      const last=new Date(y,mo+1,0).getDate();
      for(let i=1;i<=last;i++)out.push(y+'-'+String(mo+1).padStart(2,'0')+'-'+String(i).padStart(2,'0'));
    }
    return out;
  }
  function trendSeries(mode){
    const n=mode==='week'?8:6;
    const out=[];
    for(let k=n-1;k>=0;k--){
      const dates=sliceDates(mode,-k);
      const v=computeScore(VITAL,dates), s=computeScore(STRENGTH,dates);
      const label=mode==='week'?dates[0].slice(5):dates[0].slice(0,7);
      out.push({label,vit:v.value,str:s.value});
    }
    return out;
  }

  // ---------- 渲染 ----------
  let careRange='week'; // 全局趋势切片
  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function scoreRing(value,cls,label){
    const pct=Math.max(0,Math.min(100,value));
    const color=cls==='good'?'#3fa578':cls==='ok'?'#e8932f':cls==='low'?'#e0a94a':'#d9534f';
    return '<div class="ec-ring-wrap">'
      +'<div class="ec-ring ec-'+cls+'" style="--ec-color:'+color+';--ec-pct:'+pct+'%">'
      +'<div class="ec-ring-in"><b>'+value+'</b><span>/100</span></div></div>'
      +'<div class="ec-ring-lab">'+label+'</div></div>';
  }
  function sparkline(series){
    // 双折线 SVG：活力(绿) / 体力(橙)
    const W=560,H=150,pad=28;
    if(!series.length)return '';
    const x=i=>pad+(W-2*pad)*(series.length===1?0.5:i/(series.length-1));
    const y=v=>H-pad-(H-2*pad)*(v/100);
    const line=(key,color)=>series.map(function(s,i){return (i?'L':'M')+x(i).toFixed(1)+' '+y(s[key]).toFixed(1);}).join(' ');
    let g='';
    for(let v=0;v<=100;v+=25){ g+='<line x1="'+pad+'" y1="'+y(v)+'" x2="'+(W-pad)+'" y2="'+y(v)+'" stroke="var(--line)" stroke-width="1"/><text x="4" y="'+(y(v)+4)+'" font-size="10" fill="var(--dim)">'+v+'</text>'; }
    const dots=series.map(function(s,i){
      return '<circle cx="'+x(i)+'" cy="'+y(s.vit)+'" r="3" fill="#3fa578"><title>'+s.label+' 活力 '+s.vit+'</title></circle>'
        +'<circle cx="'+x(i)+'" cy="'+y(s.str)+'" r="3" fill="#e8932f"><title>'+s.label+' 体力 '+s.str+'</title></circle>'
        +'<text x="'+x(i)+'" y="'+(H-8)+'" font-size="10" fill="var(--dim)" text-anchor="middle">'+esc(s.label)+'</text>';
    }).join('');
    return '<svg class="ec-spark" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid meet">'+g
      +'<path d="'+line('vit','#3fa578')+'" fill="none" stroke="#3fa578" stroke-width="2.5"/>'
      +'<path d="'+line('str','#e8932f')+'" fill="none" stroke="#e8932f" stroke-width="2.5"/>'
      +dots+'</svg>';
  }
  function breakdownTable(res){
    const maxW=Math.max.apply(null,res.details.map(function(x){return x.w;}));
    return '<div class="ec-bd-head"><span>维度</span><span>权重</span><span>达成度</span><span>得分</span><span>影响</span></div>'
      +res.details.map(function(x){
        const plus=x.score>=70, d=Math.round((x.score-70)*x.w);
        return '<div class="ec-bd-row">'
          +'<span class="ec-bd-n">'+esc(x.n)+'</span>'
          +'<span class="ec-bd-w">'+Math.round(x.w*100)+'%</span>'
          +'<span class="ec-bd-bar"><i style="width:'+Math.min(100,x.attain/1.2*100)+'%"></i></span>'
          +'<span class="ec-bd-s '+(plus?'up':'down')+'">'+Math.round(x.score)+'</span>'
          +'<span class="ec-bd-d '+(d>=0?'up':'down')+'">'+(d>=0?'+':'')+d+'</span>'
          +'</div>';
      }).join('');
  }
  function adviceHint(tips){
    const done=doneIds().length, n=tips.length;
    if(!n) return '';
    return '共 '+n+' 条'+(done?(' · 今天已完成 '+done+' 条'):'')+' · 完成后记录时间并同步成长值';
  }
  function adviceCard(t,vit,str,dates){
    let op='';
    if(t.act==='track'){
      const cfg=t.val==='vit'?VITAL:STRENGTH;
      const gain=gainOf(cfg,t.key,t.min,dates);
      const vname=t.val==='vit'?'活力':'体力';
      const f=(t.val==='vit'?VITAL:STRENGTH).filter(function(x){return x.key===t.key;})[0];
      const tname=f?f.n:t.key;
      const a=(typeof LIFE_TRACKS!=='undefined'&&LIFE_TRACKS[t.key]||{}).a;
      const bonus=(typeof equipBonusFor==='function'?equipBonusFor(a):0)+(typeof skillBonusFor==='function'?skillBonusFor(a):0);
      const xp=Math.round(t.min*(1+bonus));
      op='<div class="ec-tip-op">'
        +'<button class="ec-tip-go" onclick="ecDoneTip(\''+t.id+'\')">✅ 完成 '+esc(tname)+' '+t.min+' 分钟 · '+vname+' +'+Math.max(1,gain)+' 分</button>'
        +'<span class="ec-tip-gain">约 +'+xp+' 成长值 · 同步复利轨道</span></div>';
    }else if(t.act==='sleep'){
      op='<div class="ec-tip-op"><button class="ec-tip-go alt" onclick="ecGoSleep()">🛏️ 去录入睡眠</button>'
        +'<button class="ec-tip-skip" onclick="ecDoneTip(\''+t.id+'\')">今天已处理</button></div>';
    }else{
      op='<div class="ec-tip-op"><button class="ec-tip-skip" onclick="ecDoneTip(\''+t.id+'\')">知道了，今天先这样</button></div>';
    }
    return '<div class="ec-tip" data-tip="'+t.id+'"><span class="ec-tip-ic">'+t.ic+'</span>'
      +'<div class="ec-tip-body"><b>'+esc(t.t)+'</b><p>'+esc(t.d)+'</p>'+op+'</div></div>';
  }
  function sleepForm(){
    const sleeps=(S.energyCare&&S.energyCare.sleeps)||{};
    const d=todayStr(), s=sleeps[d]||{};
    const val=k=>esc(s[k]==null?'':s[k]);
    return '<div class="ec-sleep-form">'
      +'<div class="ec-sf-grid">'
      +'<label>日期（起床当天）<input type="date" id="ecSleepDate" value="'+d+'" onchange="ecLoadSleep()"></label>'
      +'<label>入睡<input type="time" id="ecBed" value="'+val('bed')+'" oninput="ecAutoHours()" onchange="ecAutoHours()"></label>'
      +'<label>起床<input type="time" id="ecWake" value="'+val('wake')+'" oninput="ecAutoHours()" onchange="ecAutoHours()"></label>'
      +'<label>总时长(h)<input type="number" id="ecHours" step="0.1" min="0" max="24" value="'+val('hours')+'" placeholder="7.5"></label>'
      +'<label>深睡(h)<input type="number" id="ecDeep" step="0.1" min="0" max="24" value="'+val('deep')+'" placeholder="1.5"></label>'
      +'<label>清醒次数<input type="number" id="ecAwakeN" min="0" max="20" value="'+val('awakeN')+'" placeholder="1"></label>'
      +'<label>清醒时长(min)<input type="number" id="ecAwakeMin" min="0" max="300" value="'+val('awakeMin')+'" placeholder="10"></label>'
      +'</div>'
      +'<div class="ec-sf-actions"><button class="btn sm" onclick="ecSaveSleep()">💾 保存睡眠</button>'
      +'<span class="hint">一晚只记一次，日期填起床当天：晚上睡次日早上起、或凌晨才睡，都记在醒来那天。例：12/24 23:30 睡、12/25 09:00 起 → 日期 12/25（入睡 11:30 PM、起床 09:00 AM，自动得 9.5h）；12/25 凌晨 00:30 睡、08:30 起也记 12/25。深睡与清醒记录用于更精确评分。</span></div>'
      +'</div>';
  }

  window.renderEnergyCare=function(){
    const root=document.getElementById('energyCareRoot'); if(!root)return;
    const dates=weekDates();
    const vit=computeScore(VITAL,dates), str=computeScore(STRENGTH,dates);
    const lvV=level(vit.value), lvS=level(str.value);
    const tips=makeAdvice(vit,str,dates);
    const series=trendSeries(careRange);
    const ss=sleepScore(dates);
    const rangeLabel=careRange==='week'?'本周':'本月';
    const html=
      '<div class="panel ec-panel">'
      +'<h2>⚡ 精力管理 <span class="tip" data-tip="活力值＝精神状态，体力值＝身体状态；0-100，70 为健康基准">ⓘ</span></h2>'
      +'<p class="ec-lead">综合近 7 天的睡眠、运动、补剂与恢复活动计算。睡眠为手动录入，其余自动读取复利轨道 / 补剂 / 每日习惯的记录。</p>'
      +'<div class="ec-scores">'
      +scoreRing(vit.value,lvV.cls,'活力值 · '+lvV.t)
      +'<div class="ec-score-mid"><div class="ec-mid-t">精神 vs 身体</div><div class="ec-mid-bar"><i style="width:'+vit.value+'%"></i></div><div class="ec-mid-bar str"><i style="width:'+str.value+'%"></i></div><div class="ec-mid-legend"><span>🟢 活力 '+vit.value+'</span><span>🟠 体力 '+str.value+'</span></div></div>'
      +scoreRing(str.value,lvS.cls,'体力值 · '+lvS.t)
      +'</div>'
      +'</div>'
      +'<div class="panel ec-panel ec-advice-panel">'
      +'<h2>💡 整体建议 <span class="hint" id="ecTipHint">'+adviceHint(tips)+'</span></h2>'
      +'<div class="ec-advice" id="ecAdvice">'+(tips.length?tips.map(function(t){return adviceCard(t,vit,str,dates);}).join(''):'<div class="ec-advice-empty">今天的建议都处理完了 ✓</div>')+'</div>'
      +'</div>'
      +'<div class="panel ec-panel">'
      +'<h2>🔍 加减分明细 <span class="hint">统计范围：'+dates[0]+' 至 '+dates[6]+'</span></h2>'
      +'<div class="ec-bd-cols"><div><h3>活力值构成（精神）</h3>'+breakdownTable(vit)+'</div><div><h3>体力值构成（身体）</h3>'+breakdownTable(str)+'</div></div>'
      +'<p class="ec-footnote">达成度＝近 7 天实际 / 周目标（封顶 120%）；睡眠无记录按基准 85% 处理。「影响」＝该项偏离基准 70 分后按权重折算的分值。</p>'
      +'</div>'
      +'<div class="panel ec-panel" id="sleepFormAnchor">'
      +'<h2>😴 睡眠录入 <span class="tip" data-tip="一晚只记一次，日期填起床当天；晚上睡次日早上起、或凌晨才睡，都记在醒来那天；只填入睡/起床时刻，时长自动跨天计算。睡眠得分（对齐 Apple 睡眠分，偏宽松）＝总时长 50%（7.5h 满分，每偏离 1h 扣 10）＋深睡 20%（占比 ≥15% 满分，未填按 75 分）＋清醒次数 10%（≤1 次不扣，超出每次扣 5）＋清醒时长 20%（≤20min 满分，超出每分钟扣 0.5）">ⓘ</span><span class="hint">'+(ss?('近 '+ss.count+' 天有记录 · 平均得分 '+Math.round(ss.score)):'近 7 天暂无记录')+'</span></h2>'
      +sleepForm()
      +'</div>'
      +'<div class="panel ec-panel">'
      +'<h2>📈 分值趋势</h2>'
      +'<div class="ec-range-switch"><button class="btn xs '+(careRange==='week'?'':'ghost')+'" onclick="ecSetRange(\'week\')">按周（近 8 周）</button><button class="btn xs '+(careRange==='month'?'':'ghost')+'" onclick="ecSetRange(\'month\')">按月（近 6 月）</button></div>'
      +sparkline(series)
      +'<div class="ec-legend"><span><i style="background:#3fa578"></i>活力值</span><span><i style="background:#e8932f"></i>体力值</span></div>'
      +'<p class="ec-footnote">'+rangeLabel+'切片：'+ (careRange==='week'?'每周 7 天':'每个自然月')+'的加权均值，无记录的天按基准处理。</p>'
      +'</div>';
    root.innerHTML=html;
  };

  // ---------- 交互 ----------
  window.ecSetRange=function(mode){ careRange=mode; renderEnergyCare(); };
  // 找到建议元数据（重新生成一次当前建议列表，按 id 取）
  function findTip(id){
    const dates=weekDates();
    const vit=computeScore(VITAL,dates), str=computeScore(STRENGTH,dates);
    const all=makeAdvice(vit,str,dates);
    // makeAdvice 已过滤已完成的；未找到说明它本就不在当前列表，仍允许标记完成
    return all.filter(function(t){return t.id===id;})[0]||null;
  }
  window.ecDoneTip=function(id){
    const tip=findTip(id);
    const card=document.querySelector('#ecAdvice .ec-tip[data-tip="'+id+'"]');
    // 滑动删除动画：先滑出，动画结束后落数据（track 类同步记录时间/成长值）
    function commit(){
      // 先标记当天完成，避免 addLifePractice 内部的 render 让建议重现
      try{
        S.energyCare=S.energyCare||{};S.energyCare.done=S.energyCare.done||{};
        const d=todayStr(); if(!Array.isArray(S.energyCare.done[d]))S.energyCare.done[d]=[];
        if(S.energyCare.done[d].indexOf(id)<0)S.energyCare.done[d].push(id);
      }catch(e){}
      try{
        if(tip&&tip.act==='track'&&tip.key){
          if(typeof addLifePractice==='function') addLifePractice(tip.key,tip.min);
          else{ // 兜底：直接写复利轨道
            S.lifeCompound=S.lifeCompound||{logs:[]};S.lifeCompound.logs=S.lifeCompound.logs||[];
            S.lifeCompound.logs.push({id:'manual:'+Date.now()+':'+tip.key,key:tip.key,d:todayStr(),min:tip.min,src:'energy',a:(LIFE_TRACKS[tip.key]||{}).a||''});
            if(typeof grant==='function')grant((LIFE_TRACKS[tip.key]||{}).a||'BODY',tip.min,false);
          }
        }
      }catch(e){ console.warn('ecDoneTip action',e); }
      try{ if(typeof save==='function')save(); }catch(e){}
      renderEnergyCare();
    }
    if(card){ card.classList.add('ec-tip-out'); setTimeout(commit,320); }
    else commit();
  };
  window.ecGoSleep=function(){
    const el=document.getElementById('sleepFormAnchor')||document.getElementById('ecSleepDate');
    if(el) el.scrollIntoView({behavior:'smooth',block:'center'});
    setTimeout(function(){ const b=document.getElementById('ecBed'); if(b){try{b.focus();}catch(e){}} },380);
  };
  // 入睡/起床填好后实时推算总时长（跨天自动 +1 天）
  window.ecAutoHours=function(){
    const g=id=>{const el=document.getElementById(id);return el?el.value.trim():'';};
    const bed=g('ecBed'),wake=g('ecWake'),hEl=document.getElementById('ecHours');
    if(!hEl||!bed||!wake)return;
    const toMin=t=>{const p=t.split(':');return (+p[0])*60+(+p[1]);};
    let diff=toMin(wake)-toMin(bed); if(diff<=0)diff+=1440;
    hEl.value=Math.round(diff/60*10)/10;
  };
  window.ecLoadSleep=function(){
    const d=(document.getElementById('ecSleepDate')||{}).value; if(!d)return;
    const s=((S.energyCare&&S.energyCare.sleeps)||{})[d]||{};
    const put=(id,v)=>{const el=document.getElementById(id);if(el)el.value=(v==null?'':v);};
    put('ecBed',s.bed);put('ecWake',s.wake);put('ecHours',s.hours);put('ecDeep',s.deep);put('ecAwakeN',s.awakeN);put('ecAwakeMin',s.awakeMin);
  };
  window.ecSaveSleep=function(){
    const d=(document.getElementById('ecSleepDate')||{}).value;
    if(!d){alert('请选择日期');return;}
    const g=id=>{const el=document.getElementById(id);return el?el.value.trim():'';};
    let hours=parseFloat(g('ecHours'));
    // 未填时长时从入睡/起床推算
    if(!isFinite(hours)||hours<=0){
      const bed=g('ecBed'),wake=g('ecWake');
      if(bed&&wake){
        const toMin=t=>{const p=t.split(':');return (+p[0])*60+(+p[1]);};
        let diff=toMin(wake)-toMin(bed); if(diff<=0)diff+=1440;
        hours=Math.round(diff/60*10)/10;
      }
    }
    if(!isFinite(hours)||hours<=0){alert('请填写总时长，或填写入睡/起床时间');return;}
    const num=id=>{const v=g(id);return v===''?null:Number(v);};
    S.energyCare=S.energyCare||{}; S.energyCare.sleeps=S.energyCare.sleeps||{};
    S.energyCare.sleeps[d]={bed:g('ecBed'),wake:g('ecWake'),hours:hours,deep:num('ecDeep'),awakeN:num('ecAwakeN'),awakeMin:num('ecAwakeMin'),quality:''};
    try{save();}catch(e){}
    renderEnergyCare();
    alert('已保存 '+d+' 的睡眠记录');
  };

  // 初始化渲染一次（若 tab 恰好是 energy）
  if(typeof S==='object'&&S&&S.stTab==='energy'){
    document.addEventListener('DOMContentLoaded',function(){try{renderEnergyCare();}catch(e){}});
  }
})();
