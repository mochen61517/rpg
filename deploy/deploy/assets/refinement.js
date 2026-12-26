/* Everyday actions and their archives share the existing save format. */
function setupMemoryEntry(){
  const slot=document.getElementById('tmEditorSlot');if(!slot)return;
  let editor=document.getElementById('memoryEntry');
  if(!editor){
    editor=document.createElement('section');editor.id='memoryEntry';editor.className='panel memory-entry';
    editor.innerHTML='<div class="memory-entry-head"><h2>✉️ 写给未来的自己 <span class="tip" data-tip="写一封信给未来的自己，选好开启时间封存；到那天会在下方「可开启」里出现。每次封存 +'+FUTURE_LETTER_XP+' XP。">ⓘ</span></h2></div><div data-memory-form="letter"></div>';
  }
  slot.prepend(editor);
  const form=document.querySelector('#capsuleBox .cap-future');
  if(form){
    const holder=editor.querySelector('[data-memory-form="letter"]');
    const drafts=Array.from(holder.querySelectorAll('input:not([type=file]),textarea,select')).filter(e=>e.id).map(e=>({id:e.id,value:e.value}));
    holder.replaceChildren(form);
    drafts.forEach(d=>{const field=Array.from(holder.querySelectorAll('[id]')).find(e=>e.id===d.id);if(field)field.value=d.value;});
  }
  const useful=document.querySelector('#jpFragments .lc-useful');
  if(useful){useful.id='usefulArchive';const fp=document.getElementById('tm-fragments-pane');if(fp)fp.append(useful);useful.classList.add('clarity-fold-host');useful.querySelector('summary').textContent='今日有用感 · 查看记录';}
  clarityWrap(document.getElementById('jpFragments'),'今日碎片 · 查看记录','jpFragments');
  setupMemoryTabs();
}
function petBirthdayImage(name){
  const normalized=String(name||'').trim().toLocaleLowerCase();
  const pet=(S.pets||[]).find(p=>String(p.name||'').trim().toLocaleLowerCase()===normalized);
  const custom=pet&&(pet.avatar||pet.image||pet.img);
  if(custom&&isValidDataUrl(custom))return custom;
  if(pet?.photo==='assets/pet-mudan.jpg')return pet.photo;
  return Array.from(document.querySelectorAll('#jpProfile .pet img')).find(img=>String(img.alt||'').trim().toLocaleLowerCase()===normalized)?.getAttribute('src')||'';
}
function setupRefinement(){
  setupMemoryEntry();
  const pets=document.querySelector('#jpProfile .pets');
  const mudan=(S.pets||[]).find(p=>p.id==='pet-mudan'||p.name==='牡丹');
  if(pets&&mudan&&!pets.querySelector('[data-pet="mudan"]')){
    const card=document.createElement('div');card.className='pet';card.dataset.pet='mudan';
    card.innerHTML='<img src="assets/pet-mudan.jpg" alt="牡丹"><div><div class="pet-name">牡丹</div><div class="pet-meta">母猫 · 英短 · 约 '+petAgeInfo(mudan).catYears+' 岁</div></div>';pets.append(card);
  }
  document.getElementById('growthSubjectivity')?.remove();
  const tasks=document.querySelector('#st-action-pane .today-task-panel'),taskPane=document.getElementById('at-task-pane');if(tasks&&taskPane&&tasks.parentElement!==taskPane)taskPane.append(tasks);
  document.getElementById('activeCommissions')?.remove();
}
const PRACTICAL_NPC_TASKS={
  lin:['练习 10 分钟羽毛球步法','练 20 次发球，记录落点是否稳定','看一段自己的打球录像，写下一个改进点'],
  shen:['收藏一个合适的岗位，写下匹配理由','修改简历中的一条项目经历','花 15 分钟准备一个面试问题'],
  yun:['做 10 分钟舒缓拉伸','到户外散步 15 分钟','睡前留出 15 分钟不看手机'],
  bailu:['弹琴 10 分钟，慢练一小段','阅读 10 页，记下一句有感触的话','完整唱一首喜欢的歌']
};
function ensurePracticalNpcTasks(){
  if(S.npc.active.some(q=>q.practical))return;
  NPCS.forEach(p=>{
    (PRACTICAL_NPC_TASKS[p.id]||[]).forEach(t=>S.npc.active.push({npc:p.id,id:id(),t,a:p.a,xp:30,done:false,practical:true}));
  });
  save();
}

function setupMemoryTabs(){
  const tabs=document.getElementById('tmTabs');if(!tabs)return;
  if(typeof switchTimeMemoryTab==='function') switchTimeMemoryTab(S.uiPrefs?.memoryTab||'diary',true,false);
}
// 兼容旧调用：旧三 tab 已升级为「时间记忆」四 tab
function switchMemoryTab(tab,adjustEditor=true,persist=true){
  if(typeof switchTimeMemoryTab==='function') switchTimeMemoryTab(tab,adjustEditor,persist);
}
