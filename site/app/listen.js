'use strict';
(()=>{
 const box=$('voiceBox'),hint=$('talkHint'),listen=$('listenNow'),manual=$('manualWord'),allow=$('remoteOkay');
 const engine=window.SpeechRecognition||window.webkitSpeechRecognition;
 let active=null,timer,local=false,chosen='',seq=0;
 const rate=()=>Number(prefs.rate);
 const plain=s=>s.replace(/’/g,"'").trim().replace(/\s+/g,' ').slice(0,90).replace(/[.!?,]+$/,'');
 const find=s=>favorites.find(([,name,phrase])=>[name,phrase].some(x=>requestKey(x)===requestKey(s)));
 function explain(){
  $('remoteRow').hidden=!engine||local;
  listen.hidden=!engine;
  listen.disabled=!local&&!allow.checked;
  if(listen.disabled&&!active)listen.textContent='Listening is off';
  else if(!active)listen.textContent='Listen';
  $('micInfo').textContent=!engine?'This browser has no Talk microphone. Use keyboard dictation or pictures.':
   local?'Listening uses on-device English recognition. Wordwing saves no audio or transcript.':
   'For adults: the browser may send speech to its provider. Wordwing does not save audio or transcripts. Enable only if you agree, or use pictures.';
 }
 allow.onchange=()=>{cancel();explain()};
 function idle(){
  clearTimeout(timer);active=null;listen.classList.remove('busy');listen.textContent=listen.disabled?'Listening is off':'Listen';
 }
 function cancel(){
  stopSample();$('suggestions').replaceChildren();
  const old=active;idle();if(old)try{old.abort()}catch{}
  ++seq;silence();$('spellWord').textContent='Spell it';
  for(const e of $('lettersOut').children)e.classList.remove('lit');
 }
 function reset(){
  cancel();chosen='';manual.value='';$('heard').replaceChildren();$('wordPic').replaceChildren();
  $('lettersOut').replaceChildren();$('repeatView').hidden=true;
 }
 function wordAudio(word,done){
  const k=requestKey(word),single=word.toLowerCase();
  const clip=Object.hasOwn(CLIPS,k)?k:Object.hasOwn(CLIPS,single)?single:null;
  if(clip)speech.playClip(clip,rate(),done);
  else speech.send({text:word,voice:prefs.voice,rate:rate(),end:done,note:t=>hint.textContent=t});
 }
 function replay(){
  cancel();const ticket=seq;
  wordAudio(chosen,err=>{if(seq===ticket&&err)hint.textContent=err});
 }
 function select(word,play=true){
  cancel();chosen=word;$('heard').replaceChildren();
  $('repeatView').hidden=false;
  hint.textContent='Your words';
  const card=find(word);
  paint($('wordPic'),entryFor(word));
  $('lettersOut').replaceChildren(...Array.from(small(word),ch=>item('span','',ch===' '?'\u00a0':ch)));
  $('spellWord').disabled=!/[a-z]/i.test(word);
  if(play)replay();
 }
 $('hearWord').onclick=replay;
 $('spellWord').onclick=()=>{
  if($('spellWord').textContent==='Stop'){cancel();return}
  cancel();const ticket=seq;
  const letters=Array.from($('lettersOut').children).filter(el=>/^[a-z0-9]$/i.test(el.textContent));
  let i=0;
  $('spellWord').textContent='Stop';
  function next(err){
   if(ticket!==seq)return;
   if(i)letters[i-1].classList.remove('lit');
   if(err){hint.textContent=err;cancel();return}
   if(i===letters.length){$('spellWord').textContent='Spell it';wordAudio(chosen,e=>{if(ticket===seq&&e)hint.textContent=e});return}
   const el=letters[i++];el.classList.add('lit');
   speech.playClip(el.textContent.toUpperCase(),Math.min(.95,rate()),next);
  }
  next();
 };
 function options(phrases){
  offerPictures(textChoices(phrases),select);
  const values=new Map();
  const add=s=>{const word=plain(s);if(word&&/[a-z]/i.test(word))values.set(word.toLowerCase(),word)};
  for(const s of phrases)add(s);
  for(const word of (phrases[0]||'').match(/[a-z]+(?:['’][a-z]+)*/gi)||[])add(word);
  hint.textContent=values.size?'Tap what you meant to hear it.':'Try again or choose a picture.';
  for(const word of [...values.values()].slice(0,14)){
   const card=find(word),btn=button(word,'',()=>select(word));
   if(card){paint(btn,entryFor(word));btn.append(word)}
   $('heard').append(btn);
  }
 }
 $('typeWord').onsubmit=e=>{
  e.preventDefault();const word=plain(manual.value);manual.blur();reset();
  if(word)select(word);else hint.textContent='Type a word or choose a picture.';
 };
 function fail(code){
  if(local&&['language-not-supported','service-not-allowed'].includes(code)){local=false;explain()}
  hint.textContent=code==='not-allowed'||code==='service-not-allowed'?'Microphone access is off. Try dictation or a picture.':
   code==='network'?'Speech service unavailable. Try typing or a picture.':
   'I didn’t catch that. Try again or choose a picture.';
 }
 listen.onclick=()=>{
  if(active){cancel();hint.textContent='Listening stopped.';return}
  if(!engine||(!local&&!allow.checked))return;
  reset();player.pause();
  try{
   const rec=new engine();active=rec;rec.lang='en-US';rec.continuous=false;rec.interimResults=false;rec.maxAlternatives=3;
   if(local){rec.processLocally=true;if(!rec.processLocally)throw Error('Local recognition unavailable')}
   rec.onresult=e=>{
    if(active!==rec)return;
    const result=e.results[e.resultIndex||0];if(!result||result.isFinal===false)return;
    const phrases=Array.from(result).slice(0,3).map(a=>a.transcript);
    idle();try{rec.abort()}catch{}options(phrases);
   };
   rec.onerror=e=>{if(active===rec){idle();fail(e.error)}};
   rec.onend=()=>{if(active===rec){idle();fail('no-speech')}};
   rec.onstart=()=>{if(active===rec)hint.textContent='Listening…'};
   listen.textContent='Stop listening';listen.classList.add('busy');hint.textContent='Starting microphone…';
   timer=setTimeout(()=>{if(active===rec){cancel();fail('timeout')}},15000);
   rec.start();
  }catch{cancel();fail('service-not-allowed')}
 };
 $('mic').onclick=async()=>{
  reset();player.pause();$('myClips').hidden=!parts.length;box.showModal();hint.textContent='Say a word or choose a picture.';
  const last=board==='quick'&&entryFor(states.quick.text);
  if(last){select(last.title,false);hint.textContent='Practice this word or try another.'}
  local=false;explain();
  if(engine?.available && 'processLocally' in engine.prototype){
   const ticket=seq;
   try{
    const state=await engine.available({langs:['en-US'],processLocally:true});
    if(ticket===seq&&box.open&&!active&&state==='available'){local=true;explain()}
   }catch{}
  }
 };
 $('localMatch').onclick=()=>{
  if(capture){stopSample();return}
  reset();recordExample(null,pattern=>{
   const picks=closest(pattern);
   hint.textContent=picks.length?'Which one? Tap a picture or try again.':'Try again or choose a picture.';
   offerPictures(picks,select);
  });
 };
 $('talkClose').onclick=()=>box.close();
 box.addEventListener('close',reset);
 box.addEventListener('cancel',reset);
 $('goPictures').onclick=()=>{box.close();pick('quick');showTalk('favorites')};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&box.open){reset();box.close()}});
})();
