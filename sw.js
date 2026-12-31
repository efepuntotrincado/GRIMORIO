// Grimorio de bolsillo: todo queda guardado para usarlo sin señal.
const V='grimorio-movil-5';
const BASE=['./','index.html','safari.html','app.js','orden.js','lector.js','explica.js','manifest.webmanifest','icono-180.png','icono-192.png','cartas.json','mazos.json'];
const PESADOS=['ocr/tesseract.min.js','ocr/worker.min.js','ocr/tesseract-core-simd-lstm.wasm.js','ocr/spa.traineddata.gz','ingles.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll([...BASE,...PESADOS].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('grimorio-movil')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>{
    const r=await c.match(e.request,{ignoreSearch:true});
    if(r)return r;
    const n=await fetch(e.request);
    if(n.ok)c.put(e.request,n.clone());
    return n;
  }));
});
