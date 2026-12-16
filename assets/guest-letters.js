/* v6.14.0 故人来信：把江湖榜换成真人化委托信。
 * 每天一封日信、每周一封周信，按日期种子固定抽取；信为「角色化书写」，
 * 以真实公众人物的公开形象为原型，非本人真实来信。
 * 结构：S.guestLetters = {
 *   day:{date,id,status}, week:{date,id,status},   // status: pending|accepted|declined|skipped
 *   blocked:[],                                   // 拉黑的 sender id，不再抽到
 *   history:[{d,kind,id,who,status,attr,xp}],
 *   seenFeedback:{}                               // 婉拒后是否询问过继续收信：id -> true
 * }
 * 真正的时间投入仍记在复利轨道；这里接受只给一次属性经验，不做第二套时长账。
 */

const GUEST_LETTERS={
  day:[
    {id:'gl_yu_d1',who:'陈雨菲',role:'羽毛球奥运单打冠军',ic:'🏸',attr:'BADMINTON',xp:18,
      intro:'我是陈雨菲。',
      story:'东京那场决赛落后的时候，我没想过赢，只想把下一分打好。一分一分地，局面就回来了。赛场教会我：能被记住的不是天赋，是落后时还没丢的那种耐心。',
      ask:'今天做 20 分钟羽毛球基本功 —— 步法或高远球，只挑一样。',
      why:'难的不是打多漂亮，是愿意把最枯燥的那一下重复到稳。你在球馆流的汗，身体都记得。',
      bless:'愿你每一次挥拍，都比上一次更笃定一点。'},
    {id:'gl_huang_d2',who:'黄东萍',role:'羽毛球奥运混双冠军',ic:'🏸',attr:'BADMINTON',xp:16,
      intro:'我是黄东萍。',
      story:'双打最考验人的不是自己打出好球，是失分以后还能不能和搭档对上眼神。我们赢的那些球，很多都是靠"没关系，下一个"撑回来的。',
      ask:'今天录一段自己的击球视频，只回看脚步和回位，不挑毛病。',
      why:'看得见自己的问题，才有得改。不用一次改完，先看清一个。',
      bless:'愿你打球时，心里是松的，脚下是稳的。'},
    {id:'gl_eason_d3',who:'陈奕迅',role:'歌手',ic:'🎤',attr:'MIND',xp:16,
      intro:'我是陈奕迅。',
      story:'我唱歌这么多年，最怕的不是走音，是唱得"很对"却没有感情。技巧是让你把想说的说完，不是替你说。',
      ask:'今天认真唱一首你最近总在心里哼的歌，从头到尾，不切歌。',
      why:'唱歌是你留给自己的那块地方，不用给谁交代。把那口气唱顺了，一天就值。',
      bless:'愿你开口时，声音里是你自己的样子。'},
    {id:'gl_mother_d4',who:'一位母亲',role:'来自家里的信',ic:'🍚',attr:'LIFE',xp:14,
      intro:'我是一位普通母亲，不认识什么大道理。',
      story:'你小时候我总催你多吃饭。现在你长大了，我不再催了，只在你回家时多做一个菜。我慢慢明白，孩子过得好不好，不在嘴上说的话里，在回家吃饭的次数里。',
      ask:'今天给爸妈打个电话，或者回家吃顿饭，哪怕只有十分钟。',
      why:'不是要你汇报什么。就是想听听你的声音，知道你今天过得还行。',
      bless:'愿你再忙，也有一个人等着听你说话。'},
    {id:'gl_lang_d5',who:'郎朗',role:'钢琴家',ic:'🎹',attr:'MIND',xp:15,
      intro:'我是郎朗。',
      story:'小时候我练琴练到想砸琴键。后来才懂，那些一遍遍重复的音阶不是惩罚，是让手替脑子记住路。手指熟了，心才腾得出来去感受音乐。',
      ask:'今天只练一个乐句，把它放慢一半，听它比昨天顺一点。',
      why:'不用练满一小时。注意力集中的十分钟，胜过心不在焉的两小时。',
      bless:'愿你坐到琴前时，是为自己弹，不是为考级。'},
    {id:'gl_murakami_d6',who:'村上春树',role:'作家 / 跑者',ic:'📖',attr:'BODY',xp:15,
      intro:'我是村上春树。',
      story:'我开始跑步是为了写小说，后来发现跑步本身就是目的。一个人跑到某个里程，脑子里那些乱七八糟的东西会自己排好队。我不解决它们，只是让它们过去。',
      ask:'今天出门走 30 分钟，或者读 20 页书 —— 选一样，不戴耳机。',
      why:'给自己一段没有输入的时间，脑子才有地方长出自己的念头。',
      bless:'愿你每天都有十分钟，只属于自己。'},
    {id:'gl_gu_d7',who:'谷爱凌',role:'自由式滑雪运动员',ic:'🏋️',attr:'BODY',xp:16,
      intro:'我是谷爱凌。',
      story:'很多人问我怎么平衡这么多事。我的答案是：做一件事的时候就只做那一件。训练时不想考试，写作业时不想训练。听起来简单，难的是真的只做眼前这一件。',
      ask:'今天做 30 分钟力量，只练一个部位，动作做满。',
      why:'身体的掌控感是一点点攒出来的，不靠某一次拼命。',
      bless:'愿你的身体，跟得上你想去的地方。'},
    {id:'gl_zhong_d8',who:'一位老中医',role:'来自药庐的信',ic:'🌿',attr:'BODY',xp:13,
      intro:'我是个看了一辈子病的老头。',
      story:'我看过太多年轻人，把身体当永不透支的账户。等它来要账，往往已经欠了很多。其实补不如养，养不如不耗。睡好觉，比什么药都值。',
      ask:'今天 23:30 前躺下，手机放到够不着的地方。',
      why:'你不是不自律，是白天太拼了，晚上想拿回一点自己。我懂。但身体需要你先服软一次。',
      bless:'愿你今晚睡得沉，明天醒来是松的。'},
    {id:'gl_hr_d9',who:'一位做招聘二十年的长辈',role:'来自职场的信',ic:'💼',attr:'CAREER',xp:18,
      intro:'我做了二十年招聘，见过几千份简历。',
      story:'我见过很多人卡在"再准备准备"，也见过另一种卡住：手里同时攥着好几条路，哪条都舍不得放。你在备考体制内，心里又还惦记着别的可能——这不是不行动，是每条路都有你真正在乎的东西，关掉哪一条都像丢了点什么。',
      ask:'今晚花十分钟，写下你现在纠结的两条路，每条后面只写一句：我最舍不得它的到底是什么。写完就合上，不用今天选。',
      why:'迷茫不是因为想得少，是所有念头都挤在脑子里打架。摊到纸上，你才会看清自己不是在逃避，是在认真对待每一种可能。',
      bless:'愿你不必急着关掉任何一扇门，也能慢慢听清哪扇是你真想推开的。'},
    {id:'gl_ai_d10',who:'一位做 AI 的朋友',role:'来自同行者的信',ic:'🤖',attr:'CAREER',xp:15,
      intro:'我是个天天跟 AI 打交道的人。',
      story:'我看你用 AI，最亮眼的时候不是让它写东西，是拿它把一个想法当天就跑通、看到结果。那种"想到就能验证"的闭环，是你真正舍不得的东西——比某个行业、某份头衔都更接近你想过的日子。工具只是放大了它。',
      ask:'今天用 AI 验证一个小想法：把你最近纠结的一个判断写成三行，让它帮你找出你没说出口的那个前提。',
      why:'不是炫技，是让你看清：让你舍不得的从来不是某个岗位，是这种能自己掌舵、快速试错的感觉。认出它，选路会容易很多。',
      bless:'愿你往后的每一步，都离那种"想做就能做"的日子更近一点。'},
    {id:'gl_note_d11',who:'一位写日记的人',role:'来自同路人的信',ic:'📔',attr:'MIND',xp:13,
      intro:'我是个写了十年日记的普通人。',
      story:'我翻旧日记时发现，记下来的难过大多忘了，记下来的小瞬间反而留住了。原来日子不是被大事定义的，是被那些当时觉得不值一提的细节撑起来的。',
      ask:'今天写三行，只写事实：看见什么、听到什么、身体什么感觉。',
      why:'不评价，不总结。先把今天接住，别的以后再说。',
      bless:'愿你以后翻起今天，还能想起那天的光。'},
    {id:'gl_friend_d12',who:'一位很久没联系的老朋友',role:'来自旧时光的信',ic:'💌',attr:'MIND',xp:14,
      intro:'我是你通讯录里那个很久没响的头像。',
      story:'我们上次聊天还是去年。我并不怪你，大家都在各自的日子里赶路。只是偶尔看到从前拍的照片，会想：那个人现在还好吗？',
      ask:'今天联系一位很久没说话的人，不用找理由，就问一句"最近怎么样"。',
      why:'关系不是靠频率维持的，是靠那一句主动。你先开口，很多东西就还在。',
      bless:'愿你在这座城市里，始终有人可以打扰。'}
  ],
  week:[
    {id:'gl_yu_w1',who:'陈雨菲',role:'羽毛球奥运单打冠军',ic:'🏸',attr:'BADMINTON',xp:32,
      intro:'我是陈雨菲。',
      story:'一个赛季里，我大部分时间都在输和赢之间来回。真正让我站稳的，不是某场胜利，是每周那几次"今天不想练但还是去了"的训练。',
      ask:'本周做 2 次羽毛球专项练习（步法 / 多球），每次 30 分钟。',
      why:'一周两次，比一天猛练三小时有用。身体需要的是反复，不是爆发。',
      bless:'愿你这周结束时，脚步比周一时更知道自己要去哪。'},
    {id:'gl_eason_w2',who:'陈奕迅',role:'歌手',ic:'🎤',attr:'MIND',xp:30,
      intro:'我是陈奕迅。',
      story:'录音室里我常被要求重来几十遍。烦吗？烦。但到了台上，那口气就是靠那些重来攒出来的。唱歌这件事，骗不了人。',
      ask:'本周录 1 首完整作品，认真听完一遍。',
      why:'你不用发出来。只是听一遍自己，就知道这一周声音走到了哪里。',
      bless:'愿你唱的每一句，都对得起你这些年的喜欢。'},
    {id:'gl_mother_w3',who:'一位母亲',role:'来自家里的信',ic:'🍚',attr:'LIFE',xp:26,
      intro:'我是一位普通母亲。',
      story:'你总说等我忙完这阵就回家。我等了很多个"这阵"。后来我不催了，怕给你压力。只是每周把菜买好，万一你回来呢。',
      ask:'本周陪爸妈或家人吃一顿饭，或者打一通超过十分钟的电话。',
      why:'我们不需要你功成名就才回来。你在，就是最好的消息。',
      bless:'愿你在这周，有一顿饭是踏踏实实吃完的。'},
    {id:'gl_hr_w4',who:'一位做招聘二十年的长辈',role:'来自职场的信',ic:'💼',attr:'CAREER',xp:34,
      intro:'我做了二十年招聘。',
      story:'我看简历有个习惯：先找"这个人到底做成过什么"，不只看公司名。你其实做成过不少——从零搭起中台、把营收做翻倍，这些不会因为你现在在备考就作废。它们是你手里真实的底气，不是简历上的装饰。',
      ask:'本周挑一个你纠结的方向，找一位真正走过那条路的人聊 15 分钟，只问一件事：当初让你留下或离开的那个瞬间是什么。',
      why:'方向迷茫时，别人讲的大道理没用，有用的往往是某个具体的人、某个具体的瞬间。听一个真正在那儿待过的人说一句实话，比自己想一周更清楚。',
      bless:'愿你这周听见的那句话，能帮你把"我到底想要什么样的日子"往前推一小步。'},
    {id:'gl_gu_w5',who:'谷爱凌',role:'自由式滑雪运动员',ic:'🏋️',attr:'BODY',xp:30,
      intro:'我是谷爱凌。',
      story:'我每天睡十个小时，很多人觉得是天赋。其实是我把睡眠当成训练的一部分。休息不是偷懒，是让身体把练过的东西长进去。',
      ask:'本周做 2 次力量训练，并且 5 天在 23:30 前睡下。',
      why:'练和养是一件事的两面。只练不养，身体迟早跟你算账。',
      bless:'愿你这周醒来时，是休息够了的那种清爽。'},
    {id:'gl_lang_w6',who:'郎朗',role:'钢琴家',ic:'🎹',attr:'MIND',xp:28,
      intro:'我是郎朗。',
      story:'我小时候最讨厌音阶，现在最感谢的也是音阶。因为它让我明白：自由不是想弹什么弹什么，是手指已经准备好了，所以心可以去任何地方。',
      ask:'本周练琴 3 次，每次 20 分钟以上，挑一首你真正想弹的曲子。',
      why:'成年人学琴最难的不是时间，是允许自己弹得不好。先弹下去，别的慢慢来。',
      bless:'愿你这周有一次，弹到忘了看时间。'},
    {id:'gl_murakami_w7',who:'村上春树',role:'作家 / 跑者',ic:'📖',attr:'MIND',xp:28,
      intro:'我是村上春树。',
      story:'我写小说时每天只写十页，从不贪多。因为我知道第二天还要写。能持续的，才算数。一口气写五十页的人，常常第三天就不写了。',
      ask:'本周读完 100 页书，或者写完 2 篇 300 字的真实复盘。',
      why:'慢慢来，但别停。你在攒的是一种能持续的能力，不是一次冲刺。',
      bless:'愿你这周结束，手里有一本读到一半、还想继续的书。'},
    {id:'gl_friend_w8',who:'一位旧书店的琴师',role:'来自 old bookshop 的信',ic:'🌿',attr:'MIND',xp:26,
      intro:'我在旧书店弹琴，弹了三十年。',
      story:'来店里的人常问我，弹琴有什么用。我说没用。但那些在旧书堆里站住脚、听完一首曲子再走的人，脸上会松一点。人总得有一样东西，是不为有用才做的。',
      ask:'本周留半天完全放松，不安排任何"应该做的事"。',
      why:'你不是一台要一直产出的机器。空下来的时间不是浪费，是让你重新想起自己喜欢什么。',
      bless:'愿你这周有一个下午，什么都不用证明。'}
  ]
};

