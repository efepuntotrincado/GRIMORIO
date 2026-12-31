// Contador de mesa para Commander: vidas, daño de comandante, veneno, impuesto, monarca y dados. Queda guardado aunque cierres la app.
const Mesa=(()=>{
  const COLS=['#5b1420','#14406e','#3d5a1e','#5a3d7a','#7a4a12','#1f5f5c'];
  let S=LS.get('mesa',null),H=[],det=null,delta={},menu=false;
  const E=()=>$('mesa'),nueva=(n,ini)=>({n,ini,mon:-1,J:Array.from({length:n},(_,i)=>({nom:i?'Rival '+i:'Yo',v:ini,cd:Array(n).fill(0),ven:0,imp:0}))});
  const sano=s=>s&&Array.isArray(s.J)&&s.J.length===s.n&&s.n>=2&&s.n<=6&&s.J.every(j=>typeof j.v==='number'&&Array.isArray(j.cd));
  if(!sano(S))S=null;
  const guarda=()=>LS.set('mesa',S),marca=()=>{H.push(JSON.stringify(S));if(H.length>60)H.shift()};
  const fuera=j=>j.v<=0?'Sin vidas':j.cd.some(x=>x>=21)?'21 de comandante':j.ven>=10?'Veneno':'';
  function cambia(i,d){const x=delta[i];if(!x)marca();S.J[i].v+=d;clearTimeout(x&&x.t);delta[i]={d:(x?x.d:0)+d,t:setTimeout(()=>{delete delta[i];pone(i)},1600)};guarda();pone(i);const b=E().querySelector('[data-a=des]');if(b)b.disabled=false}
  const vida=i=>{const d=delta[i];return S.J[i].v+(d&&d.d?`<i>${d.d>0?'+':''}${d.d}</i>`:'')};
  const extra=i=>{const j=S.J[i],f=fuera(j),c=S.J.map((o,k)=>k!==i&&j.cd[k]?`<span style="--p:${COLS[k]}">${j.cd[k]}</span>`:'').join('');
    return (f?`<b>${f}</b>`:'')+(c?`<span class="cds">Cmdte ${c}</span>`:'')+(j.ven?`<span>Veneno ${j.ven}</span>`:'')+(j.imp?`<span>Impuesto +${j.imp}</span>`:'')};
  // solo cambia los números: los botones no se tocan mientras tienes el dedo encima
  function pone(i){const p=E().querySelector(`[data-j="${i}"]`);if(!p)return;p.querySelector('.jv').innerHTML=vida(i);p.querySelector('.jx').innerHTML=extra(i);p.classList.toggle('muerto',!!fuera(S.J[i]))}
  const panel=(j,i,v)=>`<div class="jg${v?' vuelta':''}${fuera(j)?' muerto':''}" style="background:${COLS[i]}" data-j="${i}">
      <button class="me" data-v="-1" aria-label="${esc(j.nom)}: menos una vida">−</button><button class="ma" data-v="1" aria-label="${esc(j.nom)}: más una vida">+</button>
      <button class="jn" data-det="${i}">${esc(j.nom)}${S.mon===i?' · monarca':''}</button><div class="jv" aria-live="polite">${vida(i)}</div><div class="jx">${extra(i)}</div></div>`;
  const paso=(t,k,v,ex='')=>`<div class="ps"><span>${t}</span><button data-p="${k}" data-d="-1" aria-label="Menos">−</button><b>${v}</b><button data-p="${k}" data-d="1" aria-label="Más">+</button>${ex}</div>`;
  function pinta(){
    if(E().hidden)return;
    // el orden en pantalla: los rivales arriba (dados vuelta), tú abajo a la izquierda
    const orden=S.n===2?[1,0]:S.n===3?[1,2,0]:S.n===4?[1,2,0,3]:S.n===5?[1,2,3,4,0]:[1,2,3,4,0,5];
    E().innerHTML=`<div class="jgs n${S.n}">${orden.map((i,k)=>panel(S.J[i],i,S.n>2?k<2:k===0)).join('')}</div>
      <div class="mb"><button data-a="cerrar">Leer carta</button><button data-a="des"${H.length?'':' disabled'}>Deshacer</button><button data-a="dado">Dados</button><button data-a="menu">Partida</button></div>`;
    if(det!=null)detalle();else if(menu)opciones();
  }
  function hoja(h){let d=E().querySelector('.md');if(!d){d=document.createElement('div');d.className='md';E().append(d)}d.innerHTML=h}
  function detalle(){const j=S.J[det];hoja(`<label class="pido">Nombre <input id="mnom" maxlength="14" value="${esc(j.nom)}"></label>
      <h2>Daño de comandante que ha recibido</h2>${S.J.map((o,k)=>k===det?'':paso('De '+esc(o.nom),'cd'+k,j.cd[k])).join('')}
      <h2>Otros</h2>${paso('Veneno','ven',j.ven)}${paso('Impuesto de comandante','imp',j.imp)}
      <button class="btn2 an" data-a="mon">${S.mon===det?'Quitar monarca':'Es el monarca'}</button><button class="btn an" data-a="listo">Listo</button><p class="nota">El daño de comandante también baja las vidas.</p>`);
    $('mnom').onchange=e=>{j.nom=e.target.value.trim()||j.nom;guarda()}}
  let elN=4,elV=40,res='';
  function opciones(){hoja(menu==='dado'?`<h2>Dados</h2><p class="res" role="status">${res||'Elige uno'}</p><div class="mon">${[['d20','D20'],['d6','D6'],['moneda','Moneda'],['parte','¿Quién parte?']].map(x=>`<button data-r="${x[0]}">${x[1]}</button>`).join('')}</div><button class="btn an" data-a="listo">Listo</button>`:
      `<h2>Nueva partida</h2><p class="nota">Jugadores</p><div class="sg">${[2,3,4,5,6].map(n=>`<button data-n="${n}" aria-pressed="${n===elN}">${n}</button>`).join('')}</div><p class="nota">Vidas</p><div class="sg">${[20,25,30,40].map(n=>`<button data-vi="${n}" aria-pressed="${n===elV}">${n}</button>`).join('')}</div><button class="btn an" data-a="nueva">Empezar de nuevo</button><button class="btn2 an" data-a="listo">Seguir con esta</button>`)}
  function abre(){if(!S){S=nueva(4,40);guarda()}elN=S.n;elV=S.ini;det=null;menu=false;E().hidden=false;pausar();pinta();despierta(true)}
  function cierra(){E().hidden=true;det=null;menu=false;despierta(false);seguir()}
  let ht=null,largo=false;
  const suelta=()=>{clearInterval(ht);ht=null};
  document.addEventListener('visibilitychange',suelta);
  const arma=()=>{
    E().addEventListener('pointerdown',e=>{const b=e.target.closest('[data-v]');if(!b)return;largo=false;const i=+b.closest('[data-j]').dataset.j,d=+b.dataset.v;suelta();ht=setInterval(()=>{largo=true;cambia(i,d*10);if(navigator.vibrate)navigator.vibrate(15)},550)});
    for(const x of['pointerup','pointercancel'])addEventListener(x,suelta);
    E().addEventListener('contextmenu',e=>e.preventDefault());
    E().onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.v){if(!largo)cambia(+b.closest('[data-j]').dataset.j,+d.v);largo=false}
      else if(d.det!=null){det=+d.det;menu=false;pinta()}
      else if(d.p){const j=S.J[det],q=+d.d;marca();if(d.p.startsWith('cd')){const k=+d.p.slice(2);if(j.cd[k]+q>=0){j.cd[k]+=q;j.v-=q}}else if(d.p==='ven')j.ven=Math.max(0,j.ven+q);else j.imp=Math.max(0,j.imp+q*2);guarda();pinta()}
      else if(d.n){elN=+d.n;opciones()}else if(d.vi){elV=+d.vi;opciones()}
      else if(d.r){const r=n=>1+crypto.getRandomValues(new Uint32Array(1))[0]%n;res=d.r==='d20'?'D20: '+r(20):d.r==='d6'?'D6: '+r(6):d.r==='moneda'?(r(2)===1?'Cara':'Sello'):'Parte '+S.J[r(S.n)-1].nom;opciones()}
      else if(d.a==='cerrar')cierra();
      else if(d.a==='des'){if(H.length){S=JSON.parse(H.pop());for(const k in delta){clearTimeout(delta[k].t);delete delta[k]}guarda();pinta()}}
      else if(d.a==='dado'){menu='dado';det=null;res='';pinta()}
      else if(d.a==='menu'){menu='menu';det=null;pinta()}
      else if(d.a==='mon'){marca();S.mon=S.mon===det?-1:det;guarda();pinta()}
      else if(d.a==='nueva'){marca();const noms=S.J.map(j=>j.nom);S=nueva(elN,elV);S.J.forEach((j,i)=>{if(noms[i])j.nom=noms[i]});menu=false;guarda();pinta()}
      else if(d.a==='listo'){det=null;menu=false;pinta()}};
  };
  return {abre,cierra,arma,get abierta(){return !E().hidden},get viva(){return !!S&&S.J.some(j=>j.v!==S.ini)}};
})();
// Mantiene la pantalla encendida mientras lees una carta o llevas las vidas
let vigilia=null;async function despierta(si){try{if(si&&!vigilia&&navigator.wakeLock){vigilia=await navigator.wakeLock.request('screen');vigilia.addEventListener('release',()=>vigilia=null)}else if(!si&&vigilia){await vigilia.release();vigilia=null}}catch(e){}}
