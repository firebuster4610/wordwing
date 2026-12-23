'use strict';
// The local matcher compares time series of normalized frequency-band energies.
// It offers choices only. No identity check, transcript or cloud speech service.
const patternKey='ww-local-sounds-1';
let samples={},capture=null;
try{const saved=JSON.parse(localStorage.getItem(patternKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))samples=saved}catch{}
function vocabulary(){
 return favorites.map(([id,title,phrase])=>({id,title,phrase,photo:cards.find(c=>c.slot===id)}))
 .concat(cards.filter(c=>!c.slot).map(c=>({id:'photo-'+c.id,title:c.title,phrase:c.phrase,photo:c})));
}
function paint(el,word){
 el.replaceChildren();
 if(!word)return;
 if(word.photo)el.append(imageOf(word.photo));else el.innerHTML=picture(word.id);
}
function entryFor(text){
 return vocabulary().find(v=>[v.title,v.phrase].some(s=>s&&requestKey(s)===requestKey(text)));
}
function offerPictures(words,select){
 const area=$('suggestions');area.replaceChildren();
 for(const w of words.slice(0,3)){
  const b=button('','key',()=>select(w.title));
  paint(b,w);b.append(item('span','',w.title));area.append(b);
 }
}
function textChoices(phrases){
 const names=new Map(),items=vocabulary(),norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9 ]/g,'').trim();
 for(const [i,phrase] of phrases.entries()){
  const s=' '+norm(phrase)+' ';
  for(const w of items){
   for(const candidate of [w.title,w.phrase,w.photo?.title]){
    const t=norm(candidate);if(!t)continue;
    if(s.includes(' '+t+' '))names.set(w,Math.max(names.get(w)||0,100-i*5+t.length));
    else if(t.length>3&&s.split(' ').some(token=>token.length>=3&&token.slice(0,3)===t.slice(0,3)))names.set(w,Math.max(names.get(w)||0,10-i));
   }
  }
 }
 return [...names].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,3);
}
function showCount(){
 const w=vocabulary().find(x=>x.id===$('soundTarget').value);
 paint($('sampleCard'),w);
 const count=samples[w?.id]?.length||0;
 $('sampleStatus').textContent=count+' of 3 examples for '+(w?.title||'this picture')+'.';
 $('captureSound').disabled=!w||count>=3;
 $('forgetOne').disabled=!count;$('forgetAll').disabled=!Object.keys(samples).length;
 $('localMatch').hidden=!vocabulary().some(w=>samples[w.id]?.length);
}
function refreshTargets(){
 const target=$('soundTarget'),prior=target.value;
 target.replaceChildren();
 for(const w of vocabulary())target.add(new Option(w.title,w.id));
 target.value=vocabulary().some(w=>w.id===prior)?prior:'juice';
 showCount();
}
for(const [id,title] of favorites)$('favoriteSlot').add(new Option(title,id));
refreshTargets();
$('soundTarget').onchange=()=>{stopSample();showCount()};
function saveSamples(next){
 try{localStorage.setItem(patternKey,JSON.stringify(next));samples=next;showCount();return true}
 catch{$('sampleStatus').textContent='Could not save on this device. Check browser storage.';return false}
}
$('forgetOne').onclick=()=>{stopSample();const k=$('soundTarget').value;confirmRemove('Clear the examples for this picture?',()=>{const next={...samples};delete next[k];saveSamples(next)})};
$('forgetAll').onclick=()=>{stopSample();confirmRemove('Clear all sound examples from this browser?',()=>saveSamples({}))};
function frequencyFrame(data,hz){
 const edges=[100,220,330,460,620,810,1040,1330,1700,2200,2850,3650,4700,6200];
 const bands=[];
 for(let j=1;j<edges.length;j++){
  let peak=-100;
  for(let i=Math.ceil(edges[j-1]/hz);i<edges[j]/hz&&i<data.length;i++)peak=Math.max(peak,data[i]);
  bands.push(peak);
 }
 const top=Math.max(...bands);
 return {top,f:bands.map(v=>Math.round(Math.max(-42,v-top)))};
}
function trimSample(rows){
 const max=Math.max(...rows.map(r=>r.top));
 const level=Math.max(-65,max-26);
 const voiced=rows.map((r,i)=>r.top>=level?i:-1).filter(i=>i>=0);
 if(voiced.length<5||max<-62)return null;
 return rows.slice(Math.max(0,voiced[0]-1),voiced[voiced.length-1]+2).map(r=>r.f);
}
function distance(a,b){
 let prev=Array(b.length+1).fill(Infinity);prev[0]=0;
 for(const frame of a){
  const next=[Infinity];
  for(let j=1;j<=b.length;j++){
   let cost=0;
   for(let k=0;k<frame.length;k++)cost+=Math.abs(frame[k]-b[j-1][k]);
   next[j]=cost/frame.length+Math.min(prev[j-1],prev[j]+1,next[j-1]+1);
  }
  prev=next;
 }
 return prev[b.length]/Math.max(a.length,b.length);
}
function closest(pattern){
 return vocabulary().filter(w=>samples[w.id]?.length).map(w=>({w,d:Math.min(...samples[w.id].map(s=>distance(pattern,s)))}))
 .filter(r=>r.d<15).sort((a,b)=>a.d-b.d).slice(0,3).map(r=>r.w);
}
function stopSample(){
 const c=capture;if(!c)return;
 capture=null;clearTimeout(c.limit);clearInterval(c.interval);
 c.stream?.getTracks().forEach(t=>t.stop());c.ctx?.close().catch(()=>{});
 c.btn.textContent=c.id?'Capture example':'Match my sounds';
 c.out.textContent='Stopped.';
}
async function recordExample(id,callback){
 if(capture){stopSample();return}
 const btn=$(id?'captureSound':'localMatch'),out=$(id?'sampleStatus':'talkHint');
 const c={btn,out,id};capture=c;silence();player.pause();btn.textContent='Cancel';out.textContent='Starting microphone…';
 c.limit=setTimeout(()=>{if(capture===c)stopSample()},15000);
 try{
  c.ctx=new (window.AudioContext||window.webkitAudioContext)();
  await c.ctx.resume();
  if(capture!==c)return;
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(capture!==c){stream.getTracks().forEach(t=>t.stop());return}
  c.stream=stream;
  const analyser=c.ctx.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=0;
  c.ctx.createMediaStreamSource(stream).connect(analyser);
  const data=new Float32Array(analyser.frequencyBinCount),rows=[];
  out.textContent='Listening for one sound…';
  const done=()=>{
   if(capture!==c)return;
   stopSample();const pattern=trimSample(rows);
   if(!pattern){out.textContent='No clear sound. Try again or choose a picture.';return}
   callback(pattern);
  };
  clearTimeout(c.limit);c.limit=setTimeout(done,3200);
  let last=-1;
  c.interval=setInterval(()=>{
   analyser.getFloatFrequencyData(data);
   const row=frequencyFrame(data,c.ctx.sampleRate/analyser.fftSize);rows.push(row);
   if(row.top>-55)last=rows.length;
   if(last>4&&rows.length-last>=18)done();
  },30);
 }catch{
  if(capture!==c)return;
  stopSample();out.textContent='Microphone unavailable. Check access or choose a picture.';
 }
}
$('captureSound').onclick=()=>{
 const id=$('soundTarget').value;
 if(id&&(samples[id]?.length||0)<3)recordExample(id,pattern=>saveSamples({...samples,[id]:[...(samples[id]||[]),pattern]}));
};
$('options').addEventListener('close',stopSample);
$('teachPanel').addEventListener('toggle',()=>{if(!$('teachPanel').open)stopSample()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSample()});
window.addEventListener?.('pagehide',stopSample);