const GLETTER_STATUS={pending:'待回应',accepted:'已接受',declined:'已婉拒',skipped:'未拆'};

function ensureGuestLetters(){
  if(!S.guestLetters||typeof S.guestLetters!=='object'||Array.isArray(S.guestLetters))
    S.guestLetters={day:{date:'',id:'',status:''},week:{date:'',id:'',status:''},blocked:[],history:[],seenFeedback:{}};
  const g=S.guestLetters;
  if(!g.day||typeof g.day!=='object')g.day={date:'',id:'',status:''};
  if(!g.week||typeof g.week!=='object')g.week={date:'',id:'',status:''};
  if(!Array.isArray(g.blocked))g.blocked=[];
  if(!Array.isArray(g.history))g.history=[];
  if(!g.seenFeedback||typeof g.seenFeedback!=='object')g.seenFeedback={};
  return g;
}

function guestWeekKey(dateStr){
  const d=new Date((dateStr||todayStr())+'T00:00:00');
  const day=(d.getDay()+6)%7; d.setDate(d.getDate()-day);
  const p=n=>String(n).padStart(2,'0');
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
}

// 用「距 epoch 的天数」做轮转序号：日信相邻差 1 天、周信相邻差 7 天，
// 与池长 12 / 8 互质，保证相邻周期必不同且能轮遍全部；旧的 FNV 取模会因日期低位模式连续撞车。
function guestPickIndex(poolLen,seedStr){
  if(!(poolLen>0))return 0;
  const s=String(seedStr||'');
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if(m){
    const day=Math.floor(Date.UTC(+m[1],+m[2]-1,+m[3])/86400000);
    return ((day%poolLen)+poolLen)%poolLen;
  }
  let h=2166136261>>>0;
  for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619)>>>0; }
  return h%poolLen;
}

