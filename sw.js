'use strict';
const CACHE='visual-academy-v031-trainer-photos';
const CORE=['./','./index.html','./styles.css?v=0.3.1','./app.js?v=0.3.0','./trainer.js?v=0.3.1','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png',
  './assets/trainer/snow.webp','./assets/trainer/interior.webp','./assets/trainer/lake.webp',
  './assets/trainer/portrait.webp','./assets/trainer/food.webp','./assets/trainer/city.webp',
  './assets/trainer/icons/exposure.svg','./assets/trainer/icons/contrast.svg',
  './assets/trainer/icons/temperature.svg','./assets/trainer/icons/saturation.svg'
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('visual-academy-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
  // Network-first navigation means a GitHub Pages update is discoverable while online.
  if(e.request.mode==='navigate'){e.respondWith(fetch(e.request).then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',copy));return res;}).catch(()=>caches.match('./index.html')));return;}
  e.respondWith(caches.match(e.request).then(v=>v||fetch(e.request)));
});
