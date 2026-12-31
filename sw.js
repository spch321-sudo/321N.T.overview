/* 新約概論 講義 Service Worker —— 網路優先（no-cache）＋預快取；快取名稱前綴 ntov321-（不與其他 321 App 共用 spch321-sudo.github.io 的 Cache Storage 撞名） */
var VER='20261222-b29-xc1224-as1224-mem1224-ch1225-eco1230-hub1230-td1230-pf1230-gp1230-tp1230-srch1231',PRE='ntov321-',CN=PRE+VER;
var CORE=['./','index.html','sc.html','en.html','manifest.json','x321.js','x321.css','xz2.js','xzm.js','media.js','assess321.js','assess321.sc.js','mem321.js','mem321.sc.js','chat321.js','chat321.sc.js','coread.js','bref.js','par.js','peerjs.min.js','cover-tc.jpg','cover-sc.jpg','cover-en.jpg','icon-192.png','icon-512.png'];
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(CN).then(function(c){return Promise.all(CORE.map(function(u){return c.add(new Request(u,{cache:'reload'}))['catch'](function(){})}))}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf(PRE)==0&&k!=CN}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}).then(function(){return self.clients.matchAll({type:'window',includeUncontrolled:true})}).then(function(cs){cs.forEach(function(c){try{if(c.url.indexOf(self.registration.scope)==0)c.postMessage({t:'sw-updated',v:VER})}catch(x){}})}))});
self.addEventListener('message',function(e){if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',function(e){var r=e.request;if(r.method!='GET')return;var u=new URL(r.url);if(u.origin!=location.origin)return;
 if(u.pathname.slice(-12)=='version.json')return;
 if(/\.(mp3|m4a|aac|wav|ogg|opus|mp4|mov|webm)$/i.test(u.pathname)||r.headers.get('range'))return;
 var net=r.mode=='navigate'||/\.(html|js|css|json)$/.test(u.pathname);
 if(net){e.respondWith(fetch(r,{cache:'no-cache'}).then(function(x){if(x&&x.ok){var y=x.clone();caches.open(CN).then(function(c){c.put(r,y)})}return x},function(){return caches.match(r,{ignoreSearch:true}).then(function(m){return m||(r.mode=='navigate'?caches.match('index.html'):Response.error())})}))}
 else{e.respondWith(caches.match(r).then(function(m){return m||fetch(r).then(function(x){if(x&&x.ok){var y=x.clone();caches.open(CN).then(function(c){c.put(r,y)})}return x})}))}});