// 当日/当周固定一封；若该 id 被拉黑，顺延到下一个未拉黑的。
function guestPick(kind){
  const g=ensureGuestLetters();
  const pool=GUEST_LETTERS[kind]||[];
  if(!pool.length)return null;
  const seed=kind==='day'?todayStr():guestWeekKey();
  const start=guestPickIndex(pool.length,seed);
  for(let i=0;i<pool.length;i++){
    const x=pool[(start+i)%pool.length];
    if(g.blocked.indexOf(x.id)<0)return x;
  }
  return null;
}

function guestCurrent(kind){
  const g=ensureGuestLetters(),slot=g[kind];
  const key=kind==='day'?todayStr():guestWeekKey();
  if(slot.date!==key||!slot.id||!slot.status){
    const pick=guestPick(kind);
    slot.date=key; slot.id=pick?pick.id:''; slot.status=pick?'pending':'skipped';
  }
  const letter=(GUEST_LETTERS[kind]||[]).find(x=>x.id===slot.id);
  if(!letter||g.blocked.indexOf(letter.id)>=0){
    const pick=guestPick(kind);
    slot.id=pick?pick.id:''; slot.status=pick?'pending':'skipped';
  }
  return (GUEST_LETTERS[kind]||[]).find(x=>x.id===slot.id)||null;
}

