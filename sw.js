'use strict';
const CACHE='visual-academy-v080-20261230';
const CORE=['./','./index.html','./styles.css?v=0.8.0','./app.js?v=0.8.0','./trainer.js?v=0.8.0','./studio.js?v=0.8.0','./path-content.js?v=0.8.0','./path.js?v=0.8.0','./manifest.webmanifest','./lessons/00a.html','./lessons/light-direction.html','./lessons/light-direction.js?v=0.8.0','./icons/icon-192.png','./icons/icon-512.png',
  './assets/trainer/snow.webp','./assets/trainer/interior.webp','./assets/trainer/lake.webp',
  './assets/trainer/portrait.webp','./assets/trainer/food.webp','./assets/trainer/city.webp',
  './assets/trainer/umbrella.webp','./assets/trainer/taxi.webp','./assets/trainer/tulips.webp','./assets/trainer/market.webp','./assets/trainer/waterfall.webp','./assets/trainer/cyclist.webp','./assets/trainer/flower.webp','./assets/trainer/cafe.webp','./assets/trainer/kitchen.webp','./assets/trainer/beach.webp','./assets/trainer/backlit.webp','./assets/trainer/harbour.webp','./assets/trainer/flowerbed.webp','./assets/trainer/street.webp','./assets/trainer/cup.webp','./assets/trainer/dog.webp','./assets/trainer/mountain.webp',
  './assets/trainer/icons/exposure.svg','./assets/trainer/icons/contrast.svg',
  './assets/trainer/icons/temperature.svg','./assets/trainer/icons/saturation.svg',
  // Light direction lesson: a full ring of lamp positions for five subjects, four positions for three.
  ...['head','mushroom','hat','pumpkin','cloth'].flatMap(n=>['000','030','060','090','120','150','180','210','240','270','300','330'].map(a=>`./assets/light/${n}-${a}.webp`)),
  ...['whale','hedgehog','stack'].flatMap(n=>['000','090','180','270'].map(a=>`./assets/light/${n}-${a}.webp`))
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('visual-academy-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;
  // Network-first navigation means a GitHub Pages update is discoverable while online.
  // Each page caches under its own URL (ignoring ?lang=), so opening lesson 00A never replaces the home page offline.
  if(e.request.mode==='navigate'){const key=new URL(e.request.url);key.search='';if(key.pathname.endsWith('/'))key.pathname+='index.html';
    e.respondWith(fetch(e.request).then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(key.href,copy));}return res;})
      .catch(()=>caches.match(key.href).then(hit=>hit||caches.match('./index.html'))));return;}
  e.respondWith(caches.match(e.request).then(v=>v||fetch(e.request)));
});
