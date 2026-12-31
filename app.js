const $=id=>document.getElementById(id),VERSION='2.2';
let C=[],EN=null,MZ={},porNombre=new Map(),enMazo=new Map(),actual=null,desde='camara',ultimas=[];
const LS={get(k,d){try{return JSON.parse(localStorage.getItem('grimorio.'+k))??d}catch{return d}},set(k,v){const s=JSON.stringify(v);try{localStorage.setItem('grimorio.'+k,s);return true}catch{
  // sin espacio: los precios guardados se pueden volver a bajar, tu colección no
  try{localStorage.removeItem('grimorio.precios');localStorage.removeItem('grimorio.tr');localStorage.setItem('grimorio.'+k,s);return true}catch{return false}}}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pip=x=>{const t=x.toUpperCase();if(t==='T')return'<span class="m mT" title="Girar">Girar</span>';if(t==='Q')return'<span class="m mT">Enderezar</span>';
  const c=/^[WUBRG]$/.test(t)?' m'+t:'';return`<span class="m${c}">${esc(t)}</span>`};
const con=s=>esc(s).replace(/\{([^}]+)\}/g,(m,x)=>pip(x));
const costo=m=>m?m.split(' ').map(x=>pip(x.length===2&&/^[WUBRG2C][WUBRGP]$/.test(x)?x[0]+'/'+x[1]:x)).join(''):'';
const nom=c=>c[3][0][1]||c[3][0][0];

// ---------- datos ----------
async function cargar(){
  const [a,b]=await Promise.all([fetch('cartas.json').then(r=>r.json()),fetch('mazos.json').then(r=>r.json())]);
  C=a;leerMazos(b);aplicarMazos();await aplicarNuevas();indexar();
}
function indexar(){
  Lector.limpiar();porNombre.clear();
  C.forEach((c,i)=>{porNombre.set(c[3][0][0],i);for(const f of c[3]){Lector.agregar(f[0],i);if(f[1])Lector.agregar(f[1],i)}});
  indexarMazos();
}
function indexarMazos(){
  enMazo.clear();coloresMazos();mejoras();
  for(const [m,l] of Object.entries(MZ))for(const n of l){const i=porNombre.get(n);if(i!=null)enMazo.set(i,(enMazo.get(i)||[]).concat(m))}
}
const peso=i=>C[i][1]+(enMazo.has(i)?35:0);