function guestLetterById(id){
  return [].concat(GUEST_LETTERS.day||[],GUEST_LETTERS.week||[]).find(x=>x.id===id)||null;
}

function guestHistoryPush(letter,kind,status){
  const g=ensureGuestLetters();
  g.history.unshift({d:todayStr(),kind:kind,id:letter.id,who:letter.who,status:status,attr:letter.attr,xp:letter.xp});
  if(g.history.length>200)g.history=g.history.slice(0,200);
}

function guestAccept(kind){
  const g=ensureGuestLetters(),letter=guestCurrent(kind),slot=g[kind];
  if(!letter||slot.status==='accepted')return;
  slot.status='accepted';
  grant(letter.attr,letter.xp);
  addHist('💌 接受 '+letter.who+' 的来信 · '+letter.ask.slice(0,18)+(letter.xp?(' +'+letter.xp):''),letter.xp);
  guestHistoryPush(letter,kind,'accepted');
  delete g.seenFeedback[letter.id];
  save(); render();
  try{ celebrateTask('💌 '+letter.who+' · '+ATTRS[letter.attr].name+' +'+letter.xp,letter.attr); }catch(e){}
}

function guestDecline(kind){
  const g=ensureGuestLetters(),letter=guestCurrent(kind),slot=g[kind];
  if(!letter||slot.status==='declined')return;
  slot.status='declined';
  g.seenFeedback[letter.id]='asked';   // 婉拒后询问是否继续收信
  guestHistoryPush(letter,kind,'declined');
  save(); render();
}

