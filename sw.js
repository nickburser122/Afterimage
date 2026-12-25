const PREFIX='mashwar-static-';
const CACHE=PREFIX+'v5';
const CORE=[
  'index.html',
  'css/style.css',
  'js/solver.js',
  'js/app.js',
  'fonts/readex-pro-latin.woff2',
  'fonts/readex-pro-latin-ext.woff2',
  'fonts/readex-pro-arabic.woff2',
  'fonts/reem-kufi-latin.woff2',
  'fonts/reem-kufi-latin-ext.woff2',
  'fonts/reem-kufi-arabic.woff2'
];
const plain=r=>r&&r.redirected?new Response(r.body,{status:r.status,statusText:r.statusText,headers:r.headers}):r;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE)
    .then(c=>Promise.all([c.addAll(CORE),c.add('./').catch(()=>{})]))
    .then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});

self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{
    const c=await caches.open(CACHE),key=u.origin+u.pathname;
    if(u.pathname.endsWith('.woff2')){
      const font=await c.match(key);
      if(font)return font;
    }
    try{
      const res=await fetch(req);
      if(res.status===200&&res.type==='basic')c.put(key,res.clone()).catch(()=>{});
      return res;
    }catch(err){
      const hit=await c.match(key)||(req.mode==='navigate'?await c.match('index.html'):null);
      if(hit)return plain(hit);
      throw err;
    }
  })());
});
