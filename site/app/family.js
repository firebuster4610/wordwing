'use strict';
function item(tag,cls,txt){
 const el=document.createElement(tag); if(cls)el.className=cls;
 if(txt!==undefined)el.textContent=txt;return el;
}
function button(txt,cls,click){const b=item('button',cls,txt);b.type='button';b.onclick=click;return b}
function press(ids,val){ids.forEach(id=>$(id).setAttribute('aria-pressed',id===val))}
function confirmRemove(text,accept){
 $('confirmText').textContent=text;$('confirmBox').showModal();$('cancelDelete').focus();
 $('doDelete').onclick=()=>{$('confirmBox').close();accept()};
}
$('cancelDelete').onclick=()=>$('confirmBox').close();
function panel(id){
 if(typeof stopSample==='function')stopSample();
 for(const k of ['board','photo','history']){
  $(k+'Panel').hidden=k!==id;
  $(k+'Tab').setAttribute('aria-pressed',k===id);
 }
 if(id==='history')showProgress();
 if(id==='photo')listCards();
 $('options').scrollTop=0;
}
for(const k of ['board','photo','history'])$(k+'Tab').onclick=()=>panel(k);
function quietSettings(){
 for(const k of ['auto','echo','blend']){$(k).disabled=prefs.quiet;$(k).parentElement.classList.toggle('dim',prefs.quiet)}
}
for(const k of ['quiet','start','grow']){
 const prop=k==='start'?'value':'checked';
 $(k)[prop]=prefs[k];$(k).onchange=()=>{silence();prefs[k]=$(k)[prop];save();quietSettings();render()};
}
quietSettings();
let hold=null;
$('awake').disabled=!navigator.wakeLock;
if(!navigator.wakeLock)$('wakeNote').textContent='This browser does not support keeping the screen awake.';
$('awake').onchange=async()=>{
 if(!$('awake').checked){
  await hold?.release(); hold=null;$('wakeNote').textContent='Normal screen timeout is on.';return;
 }
 try{
  const lock=await navigator.wakeLock.request('screen');hold=lock;
  if(!$('awake').checked){await lock.release();return}
  $('wakeNote').textContent='Screen awake while visible. The device can still release this setting.';
  lock.addEventListener('release',()=>{if(hold===lock){
   hold=null;$('awake').checked=false;$('wakeNote').textContent='Normal screen timeout is on.';
  }});
 }catch{$('awake').checked=false;$('wakeNote').textContent='The device declined. Check battery settings or try Safari.'}
};
// Picture boards never write selections to the observation log.
const backdrop=(fill,g)=>'<circle cx="40" cy="40" r="34" fill="'+fill+'"/>'+g;
Object.assign(pictures,{
 play:backdrop('#d5ecff','<path d="M32 21l25 19-25 19z" fill="#226ad3" stroke="#226ad3" stroke-width="5"/>'),
 rewind:backdrop('#d9ecff','<path d="M27 29a17 17 0 1 1-2 20m0-31v14h14" stroke="#2167c4" stroke-width="6"/>'),
 change:backdrop('#dbf2ed','<path d="M20 39l15-12v26zM40 39l15-12v26z" fill="#0e857b" transform="rotate(180 40 40)"/><path d="M61 26v28" stroke="#0e857b" stroke-width="5"/>'),
 funny:backdrop('#ffe49c','<path d="M18 42q22 48 44 0z" fill="#78402c"/><path d="M19 32q8-12 14 0m12 0q8-12 14 0" stroke="#78402c" stroke-width="5"/><path d="M30 57q10-8 20 0q-10 12-20 0" fill="#ff8779"/>'),
 loud:backdrop('#ffe1d8','<path d="M17 34h9l12-11v34L26 46h-9z" fill="#af4134"/><path d="M47 31q10 9 0 18m7-25q18 16 0 32" stroke="#b64235" stroke-width="5"/>'),
 scared:backdrop('#e0deff','<path d="M20 27l9-6m31 6-9-6" stroke="#544281" stroke-width="4"/><path d="M26 36v1m28-1v1" stroke="#544281" stroke-width="8"/><ellipse cx="40" cy="54" rx="8" ry="10" fill="#544281"/>')
});
const movieCards=[
 ['rewind','Again','Please play it again'],['break','Pause','Please pause'],['change','Different show','I want to watch something else'],['stop','Stop','I want to stop'],
 ['love','I like it','I like it'],['funny','Funny','Funny'],['loud','Too loud','Too loud'],['scared','Scared','I am scared'],
 ['yes','Yes','Yes'],['no','No','No'],['help','Help','I need help'],['done','All done','All done']
];
function imageOf(card){
 const img=new Image();img.src=card.img;img.alt='';return img;
}
function showTalk(id){
 if(id!==talking){silence();states.quick.text=''}
 talking=id;press(['favorites','daily','movies','photos'],id);
 const area=$('phrases');area.replaceChildren();area.classList.toggle('photoGrid',id==='photos');
 const set=id==='favorites'?favorites:id==='daily'?phrases:id==='movies'?movieCards:cards.map(c=>[null,c.title,c.phrase||c.title,c]);
 if(!set.length){
  const intro=item('div','emptyInfo','Your photo cards will appear here.');
  intro.append(button('Add a photo','subtle',()=>{$('settings').click();panel('photo')}));area.append(intro);
 }
 for(const [art,title,phrase,card] of set){
  const btn=button('', 'key',()=>{
   for(const el of area.children)el.classList.toggle('selected',el===btn);
   states.quick.text=phrase;render();if(!prefs.quiet)say(phrase);
  });
  const photo=card||cards.find(c=>c.slot===art);
  if(photo)btn.append(imageOf(photo));else btn.innerHTML=picture(art);
  btn.append(item('span','cardName',title));btn.title=phrase;
  btn.setAttribute('aria-label',title===phrase?title:title+' — '+phrase);
  if(states.quick.text===phrase)btn.classList.add('selected');
  area.append(btn);
 }
 if(board==='quick')render();
}
for(const id of ['favorites','daily','movies','photos'])$(id).onclick=()=>showTalk(id);
function displayBoard(){
 const finding=board==='practice'&&learning==='find';
 $('strip').hidden=finding;$('soundPrompt').hidden=!finding;
 $('sounds').hidden=!finding;$('lesson').hidden=learning==='find'||!lessons.length;
 $('noWords').hidden=learning!=='myWords'||!!lessons.length;
 $('speak').disabled=board==='practice'&&!lessons.length;
 press(['find','write','myWords'],learning);
 if(finding)drawSounds();
 render();
}
function showLearn(id,n=0){
 if(id!=='find')endRecording();
 learning=id;silence();task=n;hiddenExample=false;
 lessons=id==='myWords'?cards.filter(c=>/^[A-Za-z]{2,8}$/.test(c.title)).map(c=>{
  const word=c.title.toUpperCase();return [word,Array.from(new Set(word)).sort().join(''),c]
 }):standard;
 states.practice={text:'',undo:''};
 practice();displayBoard();
}
for(const id of ['find','write','myWords'])$(id).onclick=()=>{if(id!==learning)showLearn(id)};
// Prompts and free exploration are distinct. No letter is evaluated before Hear sound.
const groups=['MAT','SPN','COD','UGIF','HBLR','EWKY','JVZQX'];
let group=prefs.level,count=2,target=0,hits={},trial=null,saving=false;
function choicesNow(){return groups[group].slice(0,count)}
function candidate(){return choicesNow()[target]}
function showLetter(l){return l==='Q'?small('QU'):small(l)}
function exampleText(l){return showLetter(l)+'  ·  '+anchors[l]}
function sound(l){
 finish();speech.practiceSound(l,Number(prefs.rate),notice);
}
function paintChoice(letter,kind){
 for(const b of $('targets').children){
  b.classList.toggle('found',kind==='found'&&b.dataset.letter===letter);
  b.classList.toggle('hinted',kind==='hint'&&b.dataset.letter===letter);
 }
}
function drawSounds(){
 const t=$('targets');t.replaceChildren();
 for(const l of choicesNow()){
  const btn=button(showLetter(l),'key',()=>answerSound(l));
  if(l==='C')btn.setAttribute('aria-label','c');
  btn.dataset.letter=l;t.append(btn);
 }
 t.style.setProperty('--cols',choicesNow().length);
 $('cue').textContent=trial?.status || 'Listen or explore';
 if(trial?.matched)paintChoice(candidate(),'found');else if(trial?.hint)paintChoice(candidate(),'hint');
}
function newTrial(){
 trial={heard:false,matched:false,hint:false,first:null,status:''};drawSounds();
}
function setCue(txt){trial.status=txt;$('cue').textContent=txt}
function answerSound(l){
 if(!trial.heard){
  setCue(exampleText(l));sound(l);
  return;
 }
 if(!trial.first){
  trial.first=l;
  if(saving)logChoice(l);
  if(!trial.hint&&l===candidate())hits[l]=(hits[l]||0)+1;
 }
 if(l===candidate()){
  trial.matched=true;paintChoice(l,'found');setCue('✓  '+exampleText(l));
 }else if(!trial.matched){setCue(exampleText(l))}
 else{setCue('✓  '+exampleText(candidate()))}
 sound(l);
}
$('hear').onclick=()=>{
 trial.heard=true;
 if(!trial.matched&&!trial.hint)setCue('Find the sound');
 sound(candidate());
};
$('hint').onclick=()=>{
 if(!trial.matched){trial.hint=true;trial.heard=true;paintChoice(candidate(),'hint');setCue(exampleText(candidate()))}
 sound(candidate());
};
function resetGroup(i){group=i;count=prefs.grow?2:groups[i].length;target=0;hits={};newTrial()}
$('advance').onclick=()=>{
 silence();
 const ready=prefs.grow&&Array.from(choicesNow()).every(c=>hits[c]>=2);
 if(ready&&count<groups[group].length){count++;target=count-1}
 else if(ready&&group<groups.length-1){resetGroup(group+1);return}
 else target=(target+1)%count;
 newTrial();
};
groups.forEach((g,i)=>$('level').add(new Option(g.split('').map(l=>l==='Q'?'QU':l).join(' · '),i)));
$('level').value=String(prefs.level);
$('level').onchange=()=>{prefs.level=Number($('level').value);save();resetGroup(prefs.level)};
$('grow').addEventListener('change',()=>resetGroup(prefs.level));
// Progress is opt-in for one visible practice session. Independence can only be marked by an observer.
const logKey='ww-first-choice-v1';
let log=[];
try{
 const data=JSON.parse(localStorage.getItem(logKey)||'[]');
 if(Array.isArray(data))log=data.filter(r=>/^[A-Z]$/.test(r.goal)&&/^[A-Z]$/.test(r.tap)&&/^[A-Z]{2,5}$/.test(r.letters)&&Number.isSafeInteger(r.when)&&['unknown','independent','helped','shown'].includes(r.support)).slice(-500);
}catch{}
function saveLog(next){
 try{localStorage.setItem(logKey,JSON.stringify(next));log=next;return true}
 catch{$('saveStatus').textContent='Storage unavailable. No new results saved.';return false}
}
function recordLabel(){
 $('record').textContent=saving?'Stop saving taps':'Start saving practice taps';
 $('listening').hidden=!saving;
}
function endRecording(){
 if(!saving)return;
 saving=false;recordLabel();$('saveStatus').textContent='Saving is off.';
}
function logChoice(l){
 const entry={when:Date.now(),goal:candidate(),tap:l,letters:choicesNow(),support:trial.hint?'shown':'unknown'};
 if(!saveLog(log.concat(entry).slice(-500))){endRecording();notice('Saving stopped. Browser storage is unavailable.')}
}
$('record').onclick=()=>{
 if(saving){endRecording();return}
 if(!saveLog(log))return;
 $('options').close();pick('practice');showLearn('find');newTrial();saving=true;recordLabel();
 $('saveStatus').textContent='Saving first taps until you stop or leave Sounds.';
};
$('listening').onclick=endRecording;
function tally(rows){
 const matches=rows.filter(x=>x.tap===x.goal).length;
 return rows.length?matches+'/'+rows.length+' · '+Math.round(matches/rows.length*100)+'%':'—';
}
function dateLabel(ms){return new Date(ms).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})}
function showProgress(){
 const out=$('progress');out.replaceChildren();
 $('exportCSV').disabled=$('eraseLog').disabled=!log.length;recordLabel();
 if(!log.length){out.append(item('p','emptyInfo','No observations saved yet.'));return}
 const stats=item('div','metrics');
 for(const [title,rows] of [['First taps',log.filter(r=>r.support!=='shown')],['Independent',log.filter(r=>r.support==='independent')],['With help',log.filter(r=>r.support==='helped'||r.support==='shown')]]){
  const box=item('div','metric');box.append(item('span','',title),item('b','',tally(rows)));stats.append(box);
 }
 out.append(item('h3','','First-tap matches'),stats,item('p','caption','First taps include unclassified and adult-assisted attempts. Show me trials appear only under With help.'));
 const byDay=new Map();
 for(const r of [...log].reverse()){
  const key=dateLabel(r.when);
  if(!byDay.has(key))byDay.set(key,[]);
  byDay.get(key).push(r);
 }
 const tbl=item('table','byday');
 const heads=item('tr');['Practice day','First taps','Independent'].forEach(txt=>heads.append(item('th','',txt)));tbl.append(heads);
 for(const [day,entries] of Array.from(byDay).slice(0,7)){
  const tr=item('tr');
  for(const txt of [day,tally(entries.filter(x=>x.support!=='shown')),tally(entries.filter(x=>x.support==='independent'))])tr.append(item('td','',txt));
  tbl.append(tr);
 }
 out.append(item('h3','','Last seven practice days'),tbl,item('h3','','Review taps'));
 const list=item('div','tapList');
 for(const r of [...log].reverse()){
  const row=item('div','tapRow');
  const info=item('div');info.append(item('b','',r.goal===r.tap?'Matched '+r.goal:'Heard '+r.goal+' · tapped '+r.tap),item('small','',new Date(r.when).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' · '+r.letters.split('').join(' ')));
  const choice=item('select');choice.setAttribute('aria-label','Support for '+r.goal+' at '+new Date(r.when).toLocaleString());
  if(r.support==='shown'){choice.add(new Option('Show me','shown'));choice.disabled=true}
  else {for(const [key,label] of [['unknown','Unknown'],['independent','Independent'],['helped','With help']])choice.add(new Option(label,key))}
  choice.value=r.support;
  choice.onchange=()=>{
   const pos=list.scrollTop;
   if(saveLog(log.map(x=>x===r?{...x,support:choice.value}:x))){showProgress();$('progress').querySelector('.tapList').scrollTop=pos}
   else choice.value=r.support;
  };
  row.append(info,choice);list.append(row);
 }
 out.append(list);
}
$('eraseLog').onclick=()=>confirmRemove('Remove all saved practice observations from this browser?',()=>{
 endRecording();if(saveLog([])){$('saveStatus').textContent='History cleared.';showProgress()}
});
$('exportCSV').onclick=()=>{
 const lines=['Time UTC,Choices,Target,First tap,Match,Support',...log.map(r=>[new Date(r.when).toISOString(),r.letters,r.goal,r.tap,r.goal===r.tap?'yes':'no',r.support].join(','))];
 const link=item('a');link.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv'}));link.download='Wordwing-practice.csv';
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
// Photo thumbnails and their labels are private to this browser profile.
let db,activeId=null,photoReady=false,processing=false,pictureSeq=0;
function dbOp(op,value){
 return new Promise((ok,fail)=>{
  if(!db){fail(new Error('Browser storage unavailable'));return}
  const tx=db.transaction('cards',op==='getAll'?'readonly':'readwrite');
  const store=tx.objectStore('cards');
  const req=op==='delete'?store.delete(value):op==='put'?store.put(value):store.getAll();
  tx.oncomplete=()=>ok(req.result);
  tx.onabort=tx.onerror=()=>fail(tx.error);
 });
}
function resetPhoto(){
 $('photoForm').reset();activeId=null;pictureSeq++;
 $('thumb').removeAttribute('src');$('thumb').hidden=true;
 $('saveCard').textContent='Save photo card';$('cancelEdit').hidden=true;
 $('photoMessage').textContent='';processing=false;
}
async function loadCards(){
 cards=await dbOp('getAll');photoReady=true;listCards();
 if($('watchHome').open&&!$('libraryView').hidden)$('toTiles').click();
 if(talking==='photos')states.quick.text='';
 if(board==='quick')showTalk(talking);
 if(typeof refreshTargets==='function')refreshTargets();
 if(learning==='myWords')showLearn('myWords');
}
function listCards(){
 const area=$('cardList');area.replaceChildren();
 for(const card of cards){
  const row=item('div','savedCard'),title=item('div','cardText');
  title.append(item('b','',card.title),item('small','',card.phrase||card.title));
  const edit=button('Edit','subtle',()=>{
   resetPhoto();activeId=card.id;$('thumb').src=card.img;$('thumb').hidden=false;
   $('favoriteSlot').value=card.slot||'';$('cardLabel').value=card.title;$('cardPhrase').value=card.phrase;
   $('saveCard').textContent='Update card';$('cancelEdit').hidden=false;
   $('options').scrollTop=0;
  });
  const remove=button('Remove','danger',()=>confirmRemove('Remove “'+card.title+'” from Wordwing on this device?',async()=>{
   try{await dbOp('delete',card.id);const next={...samples};delete next['photo-'+card.id];saveSamples(next);if(activeId===card.id)resetPhoto();await loadCards();$('photoMessage').textContent='Card removed.'}
   catch{$('photoMessage').textContent='Could not remove this card. Please try again.'}
  }));
  row.append(imageOf(card),title,edit,remove);area.append(row);
 }
}
function cardError(){$('photoMessage').textContent='Photo storage is unavailable in this browser. Try a regular Safari window.'}
function setupPhotos(){
 try{
  const req=indexedDB.open('wordwing-photo-cards',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('cards',{keyPath:'id',autoIncrement:true});
  req.onerror=req.onblocked=cardError;
  req.onsuccess=()=>{db=req.result;db.onversionchange=()=>db.close();loadCards().catch(cardError)};
 }catch{cardError()}
}
$('fileBtn').onclick=()=>$('photoFile').click();
$('cancelEdit').onclick=resetPhoto;
$('photoFile').onchange=async()=>{
 const file=$('photoFile').files[0];if(!file)return;
 const request=++pictureSeq;processing=true;$('photoMessage').textContent='Preparing photo…';
 const temp=URL.createObjectURL(file);
 try{
  if(!/^image\/(png|jpeg|webp|heic|heif)$/i.test(file.type))throw Error('format');
  const im=new Image();im.src=temp;await im.decode();
  if(request!==pictureSeq)return;
  const c=item('canvas'),ratio=Math.min(1,640/Math.max(im.naturalWidth,im.naturalHeight));
  c.width=Math.max(1,Math.round(im.naturalWidth*ratio));c.height=Math.max(1,Math.round(im.naturalHeight*ratio));
  const cx=c.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,c.width,c.height);cx.drawImage(im,0,0,c.width,c.height);
  $('thumb').src=c.toDataURL('image/jpeg',.86);$('thumb').hidden=false;
  $('photoMessage').textContent='Ready to label.';
 }catch{if(request===pictureSeq)$('photoMessage').textContent='Could not read this picture. Choose a JPG or PNG instead.'}
 finally{URL.revokeObjectURL(temp);if(request===pictureSeq){processing=false;$('photoFile').value=''}}
};
$('photoForm').onsubmit=async e=>{
 e.preventDefault();if(processing)return;
 if(!photoReady){cardError();return}
 const title=$('cardLabel').value.trim(),phrase=$('cardPhrase').value.trim();
 if(!title||$('thumb').hidden){$('photoMessage').textContent='Choose a photo and enter a label.';return}
 const slot=$('favoriteSlot').value;
 if(slot&&cards.some(c=>c.slot===slot&&c.id!==activeId)){$('photoMessage').textContent='That picture is already assigned. Edit its existing photo card first.';return}
 const value={title,phrase,slot,img:$('thumb').src};if(activeId!==null)value.id=activeId;
 $('saveCard').disabled=true;
 try{
  await dbOp('put',value);resetPhoto();await loadCards();
  $('photoMessage').textContent='Saved on this device. Open Quick words and choose My photos.';
 }catch{$('photoMessage').textContent='Could not save the card. Check available browser storage.'}
 finally{$('saveCard').disabled=false}
};
// The video element is a sibling of the boards. Switching boards cannot reload the player.
const player=$('player');
let filmUrl=null,videoWord=null;
$('pipIcon').innerHTML=icon('pip');
$('watch').onclick=()=>{silence();$('watchMenu').showModal();$('watchMenu').scrollTop=0};
$('watchMenu').querySelector('.dismiss').onclick=()=>$('watchMenu').close();
function closeFilm(){
 resetMarks();
 player.pause();player.removeAttribute('src');player.removeAttribute('poster');player.load();
 if(filmUrl)URL.revokeObjectURL(filmUrl);
 filmUrl=null;videoWord=null;$('desk').classList.remove('docked','floatMode');$('cinema').hidden=true;
 $('watch').setAttribute('aria-expanded','false');
}
function movieTalk(){pick('quick');showTalk('movies')}
function dock(floating){
 $('watchMenu').close();$('cinema').hidden=false;
 $('desk').classList.add('docked');$('desk').classList.toggle('floatMode',floating);
 $('floating').hidden=!floating;player.hidden=floating;$('actions').hidden=floating;
 $('removeMovie').lastChild.textContent=floating?'Close space':'Close video';
 $('watch').setAttribute('aria-expanded','true');
}
$('theater').onclick=()=>{$('watchMenu').close();closeFilm();movieTalk()};
$('pip').onclick=()=>{
 closeFilm();dock(true);movieTalk();
 $('videoName').textContent='Picture in Picture';
 $('watchHint').textContent='Start the show in its own app. If a floating player is available, drag it here. Movie words speak requests. Use the video player to control playback.';
};
$('removeMovie').onclick=closeFilm;
function playFilm(){
 silence();
 player.play().catch(e=>{
  if(e.name!=='AbortError'&&player.getAttribute('src'))$('watchHint').textContent='Press Play in the video. If it will not open, try an MP4 file with H.264 video.';
 });
}
function syncVideoCase(){
 if(!videoWord)return;
 const t=player.currentTime,playing=!player.paused,clip=videoWord+(prefs.lower?'':'-upper');
 player.poster='./lessons/'+clip+'.png';player.src='./lessons/'+clip+'.mp4';
 if(t>0&&t<12.9)player.currentTime=t;
 if(playing)playFilm();
}
function startFilm(word,file,part=null){
 closeFilm();dock(false);videoWord=word;beginMedia(word,file);
 $('tryIt').hidden=!word;
 if(word){
  const clip=word+(prefs.lower?'':'-upper');player.poster='./lessons/'+clip+'.png';player.src='./lessons/'+clip+'.mp4';player.controls=false;
  $('videoName').textContent='Watch and spell · '+word;
  $('watchHint').textContent='Watch as often as you like. Tap Listen to hear the word again.';
  pick('practice');showLearn('write',standard.findIndex(x=>x[0]===word));
 }else{
  player.controls=true;filmUrl=URL.createObjectURL(file);player.src=filmUrl;
  $('videoName').textContent=file.name;movieTalk();
  $('watchHint').textContent='Choose any board while the video stays open. Save a part and choose Keep video to use it after reopening.';
 }
 if(part)applyPart(part);
 playFilm();
}
$('pickVideo').onclick=()=>$('videoFile').click();
$('videoFile').onchange=()=>{
 const f=$('videoFile').files[0];if(f)startFilm(null,f);
 $('videoFile').value='';
};
for(const word of ['mat','cat','sun']){
 const tile=button('', 'lessonChoice',()=>startFilm(word));
 tile.innerHTML=picture(word);tile.append(item('b','',word));tile.setAttribute('aria-label','Watch '+word);
 $('shorts').append(tile);
}
player.onplay=()=>$('toggleMovie').textContent='Pause';
player.onpause=player.onended=()=>$('toggleMovie').textContent='Play';
player.onerror=()=>{if(player.getAttribute('src'))$('watchHint').textContent='This video could not play. Try another MP4 file with H.264 video.'};
$('toggleMovie').onclick=()=>{if(player.paused)playFilm();else player.pause()};
$('replay').onclick=()=>{player.currentTime=partStart();playFilm()};
$('tryIt').onclick=()=>{
 player.pause();pick('practice');showLearn('write',standard.findIndex(x=>x[0]===videoWord));
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!document.pictureInPictureElement)player.pause()});
resetGroup(group);recordLabel();setupPhotos();
if(['favorites','movies','daily','photos'].includes(prefs.start)){pick('quick');showTalk(prefs.start)}
else if(['find','write'].includes(prefs.start)){pick('practice');showLearn(prefs.start)}
else displayBoard();
