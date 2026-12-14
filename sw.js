/* Increment release and rebuild the HTML for every update. Scope-specific cache avoids touching other sites. */
const VERSION='0.1.7';
const PREFIX='training-timer:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png','./voice-bank.json'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(SHELL.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})));})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys()){if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);}await self.clients.claim();})()));
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE')event.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return;const url=new URL(req.url);const root=new URL(self.registration.scope);const known=SHELL.some(path=>new URL(path,root).pathname===url.pathname);if(!known&&req.mode!=='navigate')return;event.respondWith((async()=>{const cache=await caches.open(CACHE);if(req.mode==='navigate'&&(url.pathname===root.pathname||url.pathname===new URL('index.html',root).pathname)){const cached=await cache.match(new URL('index.html',root));if(cached)return cached;}const cached=await cache.match(req,{ignoreSearch:true});return cached||fetch(req);})());});