function guestBlock(id,keepGetting){
  const g=ensureGuestLetters();
  const i=g.blocked.indexOf(id);
  if(keepGetting){ if(i>=0)g.blocked.splice(i,1); }
  else if(i<0) g.blocked.push(id);
  g.seenFeedback[id]='done';
  save(); render();
}

function guestLetterCard(letter,kind){
  const g=ensureGuestLetters(),slot=g[kind],st=slot.status||'pending';
  const attrName=(ATTRS[letter.attr]||{}).name||'';
  const icon=(ATTRS[letter.attr]||{}).icon||'';
  const sections=[
    ['', letter.intro],
    ['', letter.story],
    ['我想请你', letter.ask],
    ['为什么', letter.why],
    ['等你做完，我想祝你', letter.bless]
  ];
  const body=sections.map((s,i)=>'<p class="gl-para'+(i>=2?' gl-para-key':'')+'">'+(s[0]?'<b>'+escHtml(s[0])+'：</b>':'')+escHtml(s[1])+'</p>').join('');
  let actions='';
  if(st==='pending'){
    actions='<div class="gl-actions"><button class="btn sm primary" onclick="guestAccept(\''+kind+'\')">💌 接下这封信 · '+(icon||'')+attrName+' +'+letter.xp+'</button>'
      +'<button class="btn sm ghost" onclick="guestDecline(\''+kind+'\')">婉拒</button></div>';
  }else{
    const label=st==='accepted'?'已接下 · 属性 +'+letter.xp:(st==='declined'?'已婉拒':'今日无信');
    actions='<div class="gl-status gl-'+st+'">'+label+'</div>';
  }
  // 婉拒后询问是否继续收信（与 status 无关，独立显示）
  if(g.seenFeedback[letter.id]==='asked'){
    actions+='<div class="gl-followup">还愿意继续收到 '+escHtml(letter.who)+' 的来信吗？'
      +'<button class="text-action" onclick="guestBlock(\''+letter.id+'\',true)">愿意，保留</button>'
      +'<button class="text-action" onclick="guestBlock(\''+letter.id+'\',false)">不必了，不再收到</button></div>';
  }
  return '<article class="gl-letter a-'+String(letter.attr).toLowerCase()+'">'
    +'<div class="gl-paper">'
      +'<div class="gl-head"><span class="gl-who-ic">'+letter.ic+'</span><div><h3>'+escHtml(letter.who)+'</h3><div class="gl-role">'+escHtml(letter.role)+'</div></div><span class="gl-kind">'+(kind==='day'?'今日':'本周')+'</span></div>'
      +'<div class="gl-body">'+body+'</div>'
      +'<div class="gl-sign">—— '+escHtml(letter.who)+'</div>'
    +'</div>'
    +actions
    +'<div class="gl-foot">角色化书写 · 以公开形象为原型，非本人真实来信。真正的时间投入仍在复利轨道记录，这里只给一次属性经验。</div>'
  +'</article>';
}

