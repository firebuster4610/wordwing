'use strict';
// All speech is generated with embedded recordings or a local device voice.
// A new message takes priority over queued key sounds.
const speech = (() => {
  const engine = window.speechSynthesis;
  let ctx, live, generation = 0, queue = [], player = null, running = false;
  let media, cancelPractice;
  const cache = new Map();
  function voices() {
    try {
      return (engine?.getVoices() || []).filter(v => v.localService && /^en([-_]|$)/i.test(v.lang))
        .sort((a,b) => Number(b.lang==='en-US')-Number(a.lang==='en-US') || Number(b.default)-Number(a.default));
    } catch {return []}
  }
  function stop() {
    generation++;
    cancelPractice?.();
    queue = [];
    if (player) {player.onended = null;try {player.stop()} catch {} player=null}
    if (live) {live.onend = live.onerror = null;live=null;engine?.cancel()}
    running=false;
  }
  function context() {
    if(!ctx || ctx.state==='closed') ctx=new (window.AudioContext||window.webkitAudioContext)();
    if(ctx.state!=='running') ctx.resume().catch(()=>{});
    return ctx;
  }
  function buffered(key) {
    if (!cache.has(key)) {
      const bytes=Uint8Array.from(atob(CLIPS[key]),c=>c.charCodeAt(0));
      cache.set(key,ctx.decodeAudioData(bytes.buffer));
    }
    return cache.get(key);
  }
  function fallback(text) {
    const clean=text.toLowerCase().trim().replace(/[.?!]+$/,'');
    if(Object.hasOwn(CLIPS,clean))return {tokens:[clean],spelled:false};
    let tokens=[],spelled=false;
    for(const word of clean.match(/[a-z]+(?:['’][a-z]+)*|[0-9]|[^\sa-z0-9]/g)||[]){
      if(Object.hasOwn(CLIPS,word)){tokens.push(word)}
      else {
        spelled=true;
        tokens.push(...Array.from(word.toUpperCase()).filter(x=>Object.hasOwn(CLIPS,x)));
      }
    }
    if(!tokens.length)tokens=[...text].filter(k=>Object.hasOwn(CLIPS,k));
    return {tokens,spelled};
  }
  function run() {
    if(running || !queue.length) return;
    const ticket = generation;
    const job = queue.shift();
    running = true;
    const finish=err=>{
      if(ticket!==generation)return;
      running=false;player=null;live=null;
      job.end?.(err);run();
    };
    function playClips(keys) {
      if(ticket!==generation)return;
      if(!keys.length || !ctx){finish('Audio is unavailable. Try the voice test in Settings.');return}
      let i=0;
      function playNext(){
        if(ticket!==generation)return;
        if(i>=keys.length){finish();return}
        buffered(keys[i++]).then(buffer=>{
          if(ticket!==generation)return;
          player=ctx.createBufferSource();
          player.buffer=buffer;
          player.playbackRate.value=job.rate;
          player.connect(ctx.destination);
          player.onended=playNext;
          player.start();
        }).catch(()=>finish('Could not play this sound. Try reloading in Safari.'));
      }
      playNext();
    }
    const clips = () => {
      if(ticket!==generation)return;
      if(job.key) {playClips([job.key]);return}
      const {tokens,spelled}=fallback(job.text);
      if(spelled)job.note?.('Using built-in audio. Some words are spelled out.');
      playClips(tokens);
    };
    // Letter names use short clips to avoid the different readings of A and I.
    if(job.key && ctx && Object.hasOwn(CLIPS,job.key)){clips();return}
    const list=voices(), voice=list.find(v=>v.voiceURI===job.voice) || list[0];
    if(!voice || job.voice==='built-in'){clips();return}
    try {
      const parts=job.text.match(/.{1,145}(?:\s+|$)|\S{1,145}/g) || [job.text];
      const next=()=>{
        if(ticket!==generation)return;
        if(!parts.length){finish();return}
        const phrase=parts.shift();
        live=new SpeechSynthesisUtterance(phrase);
        live.lang=voice.lang; live.voice=voice; live.rate=job.rate;
        live.onend=next;
        live.onerror=()=>{if(ticket===generation) {job.text=[phrase,...parts].join(' ');clips()}};
        engine.speak(live);
      };
      next();
    } catch {clips()}
  }
  function send(job) {
    if(!job.key)stop();
    try {context()} catch {ctx=null}
    queue.push(job);run();
  }
  // Start media in the original tap. A suspended Web Audio context
  // must never leave practice waiting on resume() indefinitely.
  function practiceSound(letter,rate,report) {
    playClip('sound-'+letter,rate,err=>{if(err)report(err)});
  }
  function playClip(key,rate,done) {
    stop();
    const ticket=generation;
    let timer, backup=false;
    const message='Audio didn’t start. Try Hear sound again or open Wordwing in Safari.';
    const current=()=>ticket===generation;
    function release(){
      clearTimeout(timer);
      if(media){
        media.onerror=media.onended=null;
        media.pause();
      }
      cancelPractice=null;
    }
    function retry(){
      if(!current() || backup || !cancelPractice)return;
      backup=true;
      release();
      // Keep the same phoneme + word even if the media player failed.
      try {context()} catch {stop();done(message);return}
      timer=setTimeout(()=>{
        if(current()){stop();done(message)}
      },6500);
      cancelPractice=()=>{clearTimeout(timer);cancelPractice=null};
      send({key,text:'',rate,voice:'built-in',end:err=>{
        if(!current())return;
        cancelPractice?.();
        done(err?message:undefined);
      }});
    }
    cancelPractice=release;
    try {
      if(navigator.audioSession)navigator.audioSession.type='playback';
    }catch{}
    try {
      media ||= new Audio();
      media.setAttribute('playsinline','');
      media.src='data:audio/mpeg;base64,'+CLIPS[key];
      media.muted=false;
      media.playbackRate=rate;
      media.onerror=retry;
      media.onended=()=>{if(current() && !backup){release();done()}};
      timer=setTimeout(()=>{
        if(current() && !backup && media.currentTime<0.02)retry();
      },1100);
      media.play()?.catch(retry);
    }catch{retry()}
  }
  return {stop,send,voices,fallback,practiceSound,playClip};
})();
