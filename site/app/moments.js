'use strict';
// Bookmark only the user's labels, references and times. File objects live in memory.
const mediaFiles=new Map(),partsKey='ww-moments-1';
let parts=[],mediaKey='',startAt=0,stopAt=null,looping=false,waitingPart=null,editing=null;
try{const rows=JSON.parse(localStorage.getItem(partsKey)||'[]');if(Array.isArray(rows))parts=rows.filter(p=>p&&typeof p.name==='string'&&typeof p.title==='string'&&Number.isFinite(p.start)&&p.start>=0)}catch{}
function clock(t){
 const n=Math.floor(t),pad=v=>String(v).padStart(2,'0');
 return (n>=3600?Math.floor(n/3600)+':'+pad(Math.floor(n/60)%60):Math.floor(n/60))+':'+pad(n%60);
}
function seconds(str){
 const a=str.trim().split(':');
 if(!/^\d{1,4}(:[0-5]?\d){0,2}$/.test(str.trim()))return NaN;
 return a.reduce((t,v)=>60*t+Number(v),0);
}
function safeStream(service,link,start){
 if(!link)return '';
 let url;
 try{url=new URL(link)}catch{return null}
 if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
 const host=url.hostname.replace(/^www\./,''),path=url.pathname;
 const domains={'Netflix':['netflix.com'],'Disney+':['disneyplus.com'],'YouTube Kids':['youtubekids.com'],'Prime Video':['primevideo.com','amazon.com'],'YouTube':['youtu.be','youtube.com','m.youtube.com']};
 if(!Object.hasOwn(domains,service)||!domains[service].includes(host))return null;
 if(host==='amazon.com'&&!/^\/(gp\/video\/|dp\/|[^/]+\/dp\/)/.test(path))return null;
 if(service==='YouTube Kids'&&path!=='/watch')return null;
 if(service==='YouTube'){
  const id=host==='youtu.be'?path.slice(1):path==='/watch'?url.searchParams.get('v'):path.startsWith('/shorts/')?path.slice(8):'';
  if(!/^[a-zA-Z0-9_-]{11}$/.test(id||''))return null;
  return 'https://www.youtube.com/watch?v='+id+'&t='+Math.floor(start)+'s';
 }
 return url.href;
}
function partStart(){return startAt}
function fileKey(file){return 'file:'+file.name+'|'+file.size+'|'+file.lastModified}
function resetMarks(){
 mediaKey='';startAt=0;stopAt=null;looping=false;player.onloadedmetadata=null;
 $('markBar').hidden=true;$('markNote').hidden=true;$('partStrip').replaceChildren();
}
function marks(){
 $('markNote').textContent=clock(startAt)+' – '+(stopAt===null?'End':clock(stopAt));
 $('loopPart').textContent=looping?'Loop on':'Loop off';
 $('loopPart').setAttribute('aria-pressed',String(looping));
}
function beginMedia(word,file){
 mediaKey=word?'lesson:'+word:fileKey(file);
 if(file)mediaFiles.set(mediaKey,file);
 $('markBar').hidden=false;$('markNote').hidden=false;
 $('videoName').textContent=word?'Watch and spell · '+word:file.name;
 marks();drawShelf();
}
function seek(t){if(Number.isFinite(player.duration))player.currentTime=Math.max(0,Math.min(t,player.duration))}
function applyPart(p){
 startAt=p.start;stopAt=p.end;looping=true;marks();
 const ready=()=>{
  if(startAt>=player.duration){startAt=0;stopAt=null;looping=false;marks();notice('This moment starts beyond the video. Check its time.');return}
  seek(startAt);
 };
 if(player.readyState>=1)ready();else player.onloadedmetadata=ready;
 $('videoName').textContent=p.name;
}
$('backFive').onclick=()=>{if(player.currentTime-5<startAt){looping=false;marks()}seek(player.currentTime-5)};
$('setIn').onclick=()=>{startAt=Math.floor(player.currentTime||0);if(stopAt!==null&&stopAt<=startAt)stopAt=null;looping=false;marks()};
$('setOut').onclick=()=>{
 const end=Math.ceil(player.currentTime||0);
 if(end<=startAt){notice('Move ahead of the start first.');return}
 stopAt=end;looping=true;marks();seek(startAt);playFilm();
};
$('loopPart').onclick=()=>{looping=!looping;marks();if(looping){seek(startAt);playFilm()}};
player.addEventListener('timeupdate',()=>{
 if(looping&&!player.paused&&stopAt!==null&&player.currentTime>=stopAt)seek(startAt);
});
player.addEventListener('ended',()=>{if(looping&&mediaKey){seek(startAt);player.play().catch(()=>notice('Tap Play to continue.'))}});
async function playPart(p){
 if(!p.media)return;
 let local=mediaFiles.get(p.media);
 if(!local&&p.kept){try{local=await storeMovie(p.media);if(local)mediaFiles.set(p.media,local)}catch{}if(!$('shelf').open)return}
 if(p.media.startsWith('file:')&&!local){
  waitingPart=p;
  $('partStatus').textContent='Select the original video for '+p.title+'.';
  $('reconnect').click();return;
 }
 $('shelf').close();
 if(p.media===mediaKey){applyPart(p);playFilm()}
 else startFilm(local?null:p.media.slice(7),local,p);
}
$('reconnect').onchange=()=>{
 const f=$('reconnect').files[0],p=waitingPart;$('reconnect').value='';
 if(!p||!f)return;
 if(fileKey(f)!==p.media){$('partStatus').textContent='Different file. Choose the same original video.';return}
 mediaFiles.set(p.media,f);playPart(p);
};
function askFor(p){
 const phrase='I want to watch '+p.name+' again';
 $('shelf').close();movieTalk();states.quick.text=phrase;render();say(phrase);
}
function drawShelf(){
 const list=$('parts'),strip=$('partStrip');list.replaceChildren();strip.replaceChildren();
 if(!parts.length)list.append(item('p','caption','Save a song or scene here. To try it, open a short lesson and tap ★ Save part.'));
 for(const p of parts){
  const row=item('article','moment'),url=p.media?'':safeStream(p.service,p.link,p.start);
  const tile=url?item('a','momentTile'):button('','momentTile',()=>p.media?playPart(p):askFor(p));
  if(url){tile.href=url;tile.target='_blank';tile.rel='noopener noreferrer';tile.onclick=()=>{player.pause();silence()} }
  const description=item('span','');
  description.append(item('b','',p.name),item('small','',p.title+' · '+clock(p.start)+(p.end!==null?' – '+clock(p.end):'')),item('small','',p.media?'▶ Play & loop':url?'Open '+p.service+' ↗':p.service+' · Say request'));
  const photo=cards.find(c=>String(c.id)===p.photo);
  tile.append(photo?imageOf(photo):item('span','badge',p.icon.split(' ')[0]),description);
  row.append(tile,button('Say','subtle',()=>askFor(p)),button('Edit','subtle',()=>editPart(p)));
  list.append(row);
  if(mediaKey&&p.media&&(p.media.startsWith('lesson:')||mediaFiles.has(p.media))){
   strip.append(button(p.icon+' '+p.name,'subtle',()=>playPart(p)));
  }
 }
}
function showShelf(){
 silence();player.pause();$('watchMenu').close();drawShelf();$('partStatus').textContent='';$('shelf').showModal();
}
$('openShelf').onclick=showShelf;
$('shelfClose').onclick=()=>$('shelf').close();
$('addLocal').onclick=()=>{$('shelf').close();$('videoFile').click()};
function editPart(p){
 $('partWords').value=p.words||'';$('cueText').value=p.cues||'';
 $('cueFields').hidden=!p.media;$('keepFields').hidden=!p.media.startsWith('file:');
 $('keepVideo').checked=parts.some(x=>x.media===p.media&&x.kept);
 editing=p;player.pause();silence();
 $('linkFields').hidden=!!p.media;
 $('filmTitle').value=p.title;$('partName').value=p.name;$('partIcon').value=p.icon;
 $('partPhoto').replaceChildren(new Option('Use the symbol',''));
 for(const card of cards)$('partPhoto').add(new Option(card.title,String(card.id)));
 $('partPhoto').value=p.photo||'';
 $('movieLink').value=p.link||'';$('service').value=p.service||'Netflix';
 $('fromTime').value=clock(p.start);$('toTime').value=p.end===null?'':clock(p.end);
 $('deletePart').hidden=!p.id;$('partError').textContent='';
 $('partEditor').showModal();
}
$('keepPart').onclick=()=>editPart({media:mediaKey,title:videoWord||mediaFiles.get(mediaKey)?.name||'My video',name:'',start:startAt,end:stopAt,icon:'🎵 Song'});
$('addStream').onclick=()=>editPart({media:'',title:'',name:'',start:0,end:null,icon:'🎵 Song'});
$('editClose').onclick=()=>$('partEditor').close();
function writeParts(next){
 const previous=parts;
 try{localStorage.setItem(partsKey,JSON.stringify(next))}catch{$('partError').textContent='Could not save. Check browser storage.';return false}
 for(const x of previous)if(x.kept&&!next.some(y=>y.media===x.media&&y.kept))storeMovie(x.media,null).catch(()=>notice('Could not remove local copy.'));
 parts=next;drawShelf();$('partEditor').close();return true;
}
$('deletePart').onclick=()=>confirmRemove('Remove this saved moment?',()=>writeParts(parts.filter(p=>p.id!==editing.id)));
$('partForm').onsubmit=async e=>{
 e.preventDefault();
 const p={...editing,photo:$('partPhoto').value,id:editing.id||crypto.randomUUID(),name:$('partName').value.trim(),title:$('filmTitle').value.trim(),icon:$('partIcon').value,
 start:seconds($('fromTime').value),end:$('toTime').value.trim()?seconds($('toTime').value):null,
 service:editing.media?'':$('service').value,link:editing.media?'':$('movieLink').value.trim()};
 const error=s=>$('partError').textContent=s;
 if(!p.name||!p.title)return error('Enter both a title and a favorite part.');
 if(!Number.isFinite(p.start)||p.end!==null&&(!Number.isFinite(p.end)||p.end<=p.start))return error('Check the times. End must be later than start.');
 if(p.media&&p.media===mediaKey&&Number.isFinite(player.duration)&&(p.start>=player.duration||p.end>Math.ceil(player.duration)))return error('Choose a time inside this video.');
 if(safeStream(p.service,p.link,p.start)===null)return error('Use an official HTTPS link for this service or leave the link blank. YouTube Kids needs a youtubekids.com/watch link.');
 p.words=$('partWords').value.trim();p.cues=p.media?$('cueText').value.trim():'';
 if(p.cues&&!readCues(p))return error('Use a time inside the part and a word on each line, in order. Example 0:05 bear');
 p.kept=p.media.startsWith('file:')&&$('keepVideo').checked;
 const fresh=p.kept&&!parts.some(x=>x.media===p.media&&x.kept);
 if(fresh){
  const file=mediaFiles.get(p.media);
  if(!file)return error('First open the original video under Favorite moments, then save again.');
  const saveButton=$('partForm').querySelector('[type=submit]');saveButton.disabled=true;
  try{await storeMovie(p.media,file)}catch{return error('Unable to keep a copy. Check storage or uncheck Keep video.')}
  finally{saveButton.disabled=false}
  if(editing.media!==p.media||!$('partEditor').open){storeMovie(p.media,null).catch(()=>{});return}
 }
 const next=parts.map(x=>x.id===p.id?p:x.media===p.media?{...x,kept:p.kept}:x);
 if(!p.id||!next.includes(p))next.push(p);
 if(writeParts(next)){
  if(p.media===mediaKey&&mediaKey&&!$('shelf').open){applyPart(p);playFilm()}
  else $('partStatus').textContent='Saved on this device.';
 }else if(fresh)storeMovie(p.media,null).catch(()=>{});
};

$('myClips').onclick=()=>{$('voiceBox').close();showShelf()};
