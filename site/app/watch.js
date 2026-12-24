'use strict';
function readCues(p){
 const rows=[];
 for(const line of (p.cues||'').trim().split(/\n/)){
  if(!line.trim())continue;
  const m=line.trim().match(/^(\S+)\s+(.{1,36})$/),at=m?seconds(m[1]):NaN;
  if(!Number.isFinite(at)||at<p.start||(p.end!=null&&at>=p.end)||(rows.length&&rows.at(-1).at>=at))return null;
  rows.push({at,word:m[2]});
 }
 return rows;
}
function storeMovie(key,file){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('wordwing-video-copies',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('files');
  req.onerror=req.onblocked=()=>reject();
  req.onsuccess=()=>{
   const db=req.result;
   try{
    const tx=db.transaction('files',file===undefined?'readonly':'readwrite'),s=tx.objectStore('files');
    const op=file===undefined?s.get(key):file===null?s.delete(key):s.put(file,key);
    tx.oncomplete=()=>resolve(op.result);tx.onabort=tx.onerror=()=>reject();
   }catch(e){reject(e)}finally{db.close()}
  };
 });
}
function partAt(selected,time,repeat,items){
 if(repeat||selected.lesson)return selected;
 return items.filter(x=>x.media===selected.media&&x.start<=time&&(x.end==null||time<x.end)).sort((a,b)=>b.start-a.start)[0]||
 {media:selected.media,title:selected.title,name:selected.title,icon:'🎬 Scene',start:0,end:null};
}
(()=>{
 const home=$('watchHome'),v=$('myPlayer'),note=$('libraryNote'),rail=$('readAlong');
 let selected,active,repeat,objectUrl,cues=[],last=-1,run=0;
 const lessons=['cat','sun','mat'].map(w=>({name:w,title:'Watch and spell',icon:'⭐ Lesson',media:'lesson:'+w,start:0,end:null,lesson:w}));
 function stop(){
  run++;silence();selected=active=null;v.pause();v.removeAttribute('src');v.load();
  if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=null;
 }
 function speakHere(word){
  if(!v.paused)v.pause();
  say(word);
 }
 function cover(p){
  const photo=cards.find(c=>String(c.id)===p.photo);
  if(photo)return imageOf(photo);
  if(p.lesson){const art=item('span','lessonArt');art.innerHTML=picture(p.lesson);return art}
  return item('span','sceneIcon',p.icon.split(' ')[0]);
 }
 function library(){
  stop();note.textContent='';$('watchHeading').textContent='My videos';
  $('toTiles').hidden=$('viewPart').hidden=true;$('libraryView').hidden=false;
  const tiles=$('videoTiles');tiles.replaceChildren();
  for(const p of [...parts,...lessons]){
   const tile=button('','sceneTile',()=>choose(p));
   const img=item('span','cover');img.append(cover(p));
   tile.append(img,item('b','',p.name),item('small','',p.title+(p.service?' · '+p.service:'')));
   tiles.append(tile);
  }
  if(!home.open)home.showModal();home.scrollTop=0;
 }
 function context(p){
  active=p;last=-1;$('watchHeading').textContent=p.name;
  cues=readCues(p)||[];
  if(!cues.length&&p.media.startsWith('lesson:')){
   const word=p.media.slice(7);
   cues=[0,2.1,4.8,6,7.24,8.75].map((at,i)=>({at,word:[word,word[0],...word,word][i]}));
  }
  rail.replaceChildren();rail.hidden=!cues.length;
  for(const c of cues)rail.append(button(prefs.lower?c.word.toLowerCase():c.word.toUpperCase(),'cue',()=>speakHere(c.word)));
  const topic=p.icon.split(' ')[1],extra={Song:'Song',Funny:'Funny',Dance:'Dance',Animals:'Animal',Action:'Go'}[topic];
  const words=(p.words||'').split(',').map(w=>w.trim()).filter(Boolean);
  const talk=$('sceneTalk');talk.replaceChildren();
  const request=p.lesson?p.name:'I want to watch '+p.name+' again';
  talk.append(button('💬 '+p.name,'requestScene',()=>speakHere(request)));
  for(const word of (words.length?words:[extra]).filter(Boolean).slice(0,4))talk.append(button(word,'',()=>speakHere(word)));
  for(const [label,word] of [['➕ More','More'],['🔄 Different','Something different'],['✋ All done','All done']])
   talk.append(button(label,'',()=>{speakHere(word);if(word==='All done')v.pause()}));
 }
 function sync(){
  if(!selected?.media)return;
  const t=v.currentTime;
  $('scrubVideo').value=t;
  const scene=partAt(selected,t,repeat,parts);
  if(active?.id!==scene.id||active?.name!==scene.name)context(scene);
  const i=cues.reduce((n,c,j)=>c.at<=t?j:n,-1);
  if(i!==last){
   if(last>=0)rail.children[last].classList.remove('lit');
   if(i>=0){
    const el=rail.children[i];el.classList.add('lit');
    rail.scrollLeft=el.offsetLeft-(rail.clientWidth-el.offsetWidth)/2;
   }
   last=i;
  }
 }
 function play(){
  silence();note.textContent='';
  const token=run;
  v.play().catch(e=>{if(token===run&&e.name!=='AbortError')note.textContent='Tap Play. If the video cannot open, try another video.'});
 }
 function again(){v.currentTime=selected.start;sync();play()}
 function loop(on){
  repeat=on;$('easyLoop').setAttribute('aria-pressed',String(on));$('easyLoop').textContent=on?'∞ Loop on':'∞ Loop off';
 }
 async function choose(p){
  stop();player.pause();selected=p;const token=run;
  $('libraryView').hidden=true;$('toTiles').hidden=$('viewPart').hidden=false;
  $('externalPart').hidden=!!p.media;v.hidden=$('easyControls').hidden=!p.media;
  note.textContent='';home.scrollTop=0;loop(true);context(p);
  if(!p.media){
   $('sceneImage').replaceChildren(cover(p));
   $('timeCard').textContent=p.title+' · '+clock(p.start)+(p.end!=null?' – '+clock(p.end):'');
   const a=$('launchStream'),link=safeStream(p.service,p.link,p.start);
   a.hidden=!link;a.removeAttribute('href');
   if(link){a.href=link;a.textContent='▶ Open '+p.service+' ↗'}
   note.textContent='Use the streaming player for playback. Come back here for words.';
   if(!link&&!prefs.quiet)speakHere('I want to watch '+p.name+' again');
   return;
  }
  $('scrubVideo').value=0;
  if(p.media.startsWith('lesson:'))v.src='./lessons/'+p.media.slice(7)+(prefs.lower?'':'-upper')+'.mp4';
  else{
   let f=mediaFiles.get(p.media);
   if(!f&&p.kept){
    try{f=await storeMovie(p.media)}catch{}
    if(token!==run)return;
    if(f)mediaFiles.set(p.media,f);
   }
   if(!f){
    library();note.textContent='Ask for help opening '+p.title+'. Use Set up videos → Favorite moments and choose the original file.';
    return;
   }
   objectUrl=URL.createObjectURL(f);v.src=objectUrl;
  }
  play();
 }
 v.onloadedmetadata=()=>{
  if(!selected?.media)return;
  $('scrubVideo').max=v.duration;
  if(selected.start>=v.duration){v.pause();note.textContent='Check the start time in Set up videos.';return}
  v.currentTime=selected.start;sync();
 };
 v.ontimeupdate=()=>{
  if(!selected?.media)return;
  if(repeat&&!v.paused&&selected.end!=null&&v.currentTime>=selected.end)v.currentTime=selected.start;
  sync();
 };
 v.onended=()=>{if(repeat&&selected?.media)again()};
 v.onplay=()=>$('easyPlay').textContent='Ⅱ Pause';
 v.onpause=()=>$('easyPlay').textContent='▶ Play';
 v.onerror=()=>{if(selected?.media&&v.getAttribute('src'))note.textContent='This video could not play. Choose My videos.'};
 function jump(t){
  if(!selected||!Number.isFinite(v.duration))return;
  if(t<selected.start||(selected.end!=null&&t>=selected.end))loop(false);
  v.currentTime=Math.max(0,t);sync();
 }
 $('scrubVideo').oninput=e=>jump(Number(e.target.value));
 $('easyPlay').onclick=()=>v.paused?play():v.pause();
 $('easyBack').onclick=()=>jump(Math.max(0,v.currentTime-5));
 $('easyAgain').onclick=()=>{if(!repeat&&active)selected=active;again()};
 $('easyLoop').onclick=()=>{if(!repeat&&active)selected=active;loop(!repeat);if(repeat)again()};
 const setup=$('watch').onclick;
 $('watch').onclick=()=>{player.pause();library()};
 $('toTiles').onclick=library;
 $('watchDone').onclick=()=>home.close();
 home.onclose=()=>{if(!home.open)stop()};
 $('manageVideos').onclick=()=>{home.close();setup()};
 $('toTalk').onclick=()=>{home.close();movieTalk()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&selected)v.pause()});
 if(prefs.start==='videos')library();
})();
