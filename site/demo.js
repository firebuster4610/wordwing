const get=id=>document.getElementById(id);
let choice='cat';
const player=new Audio();
function listen(name){
 player.src='demo/'+name+'.mp3';
 player.play().catch(e=>{if(e.name!=='AbortError')get('tip').textContent='Tap again to play the sound.'});
}
function choose(btn){
 player.pause();
 document.querySelectorAll('.choose button').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 choice=btn.textContent.toLowerCase();
 get('art').innerHTML=picture(choice);
 get('keys').replaceChildren(...Array.from(choice,c=>{
   const key=document.createElement('button');
   key.textContent=c.toUpperCase();
   key.setAttribute('aria-label',c+' sound');
   key.onclick=()=>listen('unit-'+c);
   return key;
 }));
}
document.querySelectorAll('[data-pic]').forEach(el=>el.innerHTML=picture(el.dataset.pic));
document.querySelectorAll('.choose button').forEach(b=>b.onclick=()=>choose(b));
get('play').onclick=()=>listen(choice);
choose(document.querySelector('.choose button'));
