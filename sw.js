'use strict';
const CACHE='visual-academy-v025-20261204';
const CORE=['./','./index.html','./styles.css?v=0.2.5','./app.js?v=0.2.5','./lessons/00b.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
const scope=self.registration.scope;
const homeURL=new URL('./',scope);
const indexURL=new URL('./index.html',scope);
const lesson00bURL=new URL('./lessons/00b.html',scope);
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('visual-academy-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==self.location.origin)return;
  // Only the app and 00B own offline navigation cache entries.
  if(e.request.mode==='navigate'){
    const dest=url.pathname===lesson00bURL.pathname?lesson00bURL.href:
      (url.pathname===homeURL.pathname||url.pathname===indexURL.pathname?indexURL.href:null);
    if(!dest)return;
    e.respondWith((async()=>{
      let res;
      try{res=await fetch(e.request);}
      catch(error){
        const cached=await (await caches.open(CACHE)).match(dest);
        if(cached)return cached;
        throw error;
      }
      if(res.ok){
        try{await (await caches.open(CACHE)).put(dest,res.clone());}
        catch{/* A cache write failure must not hide a successful response. */}
      }
      return res;
    })());
    return;
  }
  e.respondWith(caches.match(e.request).then(v=>v||fetch(e.request)));
});
