// Grimorio de bolsillo: todo queda guardado para usarlo sin señal.
const V='grimorio-movil-app-22',D='grimorio-movil-datos-1'; // la app cambia seguido; los datos pesan 26 MB y solo se bajan de nuevo si cambia D
const BASE=['./','index.html','safari.html','app.js','extra.js','mesa.js','orden.js','lector.js','explica.js','manifest.webmanifest','icono-180.png','icono-192.png','mazos.json'];
const PESADOS=['cartas.json','ocr/tesseract.min.js','ocr/worker.min.js','ocr/tesseract-core-simd-lstm.wasm.js','ocr/spa.traineddata.gz','ingles.json','ocr/jpn.traineddata.gz','japones.json'];
async function datos(){const d=await caches.open(D);for(const u of PESADOS){if(await d.match(u))continue;const ya=await caches.match(u);if(ya)await d.put(u,ya);else await d.add(new Request(u,{cache:'reload'}))}}
self.addEventListener('install',e=>e.waitUntil(Promise.all([caches.open(V).then(c=>c.addAll(BASE.map(u=>new Request(u,{cache:'reload'})))),datos()]).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('grimorio-movil')&&x!==V&&x!==D).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>{
    const r=await c.match(e.request,{ignoreSearch:true})||await (await caches.open(D)).match(e.request,{ignoreSearch:true});
    if(r)return r;
    const n=await fetch(e.request);
    if(n.ok)c.put(e.request,n.clone());
    return n;
  }));
});
