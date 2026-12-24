'use strict';
const $ = id=>document.getElementById(id);
const shapes={
 video:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M10 9l5 3-5 3Z" fill="currentColor"/>',
 pip:'<rect x="2" y="4" width="20" height="16" rx="3"/><rect x="12" y="7" width="7" height="5" rx="1" fill="currentColor"/>',
 tv:'<rect x="2" y="3.5" width="20" height="14" rx="3"/><path d="M8 21h8"/>',
 photo:'<rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="M3 18l6-4 3 2 5-6 5 7"/>',
 keys:'<rect x="1.5" y="4" width="21" height="16" rx="3"/><path d="M6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12.5h.1M10 12.5h.1M14 12.5h.1M18 12.5h.1M8 16h8"/>',
 chat:'<path d="M21.5 11c0 5-4 9-9.5 9q-2 0-4-.8L3 21l1.1-4.8A9 9 0 012.5 11c0-5 4-9 9.5-9s9.5 4 9.5 9Z"/><path d="M7.6 11h.1M12 11h.1M16.4 11h.1" stroke-width="2.6"/>',
 book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14Z"/>',
 gear:'<path d="M9.4 4.2l.5-2.1h4.2l.5 2.1 2.1 1.2 2.1-.6 2.2 3.7-1.7 1.6v3.8l1.7 1.6-2.2 3.7-2.1-.6-2.1 1.2-.5 2.1H9.9l-.5-2.1-2.1-1.2-2.1.6L3 15.5l1.7-1.6v-3.8L3 8.5l2.2-3.7 2.1.6Z"/><circle cx="12" cy="12" r="3.35"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M15.5 8.5q3 3.5 0 7m3.3-10.2q6 6.7 0 13.4"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
 space:'<path d="M3 9v6h18V9"/>',
 del:'<path d="M21.5 6a2 2 0 00-2-2H9.4a2 2 0 00-1.6.8L2 12l5.8 7.2a2 2 0 001.6.8h10.1a2 2 0 002-2Z"/><path d="M11 9l6 6m0-6-6 6"/>',
 clear:'<path d="M8 20l-5-5a2 2 0 010-3l9-9a2 2 0 013 0l5 5a2 2 0 010 3l-9 9H8zm-1-12 8 8m-5 4h11"/>',
 undo:'<path d="M3 5v6h6M3 11q2-7 10-7a8 8 0 110 16H9"/>',
 hide:'<path d="M3 3l18 18M10 6q7-1 12 6l-2 3M6 7l-4 5q6 8 15 5M9 10a3 3 0 004 4"/>',
 show:'<path d="M2 12q10-14 20 0-10 14-20 0Z"/><circle cx="12" cy="12" r="3"/>',
 shuffle:'<rect x="5" y="2.5" width="16" height="16" rx="3"/><path d="M2 8v10a4 4 0 004 4h10M9 8h8m-8 5h5"/>',
 x:'<path d="M5 5l14 14M5 19L19 5"/>'
};
const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+shapes[id]+'</svg>';
function label(el,shape,txt){el.innerHTML=icon(shape);el.append(txt)}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
let prefs={quiet:false,grow:true,start:'spell',level:0,echo:true,blend:true,cSound:'hard-c',auto:true,plain:false,lower:false,rate:'0.95',voice:''};
try{
 const old=JSON.parse(localStorage.getItem('ww-options')||'{}');
 for(const k of ['echo','blend','auto','plain','lower','quiet','grow'])if(typeof old[k]==='boolean')prefs[k]=old[k];
 if(['videos','spell','favorites','movies','daily','photos','write','find'].includes(old.start))prefs.start=old.start;
 if(Number.isInteger(old.level)&&old.level>=0&&old.level<7)prefs.level=old.level;
 if(['0.75','0.95','1.1'].includes(old.rate))prefs.rate=old.rate;
 if(typeof old.voice==='string')prefs.voice=old.voice;
 if(['hard-c','soft-c','C'].includes(old.cSound))prefs.cSound=old.cSound;
}catch{}
function save(){try{localStorage.setItem('ww-options',JSON.stringify(prefs))}catch{}}
let talking='favorites', learning='find', cards=[], board='spell', alt=false, reading=false, toastTimer, hiddenExample=false, task=0;
const states={spell:{text:'',undo:''},quick:{text:''},practice:{text:'',undo:''}};
const current=()=>states[board];
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ.?';
const symbols=Array.from("1234567890.,?!'-:;@#+=()/%&*");
const small=x=>prefs.lower?x.toLowerCase():x.toUpperCase();
const standard=[['mat','MAT'],['cat','ACT'],['sun','SUN'],['dog','DGO'],['map','MAP'],['stop','OPST']];
let lessons=standard;
const phrases=[
 ['yes','Yes','Yes'],['no','No','No'],['stop','Stop','Stop'],['help','Help','I need help'],
 ['more','More','I want more'],['done','All done','All done'],['break','Break','I need a break'],['juice','Juice','I want juice'],
 ['bathroom','Bathroom','I need the bathroom'],['hungry','Hungry','I am hungry'],['hurt','I hurt','I hurt'],['love','I love you','I love you']
];
function notice(msg){
 if($('options').open){$('audioNote').textContent=msg;return}
 clearTimeout(toastTimer);
 $('toast').textContent=msg;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,3300);
}
function finish(err){
 sounding=false;
 reading=false;label($('speak'),'sound','Speak');$('speak').classList.remove('stop');
 $('speak').removeAttribute('aria-label');
 if(err)notice(err);
}
function silence(){speech.stop();finish()}
// Keep word practice aligned with the cat lesson. A single C on the
// spelling board uses the chosen clip, even with a device voice selected.
function cClip(){
 const key=board==='spell'?prefs.cSound:'hard-c';
 return {key,text:{'hard-c':'cat','soft-c':'city',C:'see'}[key]};
}
function say(text){
 if(!text.trim()){notice(board==='quick'?'Choose a message first.':'Tap a letter first.');return}
 silence();
 if(!$('options').open){reading=true;label($('speak'),'stop','Stop');$('speak').classList.add('stop');$('speak').setAttribute('aria-label','Stop reading')}
 const request=requestKey(text);
 if(Object.hasOwn(CLIPS,request)){
   speech.playClip(request,Number(prefs.rate),finish);return;
 }
 const sentence=text.trim().toLowerCase().replace(/(^|[.?!]\s+)([a-z])/g,(_,a,b)=>a+b.toUpperCase()).replace(/\bi\b/g,'I');
 const message=board!=='quick' && /^c[.?!]*$/i.test(sentence)?cClip():{text:sentence};
 speech.send({...message,rate:Number(prefs.rate),voice:prefs.voice,note:notice,end:finish});
}
function speak(){if(reading)silence();else say(current().text)}
function render(){
 const s=current(), output=board==='quick'?s.text:small(s.text);
 $('draft').textContent=output;
 $('prompt').textContent={spell:'Tap a letter to start',quick:prefs.quiet?'Choose a picture':'Tap a picture to speak',practice:'Try the word below'}[board];
 $('prompt').hidden=!!output;$('caret').hidden=board==='quick';
 $('paper').classList.toggle('empty',!output);
 $('paper').classList.toggle('long',output.length>22);
 $('paper').scrollTop=$('paper').scrollHeight;
 if(board==='practice'){
  const word=lessons[task]?.[0]?.toUpperCase();
  const exact=word&&word===s.text;
  $('paper').classList.toggle('match',!!exact);
  $('matched').hidden=!exact;
 }else{$('paper').classList.remove('match');$('matched').hidden=true}
 if(board!=='quick'){
  const undo=!s.text && !!s.undo;
  label($(board==='practice'?'again':'clear'),undo?'undo':'clear',undo?'Undo':'Clear');
 }
}
// Use known spellings only. A prefix in Words must belong to the current lesson.
const blendWords=Object.keys(CLIPS).filter(k=>k.startsWith('blend-')).map(k=>k.slice(6));
let sounding=false;
function tryBlend(key,text){
 if(!prefs.blend || prefs.quiet || !prefs.echo || !/^[A-Z]$/.test(key))return false;
 const word=text.toLowerCase().match(/(?:^|[\s.?!,;:])([a-z]+)$/)?.[1];
 if(!word)return false;
 const lesson=board==='practice'?lessons[task][0].toLowerCase():null;
 if(lesson ? !blendWords.includes(lesson)||!lesson.startsWith(word) :
    !blendWords.some(w=>w.startsWith(word)) || (word.includes('c')&&prefs.cSound!=='hard-c'))return false;
 const complete=lesson?word===lesson:blendWords.includes(word);
 const unit=key==='O' && (lesson==='dog'||lesson==='log')?'aw':key.toLowerCase();
 const clip=complete?'blend-'+word:unit==='c'?'hard-c':'unit-'+unit;
 if(!Object.hasOwn(CLIPS,clip))return false;
 silence();
 sounding=true;
 if(complete){
   reading=true;label($('speak'),'stop','Stop');$('speak').classList.add('stop');
   $('speak').setAttribute('aria-label','Stop blending');
 }
 speech.playClip(clip,Number(prefs.rate),finish);
 return true;
}
function add(key){
 if(board==='quick')return;
 const s=current();
 if(key===' '&&(!s.text||s.text.endsWith(' ')))return;
 if(sounding && key!==' ')silence();
 if(reading && key!==' ')silence();
 if(/[.?!,;:]/.test(key))s.text=s.text.trimEnd();
 s.text+=key;s.undo='';render();
 if(board==='spell' && !prefs.quiet && prefs.auto && /[.?!]/.test(key) && /[A-Z0-9]/.test(s.text)){
  const prior=s.text.slice(0,-1).search(/[^.?!]*$/);
  const sentence=s.text.slice(prior);
  if(/[A-Z0-9]/.test(sentence))say(sentence);
 }else if(key!==' '&&prefs.echo&&!prefs.quiet){
  if(tryBlend(key,s.text))return;
  const clip=key==='C'?cClip():{key,text:key};
  speech.send({...clip,rate:Number(prefs.rate),voice:prefs.voice,end:err=>{if(err)notice(err)}});
 }
}
function del(){
 if(board==='quick')return;
 silence();const s=current();s.text=s.text.slice(0,-1);render();
}
function clearOrUndo(){
 if(board==='quick')return;
 silence();const s=current();
 if(s.text){s.undo=s.text;s.text=''}else{s.text=s.undo;s.undo=''}
 render();
}
function keys(id,items){
 const block=$(id);block.replaceChildren();
 for(const key of items){
  const b=document.createElement('button');
  b.className='key'+(!alt && ['.','?'].includes(key)?' punc':'');
  b.textContent=small(key); b.dataset.key=key;
  if(key==='C')b.setAttribute('aria-label','c');
  if(key==='.'||key==='?')b.setAttribute('aria-label',key==='.'?'Period':'Question mark');
  b.onclick=()=>add(key);
  block.append(b);
 }
}
function keyboard(){
 keys('keys',alt?symbols:alphabet);
 $('toggle').textContent=alt?'ABC':'123';
 $('toggle').setAttribute('aria-label',alt?'Letters':'Numbers and symbols');
 $('keys').setAttribute('aria-label',alt?'Numbers and symbols':'Letters');
}
function practice(){
 if(!lessons.length)return;
 const [word,letters,card]=lessons[task];
 $('target').textContent=small(word);
 $('target').hidden=hiddenExample;
 if(card){
   const img=new Image();img.alt=card.title;img.src=card.img;
   $('picture').replaceChildren(img);
 }else $('picture').innerHTML=picture(word);
 $('model').classList.toggle('longWord',word.length>4);
 $('listen').setAttribute('aria-label','Listen to '+word);
 label($('example'),hiddenExample?'show':'hide',hiddenExample?'Show word':'Hide word');
 keys('choices',letters);$('choices').style.gridTemplateColumns='repeat('+Math.min(4,letters.length)+',1fr)';$('choices').classList.toggle('many',letters.length>4);
}
function changeCase(){
 $('case').setAttribute('aria-pressed',prefs.lower);
 $('case').setAttribute('aria-label',prefs.lower?'Use uppercase letters':'Use lowercase letters');
 $('case').title=$('case').getAttribute('aria-label');
 keyboard();practice();render();if(board==='practice'&&learning==='find')drawSounds();
}
function pick(mode){
 if(mode===board)return;
 if(board==='practice')endRecording();
 silence();board=mode;$('toast').hidden=true;
 for(const [name,place] of Object.entries({spell:'spelling',quick:'talk',practice:'learn'})){
   $(name).setAttribute('aria-pressed',mode===name);$(place).hidden=mode!==name;
 }
 $('case').style.visibility=mode==='quick'?'hidden':'visible';
 if(mode==='quick')showTalk(talking);
 displayBoard();
}
for(const mode of Object.keys(states))$(mode).onclick=()=>pick(mode);
$('speak').onclick=speak;
$('space').onclick=()=>add(' ');
$('clear').onclick=$('again').onclick=clearOrUndo;
$('remove').onclick=$('del').onclick=del;
$('toggle').onclick=()=>{alt=!alt;keyboard()};
$('case').onclick=()=>{prefs.lower=!prefs.lower;save();changeCase();syncVideoCase()};
$('example').onclick=()=>{hiddenExample=!hiddenExample;practice()};
$('listen').onclick=()=>say(lessons[task][0]);
$('next').onclick=()=>{
 silence();task=(task+1)%lessons.length;
 states.practice={text:'',undo:''};practice();render();
};
function voiceList(){
 const list=speech.voices(),menu=$('voice');
 menu.replaceChildren(new Option('Automatic',''),new Option('Built-in only','built-in'));
 for(const v of list)menu.add(new Option(v.name+' ('+v.lang+')',v.voiceURI));
 menu.value=Array.from(menu.options).some(o=>o.value===prefs.voice)?prefs.voice:'';
 $('audioNote').textContent=list.length && menu.value!=='built-in'?'The device reads messages. Built-in clips play individual keys.':'Built-in audio reads common words and spells other words. For full sentences, use a local English voice in Safari.';
}
window.speechSynthesis?.addEventListener?.('voiceschanged',voiceList);
$('settings').onclick=()=>{silence();panel('board');voiceList();$('options').showModal();$('options').scrollTop=0};
$('close').onclick=$('done').onclick=()=>$('options').close();
$('options').addEventListener('close',silence);
$('test').onclick=()=>say('This is my voice.');
for(const k of ['rate','echo','blend','cSound','auto','plain','voice']){
 const el=$(k),prop=el.type==='checkbox'?'checked':'value';
 el[prop]=prefs[k];
 el.onchange=()=>{silence();prefs[k]=el[prop];save();document.body.classList.toggle('plain',prefs.plain);if(k==='voice')voiceList()};
}
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||e.isComposing||document.querySelector('dialog[open]')||e.target.closest('video,select,input,textarea'))return;
 if(board==='practice'&&learning==='find'){
  if(e.key==='Escape')silence();
  if(!e.repeat&&e.key.length===1&&choicesNow().includes(e.key.toUpperCase())){e.preventDefault();answerSound(e.key.toUpperCase())}
  return;
 }
 if(board==='practice'&&!lessons.length)return;
 if(e.key==='Escape'){silence();return}
 if((e.key==='Enter'||e.key===' ') && e.target.matches('button:focus-visible'))return;
 if(e.key==='Enter'){e.preventDefault();if(!e.repeat)speak();return}
 if(board==='quick')return;
 if(e.key==='Backspace'){e.preventDefault();del();return}
 const k=e.key.toUpperCase();
 if(k.length!==1||!(board==='spell'?(alphabet+symbols.join('')+' '):lessons[task][1]).includes(k))return;
 e.preventDefault();if(e.repeat)return;
 if(e.target.matches('button'))$('paper').focus({preventScroll:true});
 const b=k===' '?$('space'):Array.from($(board==='spell'?'keys':'choices').children).find(b=>b.dataset.key===k);
 if(b){b.classList.add('press');setTimeout(()=>b.classList.remove('press'),130)}
 add(k);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();endRecording()}});
document.body.classList.toggle('plain',prefs.plain);changeCase();
