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
      bless:'愿你在这座城市里，始终有人可以打扰。'},
    {id:'gl_an_d13',who:'安洗莹',role:'韩国羽毛球女单奥运冠军',ic:'🏸',attr:'BADMINTON',xp:17,
      intro:'我是安洗莹。',
      story:'我的球不算最有观赏性，但很少有人能从我这儿轻松得分。教练说我像海绵，对手打多重，我就吸多少，再慢慢还回去。',
      ask:'今天做 15 分钟接杀或挑高远球，专门练"接住"，不练进攻。',
      why:'羽毛球不只有杀球好看。把对方的好球稳稳接回去，才是真正长本事的训练。',
      bless:'愿你今天接住的每一个球，都让你更耐心一点。'},
    {id:'gl_lin_d14',who:'林丹',role:'羽毛球传奇男单 · 双圈大满贯',ic:'🏸',attr:'BADMINTON',xp:18,
      intro:'我是林丹。',
      story:'我打了二十多年，见过太多天才早早消失。能留下来的，不是最猛的那个，是没人看着时还在练基本功的那个。',
      ask:'今天打球时挑一个最基本的动作（高远球或步法）做 20 遍，不求快。',
      why:'越是冠军，越回到基本功。决定胜负的，往往是最简单的那一下稳不稳。',
      bless:'愿你打的每一球，都有二十年后的底气。'},
    {id:'gl_shida_d15',who:'志田千阳',role:'日本羽毛球女双名将',ic:'🏸',attr:'BADMINTON',xp:16,
      intro:'我是志田千阳。',
      story:'双打里我最怕的不是失误，是和搭档互相埋怨。我们约定好，每个球后先看对方一眼，说句"我的"或"没事"。',
      ask:'今天打球（或做任何配合的事）时，失误了先说一句"没关系，下一个"。',
      why:'搭档之间的信任，就是在这种小瞬间里一点一点攒起来的。',
      bless:'愿你身边有一个可以放心说"我的"的人。'},
    {id:'gl_seo_d16',who:'徐承宰',role:'韩国羽毛球双打名将',ic:'🏸',attr:'BADMINTON',xp:17,
      intro:'我是徐承宰。',
      story:'我打双打最看重的不是谁球更猛，是谁更清楚"这一分该怎么打"。双打是四个人的棋，脑子里要有路线。',
      ask:'今天打球前先花 3 分钟想好一件事：这场我要主打哪个落点。',
      why:'有计划的练习和随便打打，差别在脑子里。想清楚再打，进步才快。',
      bless:'愿你每次上场，心里都有一张清晰的地图。'},
    {id:'gl_faye_d17',who:'王菲',role:'华语歌手',ic:'🎤',attr:'MIND',xp:16,
      intro:'我是王菲。',
      story:'我唱歌很少炫技。歌好不好，不在你转了多少音，在你有没有真的听懂它在说什么。',
      ask:'今天认真听一首喜欢的歌，不看歌词，只听声线和情绪，听完说一句它讲了什么。',
      why:'听懂是唱好的第一步。你听见的细节，会慢慢长进你自己的声音里。',
      bless:'愿你今天听见的那首歌，刚好说中你的心情。'},
    {id:'gl_sakamoto_d18',who:'坂本龙一',role:'日本作曲家 / 钢琴家',ic:'🎹',attr:'MIND',xp:17,
      intro:'我是坂本龙一。',
      story:'我一生都在听——听雨、听城市、听钢琴某个键慢慢消散的声音。作曲不是写出来的，是听出来的。',
      ask:'今天找一个安静的十分钟，关掉屏幕，只听周围的声音，记下三种。',
      why:'会听的人才会弹。你听见的层次，会变成你手上的层次。',
      bless:'愿你今天听见一种以前没注意过的声音。'},
    {id:'gl_jacky_d19',who:'张学友',role:'华语歌手',ic:'🎤',attr:'MIND',xp:16,
      intro:'我是张学友。',
      story:'我开演唱会三十年，每场开唱前还是会紧张。紧张说明你在乎，在乎就不会糊弄。',
      ask:'今天唱一首熟歌，从头到尾不切歌，认真唱完最后一句。',
      why:'把一首歌唱完整，比挑着唱高潮更难。完整，是一种对自己的尊重。',
      bless:'愿你今天唱完那首歌，心里是满满的。'},
    {id:'gl_mozart_d20',who:'莫扎特',role:'古典作曲家 / 钢琴家',ic:'🎹',attr:'MIND',xp:17,
      intro:'我是莫扎特。',
      story:'人们叫我天才，好像我不用练。其实我从小就在琴上度过童年。天赋是起点，不是终点。',
      ask:'今天练琴 15 分钟，专挑一段你总弹不顺的小节，慢速重复。',
      why:'天才也会被一个小节卡住，区别是愿意慢下来把它磨平。',
      bless:'愿你今天磨平的那个小节，明天就顺了。'},
    {id:'gl_beethoven_d21',who:'贝多芬',role:'古典作曲家 / 钢琴家',ic:'🎹',attr:'MIND',xp:18,
      intro:'我是贝多芬。',
      story:'我耳朵聋了以后，反而听得更清楚——不是用耳朵，是用心里那个一直没停的声音。',
      ask:'今天练琴时闭上眼睛弹一遍你会的曲子，只听手指和心里的声音。',
      why:'把视觉拿掉，你会发现自己其实记得比想象中多。',
      bless:'愿你今天听见，心里那个没停过的声音。'},
    {id:'gl_cp_d22',who:'理查德·克莱德曼',role:'法国钢琴演奏家',ic:'🎹',attr:'MIND',xp:15,
      intro:'我是理查德·克莱德曼。',
      story:'我弹的不是最难的车尔尼，是把大家熟悉的旋律弹得让人心里一软。音乐不必高深，能陪着人就好。',
      ask:'今天弹一首你最喜欢、最熟悉的曲子，不用练新的，就弹它。',
      why:'熟悉的曲子里藏着你最初喜欢音乐的原因。弹它，是回到起点。',
      bless:'愿你今天弹的曲子，让你想起第一次喜欢上它的样子。'},
    {id:'gl_chopin_d23',who:'肖邦',role:'波兰作曲家 / 钢琴诗人',ic:'🎹',attr:'MIND',xp:17,
      intro:'我是肖邦。',
      story:'我把对祖国的思念都写进琴里。有些话说不出口，手指替我说了。',
      ask:'今天弹琴时选一段你心里有画面的乐句，边弹边想那个画面。',
      why:'弹琴不是弹音符，是把心里的东西放进去。你有画面，声音就有。',
      bless:'愿你今天弹出的，不只是音符。'},
    {id:'gl_yuhua_d24',who:'余华',role:'当代作家',ic:'📖',attr:'MIND',xp:16,
      intro:'我是余华。',
      story:'我写《活着》，写的不是苦难有多重，是人有多能扛。福贵一辈子失去了很多，但他还在田里唱歌。',
      ask:'今天写下三行今天真实发生的事，不评述，只记录。',
      why:'生活本身就有力量，你只要接住它。写下来，就是接住。',
      bless:'愿你今天的三行字里，有你没注意到的小确幸。'},
    {id:'gl_tolstoy_d25',who:'托尔斯泰',role:'俄国文学巨匠',ic:'📖',attr:'MIND',xp:17,
      intro:'我是托尔斯泰。',
      story:'我写过很多大人物的命运，但我最关心的，永远是普通人在时代里怎么好好活着。',
      ask:'今天读 10 页书，读到一句让你停下来的话，把它抄下来。',
      why:'读书不是为了读完，是为了那些让你停下来的瞬间。',
      bless:'愿你今天遇到一句，想抄下来的话。'},
    {id:'gl_flaubert_d26',who:'福楼拜',role:'法国作家',ic:'📖',attr:'MIND',xp:17,
      intro:'我是福楼拜。',
      story:'我写一个句子常常要改一整天。我不是在找"对"的词，是在找"唯一"的那个词。',
      ask:'今天写一段文字，写完只改一处——换掉一个你觉得将就的词。',
      why:'写作的功夫不在写得多，在不肯将就。',
      bless:'愿你今天找到那个唯一的词。'},
    {id:'gl_libai_d27',who:'李白',role:'唐代诗人 · 诗仙',ic:'🌙',attr:'MIND',xp:16,
      intro:'我是李白。',
      story:'我写"天生我材必有用"，不是因为胜利在望，是因为在无望的时候，也得给自己一个往前走的理由。',
      ask:'今天做一件"没用但你想做"的小事——发呆、哼歌、看云，都行。',
      why:'人不能只活在有产出的事里。那些"没用"的时刻，才让你像你。',
      bless:'愿你今天，也有一次理直气壮的浪费。'},
    {id:'gl_sushi_d28',who:'苏轼',role:'北宋文学家',ic:'🍃',attr:'MIND',xp:17,
      intro:'我是苏轼。',
      story:'我被贬到黄州时没了俸禄，就开荒种地，自号东坡居士。人不能被境遇定义，你怎么过，你就是谁。',
      ask:'今天遇到烦心事时，默念一句"也没什么大不了"，然后去做下一件具体的事。',
      why:'不是自我安慰，是把注意力从情绪挪到行动上。',
      bless:'愿你今天，也有"一蓑烟雨任平生"的松快。'},
    {id:'gl_wang_d29',who:'王安石',role:'北宋改革家 / 文学家',ic:'🏛️',attr:'CAREER',xp:17,
      intro:'我是王安石。',
      story:'我推行新法时反对的人很多。我知道变革从来不得人心，但不做，问题就永远是问题。',
      ask:'今天做一件你一直拖着的小事，哪怕只做 5 分钟。',
      why:'拖着的事不会自己消失，第一步最难，也最值。',
      bless:'愿你今天，开始那件拖了很久的事。'},
    {id:'gl_nalan_d30',who:'纳兰容若',role:'清代词人',ic:'🌸',attr:'MIND',xp:15,
      intro:'我是纳兰容若。',
      story:'我写词多半是写给心里那个人。人这一生真正记住的没有几件事，但每件都很重。',
      ask:'今天给一个你在乎的人发一句真心的话，不用修饰。',
      why:'想念不说出来，就只是自己的事。说出来，才是联系。',
      bless:'愿你今天，把那句一直没说的话说了。'},
    {id:'gl_lizhimin_d31',who:'李世民',role:'唐太宗',ic:'👑',attr:'CAREER',xp:18,
      intro:'我是李世民。',
      story:'我做皇帝最看重的不是自己多英明，是身边有没有敢跟我说"不对"的人。魏征常顶撞我，但我知道那是我最贵的镜子。',
      ask:'今天遇到一个决定时，主动问一个人："你觉得我哪里想错了？"',
      why:'听得进反对，是比做对决定更难的本事。',
      bless:'愿你今天，听见一句真话。'},
    {id:'gl_huoqubing_d32',who:'霍去病',role:'西汉名将 · 封狼居胥',ic:'⚔️',attr:'BODY',xp:17,
      intro:'我是霍去病。',
      story:'我二十四岁就走了，但这辈子做的每件事都是全力以赴。人活多久不重要，活得多用力才重要。',
      ask:'今天做一件需要全力以赴的事——哪怕只是跑 30 分钟，跑到你尽力。',
      why:'尽力过那一刻，你自己知道。那是一种很踏实的满足。',
      bless:'愿你今天，有一次拼尽全力的痛快。'},
    {id:'gl_weiqing_d33',who:'卫青',role:'西汉大将军',ic:'🛡️',attr:'BODY',xp:16,
      intro:'我是卫青。',
      story:'我出身很低，放过羊、做过奴仆。但我从没觉得出身决定了什么——把手边的事做到极致，路就自己开了。',
      ask:'今天把手边一件小事做到你能做到的最好，哪怕只是整理桌面。',
      why:'大事都由小事堆出来。能把小事做好的人，才有机会做大事。',
      bless:'愿你今天手边那件小事，做得漂亮。'},
    {id:'gl_huzongxian_d34',who:'胡宗宪',role:'明代抗倭名臣',ic:'🏯',attr:'CAREER',xp:16,
      intro:'我是胡宗宪。',
      story:'我这一生办成的事，靠的不是自己多聪明，是我知道谁擅长什么，然后放心让他去做。',
      ask:'今天遇到一件不擅长的事时，想想"谁能帮我"，然后真的去问。',
      why:'承认自己不会不是弱点，是效率。',
      bless:'愿你今天，找对人，办成事。'},
    {id:'gl_qijiguang_d35',who:'戚继光',role:'明代抗倭名将 · 戚家军',ic:'⚔️',attr:'BODY',xp:17,
      intro:'我是戚继光。',
      story:'我练兵先练纪律再练武艺。因为战场上一慌，再好的武艺也使不出来。',
      ask:'今天做一件事前先定好规矩（比如练琴先练 10 分钟音阶），再开始。',
      why:'自由建立在规矩上。有了框架，你才敢放开。',
      bless:'愿你今天，先立规矩，再享自由。'},
    {id:'gl_liuxiu_d36',who:'刘秀',role:'东汉开国皇帝',ic:'👑',attr:'CAREER',xp:16,
      intro:'我是刘秀。',
      story:'我打天下靠的是"柔"。不是软弱，是不肯把人逼到绝路。留余地，路才走得远。',
      ask:'今天对一件事、一个人留一点余地——不把话说满，不把事做绝。',
      why:'余地不是退让，是给未来留一条路。',
      bless:'愿你今天留的那点余地，变成明天的新路。'},
    {id:'gl_liguang_d37',who:'李广',role:'西汉飞将军',ic:'🏹',attr:'BODY',xp:15,
      intro:'我是李广。',
      story:'我打了一辈子仗，匈奴叫我"飞将军"，但我到老也没封侯。很多人替我惋惜，我却觉得，能被敌人记住名字已经够了。',
      ask:'今天做一件"不求回报"的事——帮个小忙、写句好话，不图被看见。',
      why:'不是所有付出都要有结果。有些事做了，本身就值。',
      bless:'愿你今天，做一件不为被夸的事。'},
    {id:'gl_schopenhauer_d38',who:'叔本华',role:'德国哲学家',ic:'🕯️',attr:'MIND',xp:17,
      intro:'我是叔本华。',
      story:'我说人生像钟摆，在痛苦和无聊之间摆动。听起来悲观，但我真正想说的是：别指望外在给你持久的满足。',
      ask:'今天做一件不为外界评价的事，做完问自己：我此刻是安静的吗？',
      why:'向外的欲求永无止境，向内的安宁可以练出来。',
      bless:'愿你今天，找到一会儿不被外物扰动的安静。'},
    {id:'gl_jung_d39',who:'荣格',role:'瑞士心理学家 · 分析心理学',ic:'🧠',attr:'MIND',xp:17,
      intro:'我是荣格。',
      story:'我提出内向和外向，不是要给人贴标签，是提醒大家：能量的来源不同，没有优劣。你需要独处充电，那不是毛病。',
      ask:'今天如果觉得累，允许自己独处 20 分钟，不解释、不抱歉。',
      why:'了解自己怎么恢复能量，比逼自己"合群"重要得多。',
      bless:'愿你今天，按自己的方式充电。'},
    {id:'gl_freud_d40',who:'弗洛伊德',role:'精神分析创始人',ic:'💭',attr:'MIND',xp:16,
      intro:'我是弗洛伊德。',
      story:'我一生都在研究梦，因为我相信，白天说不出口的，夜里会用另一种方式说话。',
      ask:'今天睡前回想一个反复出现的梦或画面，随手写一句它给你的感觉。',
      why:'不用解梦，只要诚实记录。看见，本身就是理解的第一步。',
      bless:'愿你今晚的梦，温柔一点。'},
    {id:'gl_adler_d41',who:'阿德勒',role:'奥地利心理学家 · 个体心理学',ic:'🧭',attr:'MIND',xp:17,
      intro:'我是阿德勒。',
      story:'我说过，人的烦恼几乎都来自人际关系。解法不是讨好，是分清"这是谁的课题"。',
      ask:'今天遇到一件让你为难的人或事，问自己：这是谁的责任？把别人的还给别人。',
      why:'背着别人的课题，是大部分内耗的来源。放下了，你会轻很多。',
      bless:'愿你今天，卸下一件本不属于你的事。'}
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
      bless:'愿你这周有一个下午，什么都不用证明。'},
    {id:'gl_an_w9',who:'安洗莹',role:'韩国羽毛球女单奥运冠军',ic:'🏸',attr:'BADMINTON',xp:17,
      intro:'我是安洗莹。',
      story:'一个赛季我打几十场，状态有高有低。让我稳住的，是每周反复练的那几套防守套路——比赛时会忘，身体不会忘。',
      ask:'本周做 2 次羽毛球练习，每次专挑一个短板（接杀/网前/步法）反复练 20 分钟。',
      why:'短板不会自己变长，只有专门喂给它时间。一周两次，比偶尔猛练管用。',
      bless:'愿你这周之后，那个一直怕的球，变得没那么可怕了。'},
    {id:'gl_lin_w10',who:'林丹',role:'羽毛球传奇男单 · 双圈大满贯',ic:'🏸',attr:'BADMINTON',xp:18,
      intro:'我是林丹。',
      story:'我拿过两次奥运冠军，很多人问秘诀。其实没有，只有一件事——每次训练当比赛认真，每次比赛当训练放松。',
      ask:'本周打 2 次球：一次全程只练一个技术点，一次打一场完整对抗。',
      why:'练和赛是两回事，都要有。只练不打不知进步在哪，只打不练重复的都是老毛病。',
      bless:'愿你这周打完球，能说出自己"哪里变好了"。'},
    {id:'gl_shida_w11',who:'志田千阳',role:'日本羽毛球女双名将',ic:'🏸',attr:'BADMINTON',xp:16,
      intro:'我是志田千阳。',
      story:'我和搭档配合很多年，默契不是天生的，是每周一起练、一起复盘、一起扛输球攒出来的。',
      ask:'本周约一位球友固定打 2 次，打完花 5 分钟说说彼此这次打得好的一个地方。',
      why:'固定搭档加复盘，比临时凑局进步快得多。人也一样，稳定的关系才养得出默契。',
      bless:'愿你这周有一场球，是和熟悉的人打的。'},
    {id:'gl_seo_w12',who:'徐承宰',role:'韩国羽毛球双打名将',ic:'🏸',attr:'BADMINTON',xp:17,
      intro:'我是徐承宰。',
      story:'我能在一届世锦赛拿男双混双两个冠军，靠的不是体力，是把每分拆成"发球—第三拍—衔接"的习惯。',
      ask:'本周打 2 次球，每次记录一个想改进的技术环节，下周接着改。',
      why:'技术不是一次练成的，是一周一周叠上去的。每次只盯一个点，反而最快。',
      bless:'愿你这周留下的小改进，能陪你走很远。'},
    {id:'gl_faye_w13',who:'王菲',role:'华语歌手',ic:'🎤',attr:'MIND',xp:16,
      intro:'我是王菲。',
      story:'出道这么多年，我最感谢的是一直没改的毛病——不合群、不迎合。唱歌这件事，你得先对自己诚实。',
      ask:'本周录一首你真正想唱的歌，不管好不好听，唱完自己听一遍。',
      why:'你不用发给任何人。只是听一遍自己，就知道这一周声音走到了哪里。',
      bless:'愿你唱的时候，不必像任何人。'},
    {id:'gl_sakamoto_w14',who:'坂本龙一',role:'日本作曲家 / 钢琴家',ic:'🎹',attr:'MIND',xp:17,
      intro:'我是坂本龙一。',
      story:'跟病共处的这些年，我越来越觉得"能坐在钢琴前"本身就是礼物。不需要弹出杰作，弹出今天就好。',
      ask:'本周坐在琴前 3 次，哪怕每次只弹一个你喜欢的和弦，弹完安静听它消散。',
      why:'你不是职业演奏者，琴对你来说是归处，不是考级。允许自己弹得少、弹得慢。',
      bless:'愿你这周有一次，弹琴时忘了时间。'},
    {id:'gl_jacky_w15',who:'张学友',role:'华语歌手',ic:'🎤',attr:'MIND',xp:16,
      intro:'我是张学友。',
      story:'有人说我唱功是天生的，其实我早期每天练到嗓子哑。所谓天赋，很多时候只是别人没看见的那几千小时。',
      ask:'本周挑一首有点难度的歌，每天练 10 分钟，周末完整唱一遍。',
      why:'难的那几句，才是让你进步的地方。一周只攻一首，够了。',
      bless:'愿周末那遍，比周一时顺一点。'},
    {id:'gl_mozart_w16',who:'莫扎特',role:'古典作曲家 / 钢琴家',ic:'🎹',attr:'MIND',xp:17,
      intro:'我是莫扎特。',
      story:'我写了很多曲子，但最在意的不是数量，是每首里有没有一个"让人记住的瞬间"。',
      ask:'本周练一首曲子，找出里面你最喜欢的一个乐句，把它弹到最好听。',
      why:'不必每首都弹得完美。有一个乐句是你的，就够了。',
      bless:'愿你这周，有一个乐句只属于你。'},
    {id:'gl_beethoven_w17',who:'贝多芬',role:'古典作曲家 / 钢琴家',ic:'🎹',attr:'MIND',xp:18,
      intro:'我是贝多芬。',
      story:'我最重要的作品，很多是在最难的时期写的。命运掐住我喉咙的时候，我没有停笔。',
      ask:'本周无论多累，练琴 3 次，哪怕每次只有 10 分钟。',
      why:'难的那一周最容易断，但恰恰是那周坚持下来的，才算真正长出本事。',
      bless:'愿你这周最累的那天，也没有放下。'},
    {id:'gl_cp_w18',who:'理查德·克莱德曼',role:'法国钢琴演奏家',ic:'🎹',attr:'MIND',xp:15,
      intro:'我是理查德·克莱德曼。',
      story:'我全球演了几千场，发现观众记住的从来不是技巧，是那首让他们想起某个人的曲子。',
      ask:'本周练一首"有故事"的曲子，弹的时候想想它让你想起谁。',
      why:'带着情绪弹，和技术无关，但会让琴声不一样。',
      bless:'愿你这周的琴声里，有一段只讲给你自己听的故事。'},
    {id:'gl_chopin_w19',who:'肖邦',role:'波兰作曲家 / 钢琴诗人',ic:'🎹',attr:'MIND',xp:17,
      intro:'我是肖邦。',
      story:'我离开波兰后再没回去，但我每晚的琴声都在故乡。人走得再远，心里都有一块地方是回不去的。',
      ask:'本周录一段自己弹的琴，不看谱、不重来，一次成型，听一遍。',
      why:'不完美的那遍，往往最像你此刻的自己。',
      bless:'愿你这周留下一段只属于此刻的琴声。'},
    {id:'gl_yuhua_w20',who:'余华',role:'当代作家',ic:'📖',attr:'MIND',xp:16,
      intro:'我是余华。',
      story:'很多人问我写作的秘诀，我说没有，就是每天坐下来写。写得不好也写，因为写着写着就好了。',
      ask:'本周写 2 篇 300 字的真实复盘，不用抒情，像记账一样写清楚。',
      why:'持续写比写得好更重要。你在攒的，是一种能坚持的能力。',
      bless:'愿周末的你，手里有两篇只写给自己看的字。'},
    {id:'gl_tolstoy_w21',who:'托尔斯泰',role:'俄国文学巨匠',ic:'📖',attr:'MIND',xp:17,
      intro:'我是托尔斯泰。',
      story:'我晚年常问自己：一个人到底该怎么过这一生。这问题到老也没答案，但我一直在问。',
      ask:'本周读 100 页书，或者读完一本一直搁置的书。',
      why:'大部头不靠一口气读完，靠每天翻几页。你需要的不是大块时间，是开始。',
      bless:'愿你这周，把那本落灰的书翻开。'},
    {id:'gl_flaubert_w22',who:'福楼拜',role:'法国作家',ic:'📖',attr:'MIND',xp:17,
      intro:'我是福楼拜。',
      story:'我告诉莫泊桑：任何事物都有没人写过的一面，关键在于你肯不肯盯着看。',
      ask:'本周挑一件日常小事（一顿饭、一段路），每天观察 5 分钟，周末写 300 字。',
      why:'看得细，才写得真。你不是没东西写，是没看够。',
      bless:'愿你这周，重新看见那件看惯了的事。'},
    {id:'gl_libai_w23',who:'李白',role:'唐代诗人 · 诗仙',ic:'🌙',attr:'MIND',xp:16,
      intro:'我是李白。',
      story:'我这一生走遍山河，不是因为闲，是心里有一股气，关不住。',
      ask:'本周去一个没去过的地方走走，哪怕只是没走过的那条街。',
      why:'换个地方，脑子会自己松下来。困住你的往往不是事，是待太久的同一个角落。',
      bless:'愿你这周，走出一条没走过的路。'},
    {id:'gl_sushi_w24',who:'苏轼',role:'北宋文学家',ic:'🍃',attr:'MIND',xp:17,
      intro:'我是苏轼。',
      story:'我一生被贬很多次，最远到海南。但我每到一处，都研究当地的肉怎么做才好吃。',
      ask:'本周认真做一顿饭，或者认真吃一顿饭，尝出味道来。',
      why:'把日子过好是最大的本事。再难的时候，也别亏待自己的胃。',
      bless:'愿你这周，有一顿饭吃得心满意足。'},
    {id:'gl_wang_w25',who:'王安石',role:'北宋改革家 / 文学家',ic:'🏛️',attr:'CAREER',xp:17,
      intro:'我是王安石。',
      story:'我写"春风又绿江南岸"，那个"绿"字改了十几次。做大事和写诗一样，都要反复推敲。',
      ask:'本周挑一件你正在纠结的事，写下两个方案的利弊，周末再决定。',
      why:'别在情绪里做决定。放一放，答案常会自己浮出来。',
      bless:'愿你这周，把一个纠结放下。'},
    {id:'gl_nalan_w26',who:'纳兰容若',role:'清代词人',ic:'🌸',attr:'MIND',xp:15,
      intro:'我是纳兰容若。',
      story:'我最怕的不是离别，是本该珍惜的时候，以为还有下次。',
      ask:'本周和一位重要的人好好待一小时，不看手机。',
      why:'陪伴的质量不在时长，在你有没有真的在场。',
      bless:'愿你这周，有一次完整的陪伴。'},
    {id:'gl_lizhimin_w27',who:'李世民',role:'唐太宗',ic:'👑',attr:'CAREER',xp:18,
      intro:'我是李世民。',
      story:'打天下靠自己，守天下靠一群人。我能用房玄龄、杜如晦、魏征，是因为我肯把事交出去。',
      ask:'本周把一件一直自己扛的小事，交给别人或和别人一起做。',
      why:'不是偷懒，是让别人有机会，也让自己腾出手。',
      bless:'愿你这周，学会借一次力。'},
    {id:'gl_huoqubing_w28',who:'霍去病',role:'西汉名将 · 封狼居胥',ic:'⚔️',attr:'BODY',xp:17,
      intro:'我是霍去病。',
      story:'我打仗不喜欢按老套路，皇帝给我兵书，我说不必，临场看形势就好。',
      ask:'本周试一件你从没做过的事，用你自己的方法。',
      why:'别人的经验是参考，不是标准。你的路，得自己走一遍才懂。',
      bless:'愿你这周，走出自己的打法。'},
    {id:'gl_weiqing_w29',who:'卫青',role:'西汉大将军',ic:'🛡️',attr:'BODY',xp:16,
      intro:'我是卫青。',
      story:'我打了很多胜仗，却从不居功。功劳是大家的，骄傲只会让你看不清下一步。',
      ask:'本周做成一件事后，想想这里面谁帮过你，去谢谢他。',
      why:'记得别人的好，路才走得长。',
      bless:'愿你这周，记得说一句谢谢。'},
    {id:'gl_huzongxian_w30',who:'胡宗宪',role:'明代抗倭名臣',ic:'🏯',attr:'CAREER',xp:16,
      intro:'我是胡宗宪。',
      story:'抗倭那些年，最难的不是打仗，是协调各方。人情世故和打仗一样，都是功夫。',
      ask:'本周主动维系一个你重视的关系，哪怕只是一句问候。',
      why:'关系像刀，要常磨才不钝。',
      bless:'愿你这周，把一段重要的关系捂热。'},
    {id:'gl_qijiguang_w31',who:'戚继光',role:'明代抗倭名将 · 戚家军',ic:'⚔️',attr:'BODY',xp:17,
      intro:'我是戚继光。',
      story:'鸳鸯阵厉害，不是因为每个人多强，是十二个人配合得像一个人。',
      ask:'本周做一次需要和别人配合的事，认真配合，不抢也不躲。',
      why:'能配合，是比单打独斗更高级的本事。',
      bless:'愿你这周，体会一次"像一个人一样"的配合。'},
    {id:'gl_liuxiu_w32',who:'刘秀',role:'东汉开国皇帝',ic:'👑',attr:'CAREER',xp:16,
      intro:'我是刘秀。',
      story:'我当了皇帝后没有大肆清算旧账。一个团体要往前走，得让人心安。',
      ask:'本周放下一件一直耿耿于怀的小事，告诉自己"算了"。',
      why:'不是原谅别人，是放过自己。背着走太累。',
      bless:'愿你这周，放下一样一直拎着的东西。'},
    {id:'gl_liguang_w33',who:'李广',role:'西汉飞将军',ic:'🏹',attr:'BODY',xp:15,
      intro:'我是李广。',
      story:'我一生坎坷，但每次上阵还是全力以赴。尽力是我能控制的，也是我给自己的交代。',
      ask:'本周坚持做一件你说了算的事，不管外界怎么评价。',
      why:'你控制不了结果，但能控制态度。把能控制的做好，就是本事。',
      bless:'愿你这周，把"我能控制的那部分"做到位。'},
    {id:'gl_schopenhauer_w34',who:'叔本华',role:'德国哲学家',ic:'🕯️',attr:'MIND',xp:17,
      intro:'我是叔本华。',
      story:'独处是种能力。我一生未婚，很多最好的念头都是在独自散步时来的。',
      ask:'本周留一小时独处，不带手机，走走或坐着，允许自己无聊。',
      why:'无聊不是坏事，它是念头生长的地方。你怕的无聊，其实是创造力。',
      bless:'愿你这周，享受一小时的独处。'},
    {id:'gl_jung_w35',who:'荣格',role:'瑞士心理学家 · 分析心理学',ic:'🧠',attr:'MIND',xp:17,
      intro:'我是荣格。',
      story:'我常说：潜意识没被看见之前，它会主导你的人生，而你把它叫做命运。',
      ask:'本周记录一次你反复出现的情绪，想想它在提醒你什么。',
      why:'情绪不是敌人，是信使。看懂它，你就少一点被"命运"摆布。',
      bless:'愿你这周，读懂一个反复出现的自己。'},
    {id:'gl_freud_w36',who:'弗洛伊德',role:'精神分析创始人',ic:'💭',attr:'MIND',xp:16,
      intro:'我是弗洛伊德。',
      story:'我常被误解成"一切都和童年有关"。其实我想说的是：过去会塑形你，但不必困住你。',
      ask:'本周留意一次你"不合常理"的反应（突然生气、莫名想逃），想想它最早出现在什么时候。',
      why:'不是翻旧账，是看懂现在的自己为什么这样。看懂了，就有选择。',
      bless:'愿你这周，看懂一次自己的反应。'},
    {id:'gl_adler_w37',who:'阿德勒',role:'奥地利心理学家 · 个体心理学',ic:'🧭',attr:'MIND',xp:17,
      intro:'我是阿德勒。',
      story:'我小时候又矮又笨，老师说我不会有出息。但我后来成了心理学家。因为我相信，决定你的不是过去，是你怎么理解过去。',
      ask:'本周写下你常说的一句自我否定（比如"我就是不行"），在旁边写一句相反的证据。',
      why:'不是自我欺骗，是把被情绪遮住的事实摆出来。',
      bless:'愿你这周，改写一句你对自己说过太久的话。'}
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

// 信库签名：扩充/更换周信库后，让本周“尚未接受”的信重新按新库抽取。
// 已接受的信保留（属性与回执已发放，重抽会导致重复领取）；日信不参与此检测。
function guestLibSig(kind){
  return (GUEST_LETTERS[kind]||[]).map(x=>x.id).join('|');
}
function guestCurrent(kind){
  const g=ensureGuestLetters(),slot=g[kind];
  const key=kind==='day'?todayStr():guestWeekKey();
  const sig=guestLibSig(kind);
  const libChanged = kind==='week' && slot.sig!==sig && slot.status!=='accepted';
  if(slot.date!==key||!slot.id||!slot.status||libChanged){
    const pick=guestPick(kind);
    slot.date=key; slot.id=pick?pick.id:''; slot.status=pick?'pending':'skipped';
    if(kind==='week') slot.sig=sig;
  }
  const letter=(GUEST_LETTERS[kind]||[]).find(x=>x.id===slot.id);
  if(!letter||g.blocked.indexOf(letter.id)>=0){
    const pick=guestPick(kind);
    slot.id=pick?pick.id:''; slot.status=pick?'pending':'skipped';
    if(kind==='week') slot.sig=sig;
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
