import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const root=path.resolve('site');
function list(dir){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  assert(!entry.isSymbolicLink()&&!entry.name.startsWith('.'));
  const name=path.join(dir,entry.name);
  return entry.isDirectory()?list(name):[path.relative(root,name).split(path.sep).join('/')];
 });
}
const files=list(root).filter(x=>x!=='sw.js').sort();
const template=fs.readFileSync('tools/worker.js','utf8');
const hash=createHash('sha256').update(template);
for(const name of files){
 const data=fs.readFileSync(path.join(root,name));
 assert(data.length>0,name);hash.update(name).update(data);
 if(name.endsWith('.js'))new vm.Script(data.toString(),{filename:name});
 if(name.endsWith('.html'))for(const [,src] of data.toString().matchAll(/(?:href|src)="([^"]+)"/g)){
  if(src.startsWith('#')||src.startsWith('https:'))continue;
  const url=new URL(src,'https://example.org/wordwing/'+name);
  const target=url.pathname.replace(/^\/wordwing\//,'').replace(/\/$/,'/index.html')||'index.html';
  assert(files.includes(target),name+' → '+target);
 }
}
const manifest=JSON.parse(fs.readFileSync('site/manifest.webmanifest','utf8'));
for(const icon of manifest.icons)assert(files.includes(icon.src));
const version=hash.digest('hex').slice(0,20);
const source=template.replace('__VERSION__',version).replace('__ASSETS__',JSON.stringify(files));
fs.writeFileSync('site/sw.js',source);
const events={},scope='https://example.org/wordwing/',saved=new Map();
const cache={addAll:async items=>{for(const r of items)saved.set(r.url,fs.readFileSync(path.join(root,r.url.slice(scope.length))))},match:async url=>new Response(saved.get(url))};
const self={registration:{scope},clients:{claim:async()=>{}},addEventListener:(key,fn)=>events[key]=fn};
vm.runInNewContext(source,{self,URL,Request,Response,caches:{open:async()=>cache,keys:async()=>[]}});
let pending;
for(const key of ['install','activate']){events[key]({waitUntil:p=>pending=p});await pending}
assert.equal(saved.size,files.length);
async function request(file,headers={}){
 let result;
 events.fetch({request:new Request(scope+file,{headers}),respondWith:p=>result=p});
 return result;
}
for(const name of ['','app/','app/app.js?v=5','app/blends.js','demo/cat.mp3'])assert((await (await request(name)).arrayBuffer()).byteLength>0);
assert.equal(await request('other'),undefined);
const clip='app/lessons/cat.mp4';
const response=await request(clip,{Range:'bytes=4-17'});
assert.equal(response.status,206);
assert.deepEqual(Buffer.from(await response.arrayBuffer()),saved.get(scope+clip).subarray(4,18));
assert.equal((await request(clip,{Range:'bytes=9999999-'})).status,416);
console.log('Offline cache simulation OK',version,files.length,'files');