function renderGuestLetters(){
  const dayHost=document.getElementById('guestDayBox'),weekHost=document.getElementById('guestWeekBox');
  if(!dayHost||!weekHost)return;
  const day=guestCurrent('day'),week=guestCurrent('week');
  dayHost.innerHTML=day?guestLetterCard(day,'day'):'<div class="hint">今日暂时没有可拆的信。</div>';
  weekHost.innerHTML=week?guestLetterCard(week,'week'):'<div class="hint">本周暂时没有可拆的信。</div>';
}

function renderGuestReceipts(){
  const host=document.getElementById('guestReceiptBox');if(!host)return;
  const g=ensureGuestLetters();
  if(!g.history.length){host.innerHTML='<div class="hint">还没有回执。拆开一封来信，接下或婉拒后，这里会留下记录。</div>';return;}
  host.innerHTML=g.history.map(h=>{
    const nm=(ATTRS[h.attr]||{}).name||'';
    return '<div class="gl-receipt"><span class="gl-rc-date">'+escHtml(h.d)+'</span>'
      +'<span class="gl-rc-who">'+escHtml(h.who)+'</span>'
      +'<span class="gl-rc-st '+(h.status==='accepted'?'ok':'no')+'">'+escHtml(GLETTER_STATUS[h.status]||h.status)+'</span>'
      +'<span class="gl-rc-xp">'+(h.status==='accepted'?(nm+' +'+(h.xp||0)):'—')+'</span></div>';
  }).join('')+(g.blocked.length?'<div class="hint" style="margin-top:12px">已不再收信：'+g.blocked.map(id=>escHtml((guestLetterById(id)||{}).who||id)).join('、')+'</div>':'');
}

function renderGuestAll(){ renderGuestLetters(); renderGuestReceipts(); }