// ---------- textos oficiales nuevos (Scryfall, solo con internet) ----------
const DB={abrir(){return new Promise((ok,no)=>{const r=indexedDB.open('grimorio-movil',1);r.onupgradeneeded=()=>r.result.createObjectStore('es');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
  async todo(){const d=await this.abrir();return new Promise((ok,no)=>{const s=d.transaction('es').objectStore('es'),k=s.getAllKeys(),v=s.getAll();v.onsuccess=()=>ok(k.result.map((x,i)=>[x,v.result[i]]));v.onerror=()=>no(v.error)})},
  async poner(L){const d=await this.abrir();return new Promise((ok,no)=>{const t=d.transaction('es','readwrite');for(const [k,v] of L)t.objectStore('es').put(v,k);t.oncomplete=ok;t.onerror=()=>no(t.error)})}};
const limpio=t=>t.replace(/^\* /gm,'• ').replace(/ a tu reserva de maná/g,'').replace(/−/g,'-').replace(/^((?:[IVX]+)(?:, ?[IVX]+)*|[A-ZÁÉÍÓÚÑ][a-záéíóúñ ]{2,28}) - /gm,'$1 — ');
function deScryfall(j){ // carta impresa en español → [nombre inglés, caras]. null = esa cara no trae texto en español
  const fs=j.card_faces&&j.card_faces.length?j.card_faces:[j];if(!fs.some(f=>f.printed_name||f.printed_text))return null;
  const mc=m=>(m||'').replace(/\}\{/g,' ').replace(/[{}]/g,'').replace(/([WUBRG2C])\/([WUBRGP])/g,'$1$2');
  return [fs[0].name,fs.map(f=>[f.name,f.printed_name||null,f.printed_type_line||null,mc(f.mana_cost),f.power!=null?f.power+'/'+f.toughness:f.loyalty||f.defense||'',f.printed_text!=null?limpio(f.printed_text):f.oracle_text?null:'',f.type_line||'',f.oracle_text||''])];
}
const TIPO=[['Creature','Criatura'],['Artifact','Artefacto'],['Enchantment','Encantamiento'],['Instant','Instantáneo'],['Sorcery','Conjuro'],['Land','Tierra'],['Battle','Batalla'],['Kindred','Tribal'],['Legendary',''],['Basic','']];
const tipoEs=t=>{const [a,b]=t.split(' — ');let s=a;for(const [x,y] of TIPO)s=s.replace(x,y);s=s.replace(/\s+/g,' ').trim();if(/Legendary/.test(a))s+=/^(Criatura|Tierra|Batalla)/.test(s)?' legendaria':' legendario';return b?s+' — '+b:s};
function poner(n,caras){
  const i=porNombre.has(n)?porNombre.get(n):-1,v=i>=0?C[i]:null;if(v&&v[0]===0&&v[3][0][1])return;
  let falta=false;
  const N=caras.map((f,k)=>{const o=v&&(v[3].find(x=>x[0]===f[0])||(v[3].length===caras.length&&v[3][k]));if(f[5]==null)falta=true;
    return [f[0],f[1]&&f[1]!==f[0]?f[1]:o?o[1]:'',f[2]||(o?o[2]:tipoEs(f[6])),o?o[3]:f[3],o?o[4]:f[4],f[5]!=null?f[5]:o?o[5]:f[7]]});
  const c=[falta?(v&&v[0]===2?2:4):0,v?v[1]:1,v?v[2]:'',N];if(v)C[i]=c;else{C.push(c);porNombre.set(n,C.length-1)}
}
async function aplicarNuevas(){
  try{const L=await DB.todo();if(!L.length)return;const m=new Map(C.map((c,i)=>[c[3][0][0],i]));porNombre=m;for(const [n,c] of L)poner(n,c)}catch(e){}
}
const ACT_CADA=7*864e5;
async function actualizar(forzar){
  if(!navigator.onLine)return -1;
  if(!forzar&&Date.now()-LS.get('act',0)<ACT_CADA)return 0;
  let u='https://api.scryfall.com/cards/search?unique=cards&order=released&dir=desc&q='+encodeURIComponent('lang:es -is:reprint date>=2026-06-01'),n=0;
  for(let p=0;u&&p<15;p++){
    const r=await fetch(u,{headers:{Accept:'application/json'}});if(!r.ok)throw Error('red '+r.status);const j=await r.json();
    const L=(j.data||[]).map(deScryfall).filter(Boolean);await DB.poner(L);n+=L.length;for(const [k,c] of L)poner(k,c);
    u=j.has_more?j.next_page:null;if(u)await new Promise(f=>setTimeout(f,150));
  }
  LS.set('act',Date.now());indexar();return n;
}
async function oficial(i){ // busca la impresión en español de una carta puntual
  const n=C[i][3][0][0];
  const r=await fetch('https://api.scryfall.com/cards/search?unique=cards&q='+encodeURIComponent(`!"${n}" lang:es`),{headers:{Accept:'application/json'}});
  if(r.status===404)return false;if(!r.ok)throw Error('red');
  const j=await r.json(),x=(j.data||[]).map(deScryfall).filter(Boolean).find(x=>x[0]===n);if(!x)return false;
  await DB.poner([x]).catch(()=>{});poner(n,x[1]);for(const f of x[1])if(f[1])Lector.agregar(f[1],i);return true;
}
const TR=LS.get('tr',{});
async function maquina(linea){ // último recurso: traductor automático en línea
  if(TR[linea])return TR[linea];
  const sim=[],t=linea.replace(/\{[^}]+\}/g,m=>{sim.push(m);return `[${sim.length}]`});
  const r=await fetch('https://api.mymemory.translated.net/get?langpair=en|es&q='+encodeURIComponent(t.slice(0,480)));const j=await r.json();
  let o=j&&j.responseData&&j.responseData.translatedText;if(!o||String(j.responseStatus)!=='200'||/MYMEMORY WARNING/i.test(o))throw Error('limite');
  const d=document.createElement('textarea');d.innerHTML=o;o=d.value.replace(/\[\s*(\d+)\s*\]/g,(m,k)=>sim[k-1]||m);
  if(sim.some(s=>!o.includes(s)))throw Error('símbolos');
  TR[linea]=o;LS.set('tr',TR);return o;
}
const INGLES=/\b(the|you|this|when|whenever|your|each|target|draw|creature|card|cards|of|and|with|enters|deals|gets)\b/gi;
const esIngles=l=>(l.match(INGLES)||[]).length>=2&&!/\b(el|la|los|las|que|una|cada|tu)\b/i.test(l);

// ---------- ficha ----------
const COL={sola:'--sola',tu:'--tu',mana:'--tu',fijo:'--fijo',hab:'--fijo',cap:'--sola',ya:'--sola'};
function bloqueHTML(b){
  if(b.t==='hab'){const k=Explica.claves(b.ef).map(x=>`<div><dt>${esc(x[0])}.</dt> <dd>${con(x[1])}</dd></div>`).join('');
    const c=/\{/.test(b.ef)?`<p>${con(b.ef)}</p>`:'';return `<div class="bl" style="--c:var(${COL.hab})"><div class="tag">Habilidades</div>${c}<dl class="gl">${k||'<p>'+con(b.ef)+'</p>'}</dl></div>`}
  let h=`<div class="bl" style="--c:var(${COL[b.t]})"><div class="tag">${esc(b.tag)}${b.pre?` <i>${esc(b.pre)}</i>`:''}</div>`;
  if(b.cos)h+=`<p class="co">${con(b.cos)}</p>`;if(b.con)h+=`<p class="co">${con(b.con)}</p>`;
  h+=`<p>${con(b.ef)}</p>`;if(b.op)h+='<ul>'+b.op.map(o=>`<li>${con(o)}</li>`).join('')+'</ul>';
  if(b.nota)h+=`<p class="nota">${esc(b.nota)}</p>`;return h+'</div>';
}
function caraHTML(f,j){
  const B=Explica.bloques(f),enHab=new Set(B.filter(b=>b.t==='hab').flatMap(b=>Explica.claves(b.ef).map(x=>x[0])));
  const g=Explica.claves(f[5]).filter(x=>!enHab.has(x[0]));
  return `${j?'<div class="cara">':''}<h1>${esc(f[1]||f[0])}</h1>${f[1]?`<p class="en" lang="en">${esc(f[0])}</p>`:''}
  <div class="meta"><span>${esc(f[2])}</span><span>${costo(f[3])}</span>${f[4]?`<span class="pt">${esc(f[4])}</span>`:''}</div>
  <p class="cuando">${Explica.cuando(f[2],f[5])}</p>
  ${B.map((b,k)=>bloqueHTML(b.nota&&B.slice(k+1).some(x=>x.nota===b.nota)?{...b,nota:''}:b)).join('')||'<div class="bl"><p>No tiene texto: es solo su fuerza y resistencia, o su maná.</p></div>'}
  ${g.length?`<h2>Palabras clave</h2><dl class="gl">${g.map(x=>`<div><dt>${esc(x[0])}.</dt> <dd>${con(x[1])}</dd></div>`).join('')}</dl>`:''}${j?'</div>':''}`;
}
function pintar(i,estado){
  const c=C[i],m=enMazo.get(i);
  const av=estado||(c[0]===1?'Traducción de Grimorio, no el texto oficial. Con internet se reemplaza sola si existe la impresa en español.':c[0]===2?'A esta carta le falta parte del texto en español.':c[0]===4?'La segunda parte de esta carta es traducción de Grimorio, no el texto oficial.':c[0]===3?'Parte de este texto lo tradujo un traductor automático. Si algo suena raro, compáralo con el inglés.':'');
  $('ficha').innerHTML=c[3].map((f,j)=>caraHTML(f,j)).join('')+(av?`<p class="av">${esc(av)}</p>`:'')+(m?`<p class="av">Está en tu mazo: ${esc(m.join(', '))}.</p>`:'')+
  `<details><summary>Texto completo</summary><p>${c[3].map(f=>con(f[5])).join('\n\n')}</p></details><details id="ding"><summary>Texto en inglés</summary><p lang="en"></p></details><details id="dacl"><summary>Aclaraciones oficiales</summary><div></div></details><details id="dimg"><summary>Ver la carta</summary></details>`;
  $('dacl').ontoggle=()=>{const d=$('dacl').querySelector('div');if($('dacl').open&&!d.querySelector('.ac'))aclara(i,d)};
  $('ding').ontoggle=async()=>{try{EN=EN||await fetch('ingles.json').then(r=>r.json());$('ding').querySelector('p').innerHTML=con((EN[i]||['Sin texto en inglés guardado.']).join('\n\n'))}catch{$('ding').querySelector('p').textContent='No se pudo abrir.'}};
  $('dimg').ontoggle=()=>{const d=$('dimg');if(!d.open||d.querySelector('img'))return;const im=new Image();im.alt=c[3][0][0];im.onerror=()=>{im.replaceWith(Object.assign(document.createElement('p'),{textContent:'La imagen necesita internet.'}))};im.src='https://api.scryfall.com/cards/named?format=image&version=normal&exact='+encodeURIComponent(c[3][0][0]);d.append(im)};
}
let turno=0;
async function abrir(i,origen){
  actual=i;desde=origen;const t=++turno;pintar(i);$('ficha').hidden=$('barra').hidden=false;$('ficha').scrollTop=0;despierta(true);document.activeElement&&document.activeElement.blur();
  $('otra').textContent=origen==='camara'?'Escanear otra':'Volver';$('noes').hidden=origen!=='camara'||ultimas.length<2;
  const r=LS.get('rec',[]).filter(x=>x!==C[i][3][0][0]);r.unshift(C[i][3][0][0]);LS.set('rec',r.slice(0,15));Orden.chip();
  if((C[i][0]===1||C[i][0]===2)&&navigator.onLine){
    try{if(C[i][0]===2)pintar(i,'Buscando el texto en español…');if(await oficial(i)){if(t===turno)pintar(i);return}}catch(e){}
    if(C[i][0]===2){let bien=true;const caras=[];
      for(const f of C[i][3]){const L=[];for(const l of f[5].split('\n')){if(esIngles(l)){try{L.push(await maquina(l))}catch{L.push(l);bien=false}}else L.push(l)}caras.push([...f.slice(0,5),L.join('\n')])}
      C[i]=[bien?3:2,C[i][1],C[i][2],caras]}
    if(t===turno)pintar(i);
  }
}
function cerrar(){turno++;despierta(false);actual=null;$('ficha').hidden=$('barra').hidden=true;if(Orden.pend!=null){actual=Orden.pend;return}if(desde==='camara'){vista(false);seguir()}}
$('otra').onclick=()=>history.back();
$('noes').onclick=()=>{const u=ultimas.slice();turno++;actual=null;$('ficha').hidden=$('barra').hidden=true;vista(true);lista('¿Cuál de estas es?',u.filter((x,k)=>k),'lista')};
addEventListener('popstate',()=>{if(actual!=null&&!$('ficha').hidden)cerrar()});
const ir=(i,o,idi)=>{if(Orden.modo!=='jugar'){Orden.idioma=idi||'';Orden.abre(i,o);return}history.pushState({c:1},'');abrir(i,o)};

// ---------- buscador ----------
function item(i){const c=C[i],f=c[3][0],q=Orden.modo==='jugar'?0:Orden.copias(f[0]).length;return `<button class="it" data-i="${i}"><span><b>${esc(nom(c))}${q?` <em>×${q}</em>`:''}</b><small>${f[1]?esc(f[0])+' · ':''}${esc(f[2])}</small></span><span>${costo(f[3])}</span></button>`}
function lista(t,ids){$('lista').innerHTML=`<h2>${esc(t)}</h2>`+(ids.length?ids.map(item).join(''):'<p>No encontré esa carta. Prueba con una parte del nombre, en español o en inglés.</p>');$('lista').scrollTop=0}
function vista(l){$('lista').hidden=$('volver').hidden=!l;$('cam').hidden=$('bfoto').hidden=l;if(l)pausar();else if(actual==null){$('q').value='';seguir()}}
let tq;$('q').oninput=()=>{clearTimeout(tq);tq=setTimeout(()=>{const v=$('q').value.trim();tope=60;vista(true);buscarLista()},110)};
$('q').onfocus=()=>{if($('lista').hidden){tope=60;vista(true);buscarLista()}};$('bfil').onclick=()=>{$('q').blur();abreFiltros()};$('velo').onclick=()=>cierraPanel();
$('q').onkeydown=e=>{if(e.key==='Enter'){const b=$('lista').querySelector('.it');if(b)b.click()}};
$('volver').onclick=()=>{$('q').blur();vista(false)};
$('lista').onclick=e=>{if(clicExtra(e))return;const o=e.target.closest('[data-o],[data-l]');if(o){if(o.dataset.l)Orden.accion(o.dataset.l,o);else if(o.dataset.o)Orden.abre(+o.dataset.o,'orden');return}const b=e.target.closest('[data-i]');if(!b)return;ir(+b.dataset.i,'lista')};
function recientes(){const r=LS.get('rec',[]).map(n=>porNombre.get(n)).filter(x=>x!=null).slice(0,8);$('rec').innerHTML=(Orden.modo==='jugar'?'<button data-mesa="1" class="oro">Contador de vidas</button>':'')+r.map(i=>`<button data-i="${i}">${esc(nom(C[i]))}</button>`).join('');$('rec').hidden=Orden.modo!=='jugar'&&!r.length}
$('rec').onclick=e=>{if(e.target.closest('[data-mesa]'))return Mesa.abre();if(e.target.closest('[data-rap]'))return Orden.eligeRapido();if(e.target.closest('[data-carpeta]')){$('q').value='';vista(true);Orden.verLista();return}const b=e.target.closest('[data-i]');if(b)ir(+b.dataset.i,$('lista').hidden?'camara':'lista')};

// ---------- cámara ----------
const v=$('video');let flujo=null,activo=false,corriendo=false,voto=null,gir=0,sinVer=0,previa=null,sinPrevia=0;
const di=t=>{if($('aviso').textContent!==t)$('aviso').textContent=t};
async function encender(){
  if(flujo)return true;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){falla('Este navegador no deja usar la cámara aquí. Puedes buscar por nombre o usar una foto.');return false}
  try{flujo=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}})}
  catch(e){falla(e.name==='NotAllowedError'?'Grimorio necesita permiso para usar la cámara. Tócalo y elige Permitir.':'No pude abrir la cámara. Cierra otra app que la esté usando y prueba de nuevo.');return false}
  $('sincam').hidden=true;v.srcObject=flujo;await v.play().catch(()=>{});
  const tr=flujo.getVideoTracks()[0];tr.onended=()=>{flujo=null};
  try{const k=tr.getCapabilities?tr.getCapabilities():{};$('linterna').hidden=!k.torch;if(k.focusMode&&k.focusMode.includes('continuous'))tr.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch(e){}
  return true;
}
function apagar(){if(flujo)flujo.getTracks().forEach(t=>t.stop());flujo=null;v.srcObject=null;$('linterna').classList.remove('on')}
function falla(t){$('sintxt').textContent=t;$('sincam').hidden=false}
$('activar').onclick=()=>seguir();
$('linterna').onclick=()=>{const b=$('linterna'),on=!b.classList.contains('on');flujo.getVideoTracks()[0].applyConstraints({advanced:[{torch:on}]}).then(()=>b.classList.toggle('on',on)).catch(()=>{})};
function pausar(){activo=false}
async function seguir(){
  if(actual!=null||!$('lista').hidden||!$('mesa').hidden||!$('panel').hidden||document.hidden||!C.length)return;
  activo=true;voto=null;sinVer=0;if(!await encender())return;if(!corriendo)bucle();
}
// Guarda el cuadro donde se leyó el nombre: de ahí sale después la edición, que está abajo a la izquierda
function foto1(p){try{const r=v.getBoundingClientRect(),m=$('marco').getBoundingClientRect(),e=Math.max(r.width/v.videoWidth,r.height/v.videoHeight),c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d',{willReadFrequently:true}).drawImage(v,0,0);return{c,ancho:m.width/e*.95,sitio:p.sitio}}catch(e){return null}}
let cuadro=null;
// Zona del video que cae bajo la franja dorada (con un margen, porque la mano se mueve)
function zona(){
  const r=v.getBoundingClientRect(),b=$('banda').getBoundingClientRect(),e=Math.max(r.width/v.videoWidth,r.height/v.videoHeight);
  const ox=(v.videoWidth-r.width/e)/2,oy=(v.videoHeight-r.height/e)/2,my=b.height*.62;
  const x=Math.max(0,ox+(b.left-r.left)/e),y=Math.max(0,oy+(b.top-my-r.top)/e);
  return [x,y,Math.min(v.videoWidth-x,b.width/e),Math.min(v.videoHeight-y,(b.height+2*my)/e)];
}
function acepta(p,vivo){enJa=!!p.ja;leidoJa=p.ja?p.nombre:'';webJa=[];Lector.olvidaJa();cuadro=vivo&&Orden.modo!=='jugar'&&navigator.onLine&&p.sitio?foto1(p):null;previa=p.id;sinPrevia=0;ultimas=[p.id,...Lector.buscar(p.leido,peso).filter(x=>x!==p.id)].slice(0,8);activo=false;if(navigator.vibrate)navigator.vibrate(40);$('banda').classList.add('ve');setTimeout(()=>$('banda').classList.remove('ve'),500);const fs=C[p.id][3],E=fs.some(f=>f[1]&&Lector.norm(f[1])===p.nombre),I=fs.some(f=>Lector.norm(f[0])===p.nombre);ir(p.id,'camara',p.ja?'ja':E&&!I?'es':I&&!E?'en':'')}
// Japonés: entra solo cuando el lector normal no reconoce nada, y se queda mientras sigas mostrando cartas japonesas
let enJa=false,leidoJa='',webJa=[],webT=0;
async function japon(r){
  let p=r.mejor;if(p&&Lector.probable(p))return p;
  if(r.fijo&&navigator.onLine&&Date.now()-webT>1200&&!webJa.some(x=>Lector.mismaJa(x,r.fijo,.85))){webT=Date.now();webJa.push(r.fijo);if(webJa.length>6)webJa.shift();
    try{const w=await Lector.enLineaJa(r.fijo,n=>porNombre.get(n));if(w&&Lector.probable(w)){Lector.sumaJa(w.impreso,w.id);const g=LS.get('jaNom',[]);if(!g.some(x=>x[0]===w.impreso)){g.push([w.impreso,C[w.id][3][0][0]]);LS.set('jaNom',g.slice(-600))}return w}}catch(e){}}
  return p;
}
async function bucle(){
  corriendo=true;
  try{
    di('Preparando el lector…');await Lector.preparar();
    const CICLO=[[false,false],[false,true],[true,false],[false,false],[true,true]],JCIC=[[false,false],[false,true],[false,false],[true,false]];
    while(activo&&flujo){
      if(v.videoWidth){
        if(previa==null)di(sinVer>25?'¿No la reconoce? Acerca más el nombre, evita el reflejo o búscala abajo':'Pon el nombre de la carta dentro de la franja dorada');
        const ja=enJa?gir%3!==2:previa==null&&sinVer>=5&&gir%2===1,ci=ja?JCIC[(gir>>1)%4]:CICLO[gir%5];gir++;
        if(ja&&!Lector.listoJa){di('Probando en japonés…');await Lector.prepararJa();for(const [t,n] of LS.get('jaNom',[])){const i=porNombre.get(n);if(i!=null)Lector.sumaJa(t,i)}}
        const r=await Lector.leer(v,...zona(),...ci,ja);
        if(!activo)break;let p=ja&&previa==null?await japon(r):r.mejor;if(!activo)break;
        // la carta recién vista no se vuelve a abrir mientras siga delante de la cámara
        if(previa!=null){const misma=ja?p&&(p.id===previa||p.j&&p.j.id===previa)||r.texto.split(' | ').some(x=>Lector.mismaJa(leidoJa,x,.5)):p&&p.id===previa&&p.s>.6;
          if(misma){sinPrevia=0;p=null;sinVer=0;di('Pon la siguiente carta')}else if(enJa&&!ja){if(!(p&&Lector.probable(p)))p=null}else{if(ja)p=null;if(++sinPrevia>(enJa?5:3)){previa=null;Lector.olvidaJa()}}}
        if(p&&Lector.probable(p)){
          if(Lector.seguro(p)||(voto&&voto.id===p.id)){acepta(p,true);break}
          voto=p;
        }else{if(gir%6===0)voto=null;sinVer++}
      }
      await new Promise(f=>setTimeout(f,60));
    }
  }catch(e){di('El lector no pudo partir. Busca la carta por nombre.');console.error(e)}
  corriendo=false;if(activo&&flujo&&actual==null)setTimeout(seguir,800);
}
$('bfoto').onclick=()=>$('foto').click();
$('foto').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;pausar();
  try{const u=URL.createObjectURL(f),im=new Image();im.src=u;await im.decode();URL.revokeObjectURL(u);di('Leyendo la foto…');
    const p=await Lector.foto(im,im.naturalWidth,im.naturalHeight);
    if(p&&Lector.probable(p)){acepta(p);return}
    if(p){vista(true);lista('No estoy seguro. ¿Es alguna de estas?',Lector.buscar(p.leido,peso))}else{alerta()}
  }catch(x){alerta()}
};
function alerta(){di('No pude leer el nombre en esa foto. Prueba con una más cerca y derecha.');setTimeout(seguir,2600)}
// iOS vuelve a pedir permiso cada vez que se abre la cámara de nuevo. Por eso ahí no se suelta al salir: el sistema
// la pausa solo y al volver se retoma. En otros teléfonos sí se apaga, para no dejarla ocupada.
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
document.addEventListener('visibilitychange',async()=>{
  if(!document.hidden&&(!$('ficha').hidden||Mesa.abierta))despierta(true);
  if(document.hidden){activo=false;if(!IOS)apagar();return}
  const t=flujo&&flujo.getVideoTracks()[0];
  if(t&&t.readyState==='live'){
    v.play().catch(()=>{});
    for(let i=0;i<20&&t.muted;i++)await new Promise(f=>setTimeout(f,100));
    if(t.muted||t.readyState!=='live')apagar();
  }else apagar();
  seguir();
});

// ---------- partida ----------
(async()=>{
  if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r));
  try{await cargar()}catch(e){console.error(e);di('No pude cargar las cartas. Ábrela una vez con internet.');return}
  Mesa.arma();Orden.arranca();$('bnueva').onclick=()=>location.reload();if(Mesa.viva&&Orden.modo==='jugar')di('Tienes una partida abierta en el contador');
  if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
    const S=navigator.serviceWorker,habia=!!S.controller;let R=null,ut=Date.now();S.register('sw.js').then(r=>R=r).catch(()=>{});
    S.addEventListener('controllerchange',()=>{if(habia)$('nueva').hidden=false});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden&&R&&Date.now()-ut>36e5){ut=Date.now();R.update().catch(()=>{})}});
  }
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  setTimeout(()=>actualizar(false).catch(()=>{}),6000);
})();
