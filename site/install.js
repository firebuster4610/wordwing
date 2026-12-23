(()=>{
 const base=new URL('.',document.currentScript.src);
 const status=document.getElementById('offline');
 const show=t=>{if(status)status.textContent=t};
 if(!('serviceWorker' in navigator)){show('Offline mode needs a supported browser and HTTPS.');return}
 navigator.serviceWorker.register(new URL('sw.js',base),{updateViaCache:'none'}).then(reg=>{
   const ready=()=>show(reg.waiting?'Update downloaded. Close all Wordwing windows and reopen to apply it.':'Ready offline · Updates download while online.');
   function watch(){
     const w=reg.installing;
     if(!w)return;
     w.addEventListener('statechange',()=>{
       if(w.state==='installed' && navigator.serviceWorker.controller)show('Update downloaded. Close all Wordwing windows and reopen to apply it.');
       if(w.state==='activated')ready();
       if(w.state==='redundant'&&!reg.active)show('Offline setup failed. Please reconnect and reopen.');
     });
   }
   watch();reg.addEventListener('updatefound',watch);
   navigator.serviceWorker.ready.then(ready);
   const update=()=>{if(navigator.onLine)reg.update().catch(()=>{})};
   window.addEventListener('online',update);
   document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
   setInterval(update,3600000);
 }).catch(()=>show('Offline mode unavailable. Open in a regular browser while online.'));
})();
