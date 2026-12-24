const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const path=process.argv[2]||'site/app',html=fs.readFileSync(path+'/index.html','utf8');
const scripts=[...html.matchAll(/<script defer src=".\/(.*?)"/g)].filter(q=>!q[1].includes('install.js')).map(q=>fs.readFileSync(path+'/'+q[1].split('?')[0],'utf8')).join('\n');
const callbacks={},elements={},noop=()=>{},played=[],spoken=[],storage={},reference=new Map();
class Element{
 load(){}
 close(){this.open=false}
 constructor(){Object.assign(this,{style:{setProperty:noop},children:[],dataset:{},type:'',textContent:'',value:'',classList:{add:noop,remove:noop,toggle:noop}});this.parentElement=this}
 get options(){return this.children}
 pause(){}
 showModal(){this.open=true}
 blur(){}
 addEventListener(n,f){this[n]=f}
 append(...kids){this.children.push(...kids)}
 add(k){this.append(k)}
 replaceChildren(...kids){this.children=kids}
 getAttribute(k){return this[k]}
 setAttribute(k,v){this[k]=String(v)}
 removeAttribute(k){delete this[k]}
 querySelector(){return new Element()}
 click(){this.onclick()}
}
for(const m of html.matchAll(/<[^>]+ id="([^"]+)"[^>]*>/g)){
 const el=elements[m[1]]=new Element(); if(m[0].includes('type="checkbox"'))el.type='checkbox';
}
const document={getElementById:k=>{assert.ok(elements[k],k);return elements[k]},createElement:()=>new Element(),body:new Element(),addEventListener:(n,f)=>{callbacks[n]=f},querySelectorAll:()=>[],querySelector:()=>null};
class AudioContext {
 state='running';
 async decodeAudioData(buf){const key=reference.get(Buffer.from(buf).toString('base64'));assert.ok(key);return key}
 createBufferSource(){return {playbackRate:{},connect:noop,start(){played.push(this.buffer);queueMicrotask(()=>this.onended?.())},stop:noop}}
}
const engine={getVoices:()=>[{lang:'en-US',voiceURI:'local',localService:true}],speak(u){spoken.push(u.text);u.onend()},cancel:noop};
const captures=[];
class Recognition {start(){captures.push(this)} abort(){}}
const win={SpeechRecognition:Recognition,AudioContext,speechSynthesis:engine};
const load=()=>new Function('window','document','navigator','localStorage','Option','SpeechSynthesisUtterance',scripts+'\nreturn {prefs,CLIPS,$,states,showLearn,speech,say,add,distance,trimSample,closest,textChoices,saveSamples,seconds,clock,safeStream,partStart,readCues,partAt};')(win,document,{}, {getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},class {constructor(t,v){this.value=v}},class {constructor(t){this.text=t}});
const {prefs,CLIPS,$,states,showLearn,speech,say,add,distance,trimSample,closest,textChoices,saveSamples,seconds,clock,safeStream,partStart,readCues,partAt}=load();
for (let [k,v] of Object.entries(CLIPS))if(!reference.has(v))reference.set(v,k);
const wait=()=>new Promise(res=>setImmediate(res));
async function expect(job,keys=[],words=[]){
 played.length=spoken.length=0;job();await wait();
 assert.deepEqual(played,keys);assert.deepEqual(spoken,words);
}
const tap=(letter,row='keys')=>$(row).children.find(k=>k.dataset.key===letter).click();
const set=(key,val)=>{let el=$(key);el[el.type==='checkbox'?'checked':'value']=val;el.onchange()};
const keydown=key=>callbacks.keydown({key,preventDefault:noop,target:{matches:()=>false,closest:()=>false}});
(async()=>{
 for(const key of ['hard-c','soft-c','sound-C','cat','city','C']){
  const buf=cp.execFileSync('ffmpeg',['-loglevel','error','-i','-','-ar','16000','-ac','1','-f','f32le','-'],{input:Buffer.from(CLIPS[key],'base64')});
  const wave=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4);
  const active=wave.filter(x=>Math.abs(x)>.03).length/16000;
  assert.ok(active>.025 && Math.max(...wave.map(Math.abs))<1);
  console.log('decoded',key,wave.length/16000,'s, active',active,'s');
 }
 assert.equal(prefs.blend,true);set('blend',false);
 assert.equal($('keys').children[2].textContent,'C');
 assert.equal($('keys').children[2]['aria-label'],'c');
 await expect(()=>tap('C'),['hard-c']);
 await expect(()=>$('speak').click(),['hard-c']);
 await expect(()=>tap('.'),['hard-c']);
 $('clear').click();$('case').click();
 assert.equal($('keys').children[2].textContent,'c');
 await expect(()=>tap('C'),['hard-c']);assert.equal($('draft').textContent,'c');
 await expect(()=>{tap('A');tap('T')},['A','T']);assert.equal($('draft').textContent,'cat');
 await expect(()=>$('speak').click(),[],['Cat']);
 await expect(()=>tap('.'),[],['Cat.']);
 $('clear').click();
 await expect(()=>keydown('c'),['hard-c']);await expect(()=>keydown('Enter'),['hard-c']);
 set('quiet',true);$('clear').click();
 await expect(()=>tap('C'));await expect(()=>$('speak').click(),['hard-c']);
 set('quiet',false);set('echo',false);await expect(()=>tap('C'));set('echo',true);
 set('cSound','C');await expect(()=>tap('C'),['C']);
 set('cSound','soft-c');$('clear').click();
 await expect(()=>tap('C'),['soft-c']);await expect(()=>$('speak').click(),['soft-c']);
 await expect(()=>say('city'),[],['City']);assert.equal(JSON.parse(storage['ww-options']).cSound,'soft-c');
 set('voice','built-in');await expect(()=>say('city'),['city']);await expect(()=>say('cat'),['cat']);
 $('practice').click();showLearn('write',1);await expect(()=>tap('C','choices'),['hard-c']);await expect(()=>$('listen').click(),['cat']);
 showLearn('find');set('level','2');await expect(()=>$('targets').children[0].click(),['sound-C']);
 assert.equal($('cue').textContent,'c  ·  cat');
 assert.deepEqual(speech.fallback('I like the cat.').spelled,false);
 assert.deepEqual(speech.fallback('Zqx').tokens,['Z','Q','X']);
 let mode='play', calls=0;
 global.Audio=class extends Element{
  pause(){this.paused=true}
  play(){
   calls++;
   this.currentTime=0;
   if(mode==='reject')return Promise.reject(Error('blocked'));
   if(mode==='stall')return new Promise(()=>{});
   this.paused=false;
   assert.ok(this.src.startsWith('data:audio/mpeg;base64,'));
   played.push(reference.get(this.src.split(',')[1]));
   queueMicrotask(()=>{if(!this.paused)this.onended?.()});
   return Promise.resolve()
  }
 };
 set('quiet',true);set('grow',false);set('level','0');
 await expect(()=>$('hear').click(),['sound-M']);
 await expect(()=>$('targets').children[0].click(),['sound-M']);
 await expect(()=>$('targets').children[1].click(),['sound-A']);
 await expect(()=>$('hear').click(),['sound-M']);
 for(let i=0;i<7;i++){
  set('level',String(i));
  for(let tile of $('targets').children)await expect(()=>tile.click(),['sound-'+tile.dataset.letter]);
 }
 assert.equal(calls,30);
 set('level','0');mode='reject';await expect(()=>$('hear').click(),['sound-M']);
 mode='stall';played.length=0;$('hear').click();
 await new Promise(resolve=>setTimeout(resolve,1300));
 assert.deepEqual(played,['sound-M']);
 played.length=0;$('hear').click();mode='play';$('targets').children[1].click();
 await new Promise(resolve=>setTimeout(resolve,1300));
 assert.deepEqual(played,['sound-A']);
 console.log('PASS: quiet M/A, all 26 direct, blocked and stalled native media fallback, interrupted tap');
 set('quiet',false);set('blend',true);set('cSound','hard-c');
 for(const [i,word] of ['mat','cat','sun','dog','map','stop'].entries()){
  showLearn('write',i);
  for(let n=0;n<word.length;n++){
   const c=word[n];
   await expect(()=>tap(c.toUpperCase(),'choices'),[n===word.length-1?'blend-'+word:c==='c'?'hard-c':'unit-'+(word==='dog'&&c==='o'?'aw':c)]);
  }
  assert.equal($('matched').hidden,false);
 }
 $('spell').click();
 const typeWord=w=>{states.spell.text='';for(let c of w)keydown(c)};
 const words=Object.keys(CLIPS).filter(k=>k.startsWith('blend-'));
 assert.equal(words.length,133);
 for(let key of words){
  played.length=0;typeWord(key.slice(6));await wait();assert.equal(played.at(-1),key)
 }
 await expect(()=>typeWord('cat'),['hard-c','unit-a','blend-cat']);
 await expect(()=>keydown('s'),['S']);
 set('quiet',true);await expect(()=>typeWord('cat'));set('quiet',false);
 set('blend',false);await expect(()=>typeWord('cat'),['hard-c','A','T']);
 set('blend',true);mode='reject';await expect(()=>typeWord('cat'),['blend-cat']);
 mode='stall';typeWord('cat');assert.equal($('speak')['aria-label'],'Stop blending');$('speak').click();assert.equal($('speak')['aria-label'],undefined);
 await new Promise(r=>setTimeout(r,1250));assert.deepEqual(played,['blend-cat']);
 console.log('PASS 133 blends, 6 lessons, quiet, disable, stop, fast taps and fallback');
 mode='play';set('quiet',false);set('voice','');set('blend',true);
 $('quick').click();$('favorites').click();
 const favorites=$('phrases').children;
 assert.equal(favorites.length,12);
 for(const card of favorites){
  assert.ok(card.innerHTML.includes('<svg'));
  await expect(()=>card.click(),['request-'+card.title.toLowerCase().replace(/’/g,"'")]);
  assert.equal($('draft').textContent,card.title);
 }
 $('daily').click();await expect(()=>$('phrases').children[7].click(),['request-i want juice']);
 await $('mic').onclick();
 assert.equal($('lettersOut').children.length,5);
 assert.equal($('listenNow').hidden,false);assert.equal($('listenNow').disabled,true);
 $('listenNow').click();assert.equal(captures.length,0);
 set('remoteOkay',true);
 $('listenNow').click();assert.equal(captures.length,1);
 const result=Object.assign([{transcript:'I want juice'}],{isFinal:true});
 await expect(()=>captures[0].onresult({results:[result]}));
 assert.equal($('heard').children.length,4);
 await expect(()=>$('heard').children[3].click(),['request-juice']);
 assert.equal($('lettersOut').children.length,5);
 await expect(()=>$('spellWord').click(),['J','U','I','C','E','request-juice']);
 $('listenNow').click();$('listenNow').click();
 captures[1].onresult({results:[result]});assert.equal($('heard').children.length,0);
 $('listenNow').click();captures[2].onerror({error:'not-allowed'});
 assert.match($('talkHint').textContent,/access is off/);
 assert.ok(!JSON.stringify(storage).includes('juice'));
 $('manualWord').value='milk';
 await expect(()=>$('typeWord').onsubmit({preventDefault:noop}),['request-milk']);
 assert.equal($('lettersOut').children.length,4);
 console.log('PASS picture speech, optional Talk, confirmation, spelling, typed fallback and cancellation');
 const samplePattern=Array.from({length:10},()=>[0,-10,-20]);
 const opposite=samplePattern.map(()=>[-40,-30,0]);
 assert.equal(distance(samplePattern,samplePattern),0);
 assert.equal(trimSample([{top:-89,f:[]}]),null);
 assert(saveSamples({juice:[samplePattern],milk:[opposite]}));
 assert.deepEqual(closest(samplePattern).map(w=>w.title),['Juice']);
 assert.deepEqual(textChoices(['I want juice','milk','I want juice']).map(w=>w.title),['Juice','Milk']);
 saveSamples({});
 assert.equal(seconds('1:23:45'),5025);assert.equal(clock(5025),'1:23:45');
 assert(Number.isNaN(seconds('0:69')));
 assert.equal(safeStream('YouTube Kids','https://youtu.be/abcdefghijk',123),null);
 assert.equal(safeStream('YouTube','https://youtu.be/abcdefghijk',123),'https://www.youtube.com/watch?v=abcdefghijk&t=123s');
 assert.equal(safeStream('Netflix','https://www.netflix.com/watch/123',16),'https://www.netflix.com/watch/123');
 assert.equal(safeStream('Netflix','https://netflix.com.evil.example/movie',0),null);
 assert.equal(safeStream('Disney+','javascript:void(0)',0),null);
 assert.equal(safeStream('Prime Video','https://www.primevideo.com/detail/abc',0),'https://www.primevideo.com/detail/abc');
 const video=$('player');video.duration=13;video.currentTime=2.25;video.paused=false;video.play=()=>Promise.resolve();
 $('setIn').click();assert.equal(partStart(),2);
 video.currentTime=5.5;$('setOut').click();assert.equal(video.currentTime,2);
 assert.equal($('loopPart')['aria-pressed'],'true');
 video.currentTime=6.25;video.timeupdate();assert.equal(video.currentTime,2);
 $('loopPart').click();video.currentTime=8;video.timeupdate();assert.equal(video.currentTime,8);
 const first={id:'a',name:'Run',title:'Outside',media:'file:one',start:2,end:5,cues:'0:02 run\n0:04 fast',icon:'🚀 Action'};
 const second={...first,id:'b',name:'Jump',start:5,end:9,cues:'0:05 jump',words:'high, up'};
 assert.deepEqual(readCues(first).map(c=>c.at),[2,4]);
 for(const bad of ['0:01 early','0:05 late','0:04 fast\n0:02 run','word'])assert.equal(readCues({...first,cues:bad}),null);
 assert.equal(partAt(first,5,false,[first,second]),second);
 assert.equal(partAt(first,5,true,[first,second]),first);
 assert.equal(partAt(second,3,false,[first,second]),first);
 storage['ww-options']=JSON.stringify({start:'videos'});
 storage['ww-moments-1']=JSON.stringify([{...first,media:'lesson:cat'},{...second,media:'lesson:cat'}]);
 load();
 assert($('watchHome').open);
 assert.equal($('videoTiles').children.length,5);
 const movie=$('myPlayer');movie.play=()=>Promise.resolve();movie.duration=13;movie.paused=false;
 $('videoTiles').children[0].click();movie.onloadedmetadata();
 assert.equal(movie.currentTime,2);assert.equal($('readAlong').children.length,2);
 movie.currentTime=5.1;movie.ontimeupdate();assert.equal(movie.currentTime,2);
 $('easyLoop').click();movie.currentTime=5.1;movie.ontimeupdate();
 assert.equal($('watchHeading').textContent,'Jump');assert.equal($('sceneTalk').children[1].textContent,'high');
 $('scrubVideo').oninput({target:{value:'3'}});assert.equal($('watchHeading').textContent,'Run');
 $('easyAgain').click();assert.equal(movie.currentTime,2);
 $('toTiles').click();assert.equal($('libraryView').hidden,false);
 console.log('PASS picture library, independent startup, repeat, contextual words, rewind and cue validation');
 console.log('PASS local sample ranking, suggested pictures, timestamps, streaming hosts, loop and release');
 console.log('PASS – touch, case, keyboard, Speak, punctuation, local voice, bundled audio, quiet, settings, practice');
})().catch(e=>{console.error(e);process.exitCode=1});
