const base=self.registration.scope;
const prefix='wordwing:'+base+':';
const version=prefix+'__VERSION__';
const files=__ASSETS__.map(p=>new URL(p,base).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 await cache.addAll(files.map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==version)await caches.delete(key);
 await self.clients.claim();
})()));
async function serve(request,url){
 const response=await (await caches.open(version)).match(url);
 if(!response)return fetch(request);
 const range=request.headers.get('range');
 if(!range)return response;
 const match=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!match||(!match[1]&&!match[2]))return response;
 const data=await response.arrayBuffer(),size=data.byteLength;
 const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
 const end=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1;
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 return new Response(data.slice(start,end+1),{status:206,headers:{
 'Content-Type':response.headers.get('Content-Type'),'Content-Range':'bytes '+start+'-'+end+'/'+size,
 'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||!r.url.startsWith(base))return;
 const url=new URL(r.url);url.search='';url.hash='';
 if(url.pathname.endsWith('/'))url.pathname+='index.html';
 if(files.includes(url.href))e.respondWith(serve(r,url.href));
});
