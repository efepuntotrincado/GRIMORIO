// Filtros de búsqueda, mazos propios, cartas buscadas, aclaraciones y ajustes.
let MZ0={},COLM={},VER={};const MEJ=new Map();
const REN={'Multiverse Reforged':'Jace','Orzhov de vidas':'Vidas'}; // nombres viejos de los mazos
const parte=x=>{const m=x.match(/^(\d+) (.+)$/);return m?[m[2],+m[1]]:[x,1]};
function leerMazos(b){VER=b;MZ0={};for(const m in b)MZ0[m]=[b[m].cmd,...b[m].v.hoy.l.map(x=>parte(x)[0]).filter(n=>!BASICAS.has(n))];
  const p=LS.get('mazos',{});let ch=false;for(const v in REN)if(v in p){if(!(REN[v] in p))p[REN[v]]=p[v];delete p[v];ch=true}if(ch)LS.set('mazos',p)}
// cartas que hoy no están en el mazo, pero sí en una de sus versiones de bracket
function mejoras(){MEJ.clear();for(const m in VER){if(!MZ[m])continue;const h=new Set(MZ[m]);for(const b of ['3','4','5'])for(const x of (VER[m].v[b]||{l:[]}).l){const n=parte(x)[0];if(h.has(n)||BASICAS.has(n))continue;const a=MEJ.get(n)||[];if(!a.some(y=>y[0]===m))MEJ.set(n,a.concat([[m,b]]))}}}
const listaDe=(m,b)=>{const V=VER[m]&&VER[m].v[b];if(b==='hoy'&&(!V||LS.get('mazos',{})[m]))return MZ[m].map(n=>[n,1]);return [[VER[m].cmd,1],...V.l.map(parte)]};
const BASICAS=new Set(['Plains','Island','Swamp','Mountain','Forest','Wastes']);
const CIc=new Map();
function identidad(i){let r=CIc.get(C[i]);if(!r){r=[...new Set(C[i][3].map(f=>f[3].replace(/[^WUBRG]/g,'')+(f[5].replace(/\([^()]*\)/g,'').match(/\{[^}]+\}/g)||[]).join('').replace(/[^WUBRG]/g,'')).join(''))];CIc.set(C[i],r)}return r}
const cmc=m=>m?m.split(' ').reduce((a,x)=>a+(/^\d+$/.test(x)?+x:/^[XYZ]$/.test(x)?0:/^2[WUBRG]$/.test(x)?2:1),0):0;
function aplicarMazos(){const p=LS.get('mazos',{});MZ={...MZ0};for(const k in p){if(p[k])MZ[k]=p[k];else delete MZ[k]}}
function coloresMazos(){COLM={};for(const [k,l] of Object.entries(MZ)){const s=new Set();for(const n of l){const i=porNombre.get(n);if(i!=null)identidad(i).forEach(x=>s.add(x))}COLM[k]=[...s].join('')}}

// ---------- filtros ----------
const F0=()=>({c:'',t:[],mv:'',x:'',mias:false});let F=F0(),tope=60;const TX=[];
const activos=()=>(F.c?1:0)+F.t.length+(F.mv!==''?1:0)+(F.x?1:0)+(F.mias?1:0);
const TIPOS=['Criatura','Instantáneo','Conjuro','Artefacto','Encantamiento','Planeswalker','Tierra','Legendari'];
const textoN=i=>TX[i]&&TX[i][0]===C[i]?TX[i][1]:(TX[i]=[C[i],Lector.norm(C[i][3].map(f=>f[0]+' '+f[1]+' '+f[2]+' '+f[5]).join(' '))])[1];
function filtrar(q){
  const w=Lector.norm(q),xs=Lector.norm(F.x).split(' ').filter(Boolean),t=F.t.map(x=>x.toLowerCase()),R=[],mias=F.mias?Orden.nombres():null;
  for(let i=0;i<C.length;i++){const c=C[i],f=c[3][0];
    if(mias&&!mias.has(f[0]))continue;
    if(t.length){const ti=c[3].map(f=>f[2]).join(' ').toLowerCase();if(!t.every(x=>ti.includes(x)))continue}
    if(F.mv!==''){const v=cmc(f[3]);if(F.mv==='6'?v<6:F.mv==='1'?v>1:v!==+F.mv)continue;if(!f[3]&&/tierra/i.test(f[2]))continue}
    if(F.c){const ci=identidad(i);if(F.c==='C'?ci.length:!ci.every(x=>F.c.includes(x)))continue}
    if(w&&!c[3].some(f=>Lector.norm(f[0]).includes(w)||f[1]&&Lector.norm(f[1]).includes(w)))continue;
    if(xs.length){const s=textoN(i);if(!xs.every(x=>s.includes(x)))continue}
    R.push(i)}
  return R.sort((a,b)=>peso(b)-peso(a));
}
function enTexto(q){const w=Lector.norm(q);if(w.length<4)return[];const R=[];for(let i=0;i<C.length&&R.length<400;i++)if(textoN(i).includes(w))R.push(i);return R.sort((a,b)=>peso(b)-peso(a)).slice(0,30)}
function buscarLista(){
  const q=$('q').value.trim(),n=activos();$('bfil').classList.toggle('on',n>0);$('nfil').textContent=n||'';
  if(n){const R=filtrar(q);$('lista').innerHTML=`<h2>${R.length.toLocaleString('es-CL')} carta${R.length===1?'':'s'}</h2>${R.slice(0,tope).map(item).join('')||'<p>Ninguna carta cumple todo eso. Prueba quitando un filtro.</p>'}${R.length>tope?'<button class="btn2" data-mas="1" style="margin:14px 0">Ver más</button>':''}`;if(tope===60)$('lista').scrollTop=0;return}
  if(!q){Orden.inicio();return}
  const R=Lector.buscar(q,peso);lista('Resultados',R);
  if(R.length<4){const X=enTexto(q).filter(i=>!R.includes(i));if(X.length)$('lista').innerHTML=(R.length?$('lista').innerHTML:'')+`<h2>Lo mencionan en su texto</h2>${X.map(item).join('')}`}
}
function abreFiltros(){
  const P=(k,v,t,on)=>`<button data-f="${k}" data-x="${v}" aria-pressed="${on}">${t}</button>`;
  panel(`<h1>Filtros</h1><p class="nota">Que quepa en estos colores</p><div class="sg">${['W','U','B','R','G'].map(x=>P('c',x,`<span class="m m${x}">${x}</span>`,F.c.includes(x))).join('')}${P('c','C','Incoloro',F.c==='C')}</div>
    <p class="nota">Tipo</p><div class="sg li">${TIPOS.map(x=>P('t',x,x==='Legendari'?'Legendaria':x,F.t.includes(x))).join('')}</div>
    <p class="nota">Costo total</p><div class="sg">${[['1','0–1'],['2','2'],['3','3'],['4','4'],['5','5'],['6','6+']].map(x=>P('mv',x[0],x[1],F.mv===x[0])).join('')}</div>
    <label class="pido">Su texto dice <input id="fx" value="${esc(F.x)}" placeholder="roba una carta" autocapitalize="off"></label>
    <div class="sg li">${P('mias','1','Solo las que tengo',F.mias)}</div><div class="pies"><button class="btn2" data-f="nada">Limpiar</button><button class="btn" data-f="ver">Ver cartas</button></div>`,
    e=>{const b=e.target.closest('[data-f]');if(!b)return;const k=b.dataset.f,x=b.dataset.x;F.x=$('fx').value.trim();tope=60;
      if(k==='c')F.c=x==='C'?(F.c==='C'?'':'C'):F.c==='C'?x:F.c.includes(x)?F.c.replace(x,''):F.c+x;else if(k==='t')F.t=F.t.includes(x)?F.t.filter(y=>y!==x):[...F.t,x];else if(k==='mv')F.mv=F.mv===x?'':x;else if(k==='mias')F.mias=!F.mias;
      else if(k==='nada')F=F0();else{cierraPanel();vista(true);buscarLista();return}
      const s=$('panel').scrollTop;abreFiltros();$('panel').scrollTop=s});
  $('fx').onkeydown=e=>{if(e.key==='Enter'){F.x=$('fx').value.trim();cierraPanel();vista(true);buscarLista()}};
}
// ---------- panel genérico ----------
function panel(h,clic){const p=$('panel');p.innerHTML=h;p.onclick=clic;if(p.hidden){p.hidden=false;$('velo').hidden=false;p.scrollTop=0;pausar()}}
function cierraPanel(){$('panel').hidden=$('velo').hidden=true;seguir()}

// ---------- mazos ----------
const estadoDe=(n,m)=>{const X=Orden.copias(n);if(X.some(x=>x.m==='mazo'&&x.z===m))return'aqui';if(X.some(x=>x.m!=='mazo'))return'suelta';return X.length?'otro':'falta'};
const NEST={aqui:'Reales en el mazo',suelta:'Las tienes sueltas',otro:'En otro mazo',falta:'Te faltan'};let verE='';
const GR=[['Criaturas',/criatura/i],['Planeswalkers',/planeswalker/i],['Instantáneos',/instantáneo/i],['Conjuros',/conjuro/i],['Encantamientos',/encantamiento/i],['Artefactos',/artefacto/i],['Tierras',/tierra/i],['Otras',/./]];
let verB='hoy',verM='';const BRA={3:'Bracket 3, Clash: hasta 3 Game Changers, sin maná rápido ni combos de dos cartas.',4:'Bracket 4, High-Power: hasta 6 Game Changers y combos permitidos.',5:'Bracket 5, Unlimited: sin límites, para jugar cEDH.'};
function verMazo(m,e,b){
  if(!MZ[m])return inicioLista();if(m!==verM)verB='hoy';verM=m;if(b)verB=b;verE=e||'';const J=Orden.modo==='jugar',V0=VER[m]&&VER[m].v[verB],T=listaDe(m,verB),hoyS=new Set(MZ[m]),I=T.filter(x=>!BASICAS.has(x[0])).map(([n])=>[n,porNombre.get(n)]),bas=T.filter(x=>BASICAS.has(x[0])),cu={aqui:0,suelta:0,otro:0,falta:0},est={};
  for(const [n] of I){est[n]=estadoDe(n,m);cu[est[n]]++}
  const este=new Set(I.map(x=>x[0])),sale=verB==='hoy'?[]:MZ[m].filter(n=>!este.has(n)),entra=verB==='hoy'?[]:I.filter(([n])=>!hoyS.has(n));
  let h=`<h2>${esc(m)}</h2>`;
  if(VER[m])h+=`<div class="sg" role="group" aria-label="Versión">${[['hoy','Hoy'],['3','B3'],['4','B4'],['5','B5']].map(([k,t])=>`<button data-vb="${k}" data-mz="${esc(m)}" aria-pressed="${verB===k}">${t}</button>`).join('')}</div>`;
  if(BRA[verB])h+=`<p class="nota">${BRA[verB]}</p>`;
  if(V0&&V0.t&&!(verB==='hoy'&&LS.get('mazos',{})[m]))h+=V0.t.split('\n').map(x=>`<p class="plan">${esc(x)}</p>`).join('');
  if(V0&&V0.gc.length&&verB!=='hoy')h+=`<details class="mont"><summary>Game Changers · ${V0.gc.length}</summary><p class="nota">${esc(V0.gc.join(', '))}</p></details>`;
  const bt=(k,t)=>`<button data-e="${k}" data-mz="${esc(m)}" aria-pressed="${verE===k}">${t}</button>`;
  h+='<div class="sg li">'+(verB!=='hoy'?bt('entra',`Entran: ${entra.length}`)+bt('sale',`Salen: ${sale.length}`):'')+(J?'':Object.entries(NEST).map(([k,t])=>bt(k,`${t}: ${cu[k]}`)).join(''))+'</div>';
  const V=verE==='sale'?sale.map(n=>[n,porNombre.get(n)]):verE==='entra'?entra:I.filter(([n])=>!verE||est[n]===verE),ya=new Set();
  for(const [g,rx] of GR){const X=V.filter(([n,i])=>i!=null&&!ya.has(n)&&rx.test(C[i][3][0][2]));X.forEach(x=>ya.add(x[0]));if(X.length)h+=`<h2>${g} · ${X.length}</h2>`+X.map(x=>x[1]).sort((a,b)=>cmc(C[a][3][0][3])-cmc(C[b][3][0][3])||nom(C[a]).localeCompare(nom(C[b]),'es')).map(item).join('')}
  const sin=V.filter(x=>x[1]==null);if(sin.length)h+=`<h2>No las conozco</h2><p>${esc(sin.map(x=>x[0]).join(', '))}</p>`;
  if(bas.length&&!verE)h+=`<h2>Básicas · ${bas.reduce((a,x)=>a+x[1],0)}</h2><p>${bas.map(([n,q])=>q+' '+esc(nom(C[porNombre.get(n)]||[0,0,0,[[n]]]))).join(', ')}</p>`;
  h+=`<div class="mazos" style="margin-top:18px">${!J&&cu.falta?`<button class="btn2" data-mzf="${esc(m)}">Pasar las ${cu.falta} que faltan a Buscadas</button>`:''}<button class="btn2" data-mzc="${esc(m)}">Copiar lista</button>${verB==='hoy'?`<button class="btn2" data-mze="${esc(m)}">Editar</button>`:`<button class="btn2" data-mza="${esc(m)}">Ya lo armé así</button>`}</div>`;
  $('lista').innerHTML=h;$('lista').scrollTop=0;
}
function leerLista(t){const ok=[],mal=[];for(let l of t.split('\n')){l=l.trim();if(!l||/^(commander|comandante|deck|mazo|sideboard|companion|about|name\b.*|\/\/.*|#.*)$/i.test(l))continue;
    let n=l.replace(/^\d+\s*[xX]?\s+/,'').replace(/\s+\*[A-Z]+\*.*$/,'').replace(/\s+\([A-Za-z0-9]{2,6}\)(\s+\S+)?.*$/,'').split(/\s+\/\/?\s+/)[0].trim();const i=porNombre.get(n)??Lector.exacto(n);
    if(i!=null)ok.push(C[i][3][0][0]);else mal.push(n)}return{ok:[...new Set(ok)].filter(n=>!BASICAS.has(n)),mal}}
function editaMazo(m){
  const propio=LS.get('mazos',{}),base=!!MZ0[m];
  panel(`<h1>${m?'Editar mazo':'Nuevo mazo'}</h1><label class="pido">Nombre <input id="enom" maxlength="30" value="${esc(m||'')}" placeholder="Orzhov nuevo"></label><p class="nota">Una carta por línea, en español o inglés. Puedes pegar la lista de Moxfield, Arena o ManaBox.</p><textarea id="etxt" rows="11" spellcheck="false" autocapitalize="off">${esc((MZ[m]||[]).join('\n'))}</textarea><p id="emal" class="ver" role="status"></p><div class="pies">${m?'<button class="btn2" data-k="bor">Borrar mazo</button>':'<button class="btn2" data-k="no">Cancelar</button>'}<button class="btn" data-k="ok">Guardar</button></div>`,e=>{const k=e.target.dataset.k;if(!k)return;
    if(k==='no')return cierraPanel();
    if(k==='bor'){if(e.target.dataset.seguro){if(base)propio[m]=null;else delete propio[m];LS.set('mazos',propio);aplicarMazos();indexarMazos();cierraPanel();vista(true);inicioLista()}else{e.target.dataset.seguro=1;e.target.textContent='Toca de nuevo para borrar'}return}
    const n=$('enom').value.trim(),r=leerLista($('etxt').value);if(!n){$('emal').textContent='Ponle un nombre.';return}if(!r.ok.length){$('emal').textContent='No reconocí ninguna carta de la lista.';return}
    if(r.mal.length&&!e.target.dataset.igual){$('emal').textContent=`No conozco ${r.mal.length}: ${r.mal.slice(0,6).join(', ')}${r.mal.length>6?'…':''}. Corrígelas o guarda sin ellas.`;e.target.dataset.igual=1;e.target.textContent='Guardar sin ellas';return}
    if(n!==m&&MZ[n]){$('emal').textContent='Ya tienes un mazo con ese nombre.';return}
    if(m&&m!==n){if(base)propio[m]=null;else delete propio[m];Orden.renombra(m,n)}propio[n]=r.ok;LS.set('mazos',propio);aplicarMazos();indexarMazos();cierraPanel();vista(true);verMazo(n)});
}
// ---------- buscadas ----------
const Quiero={L:LS.get('quiero',[]),tiene(n){return this.L.includes(n)},pon(n){if(!this.tiene(n))this.L.push(n);LS.set('quiero',this.L)},saca(n){this.L=this.L.filter(x=>x!==n);LS.set('quiero',this.L)}};
function inicioLista(){
  const J=Orden.modo==='jugar',rec=LS.get('rec',[]).map(n=>porNombre.get(n)).filter(x=>x!=null);let h='';
  if(Orden.modo==='comprar'){h+=`<h2>Buscadas · ${Quiero.L.length}</h2>`;const Q=Quiero.L.map(n=>porNombre.get(n)).filter(x=>x!=null);h+=Q.length?Q.slice(0,80).map(item).join('')+'<div class="mazos"><button class="btn2" data-qc="1">Copiar para mandar</button><button class="btn2" data-qb="1">Vaciar</button></div>':'<p>Cuando veas una carta que quieras, toca «Agregar a Buscadas». Si después la escaneas en una feria, te aviso.</p>'}
  h+=`<h2>Mis mazos</h2><div class="mazos">${Object.keys(MZ).map(m=>`<button class="btn2" data-m="${esc(m)}">${esc(m)}</button>`).join('')}<button class="btn2" data-mze="">+ Nuevo</button></div>`;
  if(rec.length)h+=`<h2>Últimas cartas</h2>${rec.map(item).join('')}`;
  const z=LS.get('letra',1);
  h+=`<h2>Ajustes</h2><div class="ps"><span>Tamaño de letra al leer</span><button data-le="-1" aria-label="Más chica">A−</button><b>${Math.round(z*100)} %</b><button data-le="1" aria-label="Más grande">A+</button></div>
    <button class="btn2" id="bact" style="margin-top:12px">Bajar textos oficiales nuevos</button><p class="nota" style="margin:12px 0">Grimorio ${VERSION} · ${C.length.toLocaleString('es-CL')} cartas</p>`;
  $('lista').innerHTML=h;
  $('bact').onclick=async()=>{const b=$('bact');b.disabled=true;b.textContent='Actualizando…';try{const n=await actualizar(true);b.textContent=n<0?'Sin internet':`Listo: ${n.toLocaleString('es-CL')} cartas`}catch(e){b.textContent='No se pudo. Toca para reintentar'}b.disabled=false};
}
const letra=()=>document.documentElement.style.setProperty('--z',LS.get('letra',1));letra();
async function copiar(t,b,ok){try{await navigator.clipboard.writeText(t);b.textContent=ok||'Copiada'}catch(e){b.textContent='No se pudo copiar'}}
function clicExtra(e){
  const b=e.target.closest('button');if(!b)return false;const d=b.dataset;
  if(d.mas){tope+=120;const s=$('lista').scrollTop;buscarLista();$('lista').scrollTop=s}
  else if(d.m!=null){verM='';verMazo(d.m)}
  else if(d.vb)verMazo(d.mz,'',d.vb);
  else if(d.e){const s=$('lista').scrollTop;verMazo(d.mz,verE===d.e?'':d.e);$('lista').scrollTop=s}
  else if(d.mza){if(d.seguro){const p=LS.get('mazos',{});p[d.mza]=listaDe(d.mza,verB).map(x=>x[0]).filter(n=>!BASICAS.has(n));LS.set('mazos',p);aplicarMazos();indexarMazos();verMazo(d.mza,'','hoy')}else{b.dataset.seguro=1;b.textContent='Toca de nuevo: esta pasa a ser la de hoy'}}
  else if(d.mze!=null)editaMazo(d.mze||undefined);
  else if(d.mzc)copiar(listaDe(d.mzc,verB).map(([n,q])=>q+' '+n).join('\n'),b);
  else if(d.mzf){const X=listaDe(d.mzf,verB).map(x=>x[0]).filter(n=>!BASICAS.has(n)&&estadoDe(n,d.mzf)==='falta');X.forEach(n=>Quiero.pon(n));b.textContent=`Listo: ${X.length} en Buscadas`;b.disabled=true}
  else if(d.qc)copiar('Hola, busco estas cartas de Magic:\n'+Quiero.L.map(n=>{const i=porNombre.get(n),es=i!=null&&C[i][3][0][1];return '- '+n+(es?` (${es})`:'')}).join('\n'),b,'Copiada: pégala en WhatsApp');
  else if(d.qb){if(d.seguro){Quiero.L=[];LS.set('quiero',[]);inicioLista()}else{b.dataset.seguro=1;b.textContent='Toca de nuevo para vaciar'}}
  else if(d.le){LS.set('letra',Math.min(1.45,Math.max(.85,+(LS.get('letra',1)+.15*d.le).toFixed(2))));letra();inicioLista();$('lista').scrollTop=1e6}
  else return false;return true;
}
// ---------- aclaraciones oficiales ----------
async function aclara(i,caja){
  const n=C[i][3][0][0];caja.innerHTML='<p>Buscando…</p>';
  try{const r=await fetch('https://api.scryfall.com/cards/named?exact='+encodeURIComponent(n),{headers:{Accept:'application/json'}});const j=await r.json();const k=(await (await fetch(j.rulings_uri,{headers:{Accept:'application/json'}})).json()).data||[];
    if(!k.length){caja.innerHTML='<p>Esta carta no tiene aclaraciones.</p>';return}
    caja.innerHTML=k.slice(0,14).map(x=>`<p class="ac">${con(x.comment)}</p>`).join('')+'<button class="btn2" type="button">Traducir</button><p class="nota">Vienen en inglés. La traducción es automática: puede fallar en los detalles.</p>';
    caja.querySelector('button').onclick=async e=>{const b=e.target;b.disabled=true;b.textContent='Traduciendo…';let mal=0;const P=[...caja.querySelectorAll('.ac')];for(let q=0;q<P.length;q++){try{const o=[];for(const s of (k[q].comment.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g)||[k[q].comment]).reduce((a,s)=>{if(a.length&&(a[a.length-1]+s).length<460)a[a.length-1]+=s;else a.push(s);return a},[]))o.push(await maquina(s.trim()));P[q].innerHTML=con(o.join(' '))}catch(e){mal++}}b.textContent=mal?`${mal} quedaron en inglés`:'Traducidas'}
  }catch(e){caja.innerHTML='<p>Necesita internet.</p>'}
}
