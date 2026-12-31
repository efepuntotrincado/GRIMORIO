// Modos Comprar y Ordenar. En Jugar nada de esto aparece.
const MONT={buena:['Buena','Joyas y cartas muy jugadas. Primeras páginas de la carpeta.'],util:['Útil','Sirven para tus mazos. Al medio, por color.'],vender:['Vender','Tienen precio y no las usas. Últimas páginas.'],challa:['Challa','A la otra caja.'],mazo:['En un mazo','Cartones reales que ya están armados en un mazo.'],previa:['Por ordenar','Copias que ya conocía. Escanéalas o tócalas para darles su lugar.']};
const Orden=(()=>{
  let modo=LS.get('modo','jugar'),L=LS.get('orden',[]).map(x=>REN[x.z]?{...x,z:REN[x.z]}:x),PR=LS.get('precios',{}),pend=null,origen='camara',info=null,ed=null,ult=null,vez=0,cualMazo=false,idioma='',rapido=null,IX=null,sel=0,gest=false,primeras=[];const abiertos=new Set();
  if(!['jugar','comprar','ordenar'].includes(modo))modo='jugar';
  const guarda=()=>{IX=null;if(!LS.set('orden',L)){const p=$('hecho');p.innerHTML='<span>No queda espacio en el teléfono: guarda un respaldo ahora.</span>';p.hidden=false}};
  const indice=()=>{if(!IX){IX=new Map();for(const x of L){const a=IX.get(x.n);a?a.push(x):IX.set(x.n,[x])}}return IX};
  const copias=n=>indice().get(n)||[],nombres=()=>indice();
  const lugar=x=>x.z||MONT[x.m][0];
  const grupos=n=>{const g=new Map();for(const x of copias(n)){const k=[x.m,x.z||'',x.e,x.l].join('|');g.has(k)?g.get(k).push(x):g.set(k,[x])}return[...g.values()]};
  const hoy=()=>new Date().toLocaleDateString('es-CL');
  const cambio=n=>LS.set('sinresp',Math.max(0,LS.get('sinresp',0)+n));
  const usd=x=>'US$'+x.toFixed(2).replace('.',',');
  const clp=x=>{const v=x*dolar(),r=v<1000?10:v<20000?50:500;return '$'+(Math.max(r,Math.round(v/r)*r)).toLocaleString('es-CL')};
  const dolar=()=>LS.get('dolar',{v:1022}).v;
  async function verDolar(){const d=LS.get('dolar',{t:0});if(Date.now()-(d.t||0)<864e5)return;
    try{const j=await (await fetch('https://mindicador.cl/api/dolar')).json(),v=+j.serie[0].valor;if(v>300&&v<5000)LS.set('dolar',{v,t:Date.now(),f:j.serie[0].fecha.slice(0,10)})}catch(e){}}
  // ---- precios por edición (Scryfall / TCGplayer) ----
  async function precios(n,forzar){
    const g=PR[n];if(!forzar&&g&&(Date.now()-g.t<864e5*2||!navigator.onLine))return g;
    if(!navigator.onLine)return null;
    let u='https://api.scryfall.com/cards/search?unique=prints&order=released&q='+encodeURIComponent(`!"${n}" game:paper`),E=[],rk=null;
    for(let p=0;u&&p<2;p++){const r=await fetch(u,{headers:{Accept:'application/json'}});if(r.status===404)break;if(!r.ok)throw Error('red');const j=await r.json();
      for(const c of j.data||[]){if(c.name.split(' // ')[0]!==n)continue;if(rk==null&&c.edhrec_rank)rk=c.edhrec_rank;const q=c.prices||{};E.push([c.set.toUpperCase(),c.collector_number,c.set_name,(c.released_at||'').slice(0,4),+q.usd||0,+(q.usd_foil||q.usd_etched)||0])}
      u=j.has_more?j.next_page:null}
    const o={t:Date.now(),rk,E};PR[n]=o;const k=Object.keys(PR);if(k.length>400)k.sort((a,b)=>PR[a].t-PR[b].t).slice(0,100).forEach(x=>delete PR[x]);LS.set('precios',PR);return o;
  }
  const rango=o=>{const p=o.E.map(e=>e[4]||e[5]).filter(Boolean).sort((a,b)=>a-b);return p.length?{min:p[0],max:p[p.length-1],n:p.length}:null};
  const refe=()=>{if(!info)return null;if(ed!=null){const e=info.E[ed.i];return ed.foil?e[5]:e[4]||e[5]||null}const r=rango(info);return r?r.min:null};
  // ---- sugerencia ----
  function sugiere(i){
    const c=C[i],m=(enMazo.get(i)||[]),p=refe(),r=info&&rango(info),rk=info&&info.rk,ci=[...identidad(i)],ya=copias(c[3][0][0]).filter(x=>x.m==='buena'||x.m==='util'||x.m==='mazo').length;
    const cal=Object.keys(MZ).filter(k=>ci.every(x=>(COLM[k]||'').includes(x))),ti=c[3][0][2].toLowerCase();
    if(/tierra básica/.test(ti))return['challa','Tierra básica: guárdalas aparte.'];
    if(info&&ed==null&&r&&r.min<3&&r.max>=10)return[m.length?'util':rk&&rk<=1500?'buena':null,`Ojo: según la edición va de ${clp(r.min)} a ${clp(r.max)}. Elige la tuya abajo.`];
    if(ya>=Math.max(2,m.length)&&!gest)return[p>=1?'vender':'challa',`Ya guardaste ${ya}. Esta te sobra${p?`: vale cerca de ${clp(p)}`:''}.`];
    if(rk&&rk<=1500)return['buena','Es de las más jugadas en Commander.'+(m.length?` Está en tu lista de ${m[0]}.`:'')];
    if(m.length)return['util',`Está en tu lista de ${m.join(', ')}.`];
    const mj=MEJ.get(c[3][0][0]);if(mj)return['util',`Entra en tu ${mj.map(x=>`${x[0]} de bracket ${x[1]}`).join(' y ')}.`];
    if(p>=3)return['vender',`Vale cerca de ${clp(p)} y no está en tus mazos.`];
    if(/enano/.test(ti)&&cal.includes('Thorin'))return['util','Es un Enano: reserva para el Thorin.'];
    if(/elfo/.test(ti)&&cal.includes('Thranduil'))return['util','Es un Elfo: reserva para el Thranduil.'];
    if(rk&&rk<=4500&&cal.length)return['util',`Se juega bastante y calza por color en ${cal[0]}.`];
    if(!info)return[null,'Sin internet no veo el precio. Si dudas, déjala en Vender y revísala después.'];
    return['challa',`Vale poco${p?` (${clp(p)})`:''} y no calza en tus mazos.`];
  }
  // ---- hoja ----
  const H=()=>$('hoja');
  function edHTML(){
    if(!info||!info.E.length)return '';
    return `<details id="eds"${info.E.length<=4||modo==='comprar'?' open':''}><summary>Elige tu edición (${info.E.length})</summary><p class="nota">El código sale abajo a la izquierda en la carta.</p>${info.E.map((e,i)=>[e,i]).sort((a,b)=>primeras.includes(b[1])-primeras.includes(a[1])||a[1]-b[1]).map(([e,i])=>`<div class="ed"><span><b>${esc(e[0])} ${esc(e[1])}</b><small>${esc(e[2])} · ${e[3]}</small></span>${[0,1].map(f=>e[4+f]?`<button data-ed="${i}" data-f="${f}" class="${ed&&ed.i===i&&ed.foil===!!f?'si':''}">${clp(e[4+f])}${f?'<small>foil</small>':''}</button>`:'').join('')||'<small>sin precio</small>'}</div>`).join('')}</details>`;
  }
  function veredicto(v){
    const p=refe();if(!v||!p)return '';const r=p*dolar(),x=v/r;
    if(ed==null){const g=rango(info);if(g&&g.max>g.min*1.6)return 'Primero elige la edición abajo: los precios cambian mucho.'}
    if(r<500&&v<=500)return 'Bien: es una carta barata.';
    return x<=.8?`Buen precio: ${Math.round((1-x)*100)} % bajo la referencia.`:x<=1.15?'Precio justo.':x<=1.5?`Algo cara: ${Math.round((x-1)*100)} % sobre la referencia.`:`Cara: ${x.toFixed(1).replace('.',',')} veces la referencia.`;
  }
  let pide='',leyo='';
  const mazosHTML=(m,s)=>`<p class="ver">¿En cuál?</p><div class="mon">${[...(m||[]),...Object.keys(MZ).filter(k=>!(m||[]).includes(k)),'Otro'].map(k=>`<button data-z="${esc(k)}" class="${s===k?'si':''}">${esc(k)}</button>`).join('')}</div>`;
  function pinta(){
    const i=pend,c=C[i],n=c[3][0][0],m=enMazo.get(i),t=L.filter(x=>x.n===n),p=refe(),r=info&&rango(info),d=LS.get('dolar',{});
    const abierto=$('eds')?$('eds').open:null;
    let h=`<h1>${esc(nom(c))}</h1>${c[3][0][1]?`<p class="en">${esc(n)}</p>`:''}`;
    if(Quiero.tiene(n))h+='<p class="av si">La andas buscando.</p>';
    h+=info===null?'<p class="pre"><span>Buscando precio…</span></p>':!info?'<p class="pre"><span>Sin precio: falta internet</span></p>':!r?'<p class="pre"><span>Sin precio publicado</span></p>':`<p class="pre"><b>${ed==null&&r.n>1?'Desde ':''}${clp(p)}</b><span>${usd(p)}${ed==null&&r.max>r.min?` · hasta ${clp(r.max)} según edición`:''}</span></p>`;
    if(leyo)h+=`<p class="nota">${esc(leyo)}</p>`;
    if(modo==='comprar'){
      h+=`<label class="pido">Me piden $<input id="pide" inputmode="numeric" value="${esc(pide)}" placeholder="2.000"></label><p id="ver" class="ver" role="status">${veredicto(+pide.replace(/\D/g,''))}</p>`;
      if(m)h+=`<p class="av">Está en tu lista de ${esc(m.join(', '))}.</p>`;else if(MEJ.has(n))h+=`<p class="av">Entra en tu ${esc(MEJ.get(n).map(x=>`${x[0]} de bracket ${x[1]}`).join(' y '))}.</p>`;
      if(t.length)h+=`<p class="av">Ya tienes ${t.length}: ${esc([...new Set(t.map(lugar))].join(', '))}.</p>`;
      h+=`<div class="pies"><button class="btn2" data-a="qui">${Quiero.tiene(n)?'Sacar de Buscadas':'Agregar a Buscadas'}</button><button class="btn" data-a="compre">La compré</button></div>`;
    }else if(gest&&t.length){
      const G=grupos(n);sel=Math.min(sel,G.length-1);const g=G[sel][0];
      h+=`<h2>${G.length>1?'¿Cuál copia?':'Tu copia'}</h2><div class="cops">${G.map((q,k)=>`<button data-g="${k}" aria-pressed="${k===sel}">${q.length>1?q.length+' × ':''}${esc(lugar(q[0]))}<small>${esc([q[0].e||'edición sin elegir',q[0].l==='es'?'español':q[0].l==='en'?'inglés':q[0].l==='ja'?'japonés':''].filter(Boolean).join(' · '))}</small></button>`).join('')}</div>
        <h2>Mover ${G[sel].length>1?'una ':''}a</h2><div class="mon">${Object.entries(MONT).filter(x=>x[0]!=='previa').map(([k,v])=>`<button data-m="${k}" class="${k===g.m?'si':''}"${k===g.m&&k!=='mazo'?' disabled':''}>${v[0]}${k===g.m?'<small>está aquí</small>':''}</button>`).join('')}</div>`;
      if(cualMazo)h+=mazosHTML(m,g.z);
      h+=`<div class="pies"><button class="btn2" data-a="quita">Quitar ${G[sel].length>1?'una':'esta'}</button><button class="btn2" data-a="mas">Agregar otra</button></div>`;
    }else{
      const [s,por]=info===null?[null,'']:sugiere(i);
      h+=`<p class="ver">${esc(por)}</p><div class="mon">${Object.entries(MONT).filter(x=>x[0]!=='previa').map(([k,v])=>`<button data-m="${k}" class="${k===s?'si':''}">${v[0]}${k===s?'<small>sugerida</small>':''}</button>`).join('')}</div>`;
      if(cualMazo)h+=mazosHTML(m,m&&m[0]);
      const pv=t.filter(x=>x.m==='previa').length;
      h+=`<p class="nota">${pv?`Ya la conocía: esta es la copia ${t.length-pv+1} de ${t.length}.`:t.length?`Ya tienes ${t.length}. Esta sería la copia ${t.length+1}.`:'Carta nueva en tu colección.'}</p>`;
      if(t.length)h+=`<div class="ya">Ya anotadas: ${esc(Object.entries(t.reduce((a,x)=>(a[lugar(x)]=(a[lugar(x)]||0)+1,a),{})).map(([k,q])=>k+' ×'+q).join(', '))}</div>`;
    }
    h+=edHTML()+`<div class="pies"><button class="btn2" data-a="ver">Qué hace</button><button class="btn2" data-a="sig">${modo==='comprar'?'Siguiente':gest?'Listo':'Saltar'}</button></div>${origen==='camara'&&ultimas.length>1?'<button class="noes" data-a="noes">No es esta carta</button>':''}<p class="nota">Referencia de TCGplayer en EE. UU., vía Scryfall, con dólar a $${Math.round(dolar()).toLocaleString('es-CL')}${d.f?'':' (aproximado)'}. En Chile puede variar.</p>`;
    H().innerHTML=h;if(abierto!=null&&$('eds'))$('eds').open=abierto;
    if($('pide'))$('pide').oninput=e=>{pide=e.target.value;$('ver').textContent=veredicto(+pide.replace(/\D/g,''))};
  }
  async function precioDe(n){let x=false;try{x=await precios(n)||false}catch(e){x=PR[n]||false}return x}
  // Lee el código de la edición en el cuadro que quedó guardado al escanear
  async function detecta(q,x){if(!q||!x||x.E.length<2)return -1;try{const k=await Lector.edicion(q.c,q.c.width,q.c.height,q.sitio,q.ancho,x.E);primeras=k<0?Lector.calza.set||[]:[];return k}catch(e){return -1}}
  async function abre(i,o){
    const q=o==='camara'?cuadro:null;cuadro=null;
    if(modo==='ordenar'&&rapido&&o==='camara'){alTiro(i,q);return}
    pend=i;origen=o;info=null;ed=null;pide='';leyo='';sel=0;primeras=[];cualMazo=false;gest=modo==='ordenar'&&o!=='camara'&&copias(C[i][3][0][0]).length>0;actual=i;const v=++vez,n=C[i][3][0][0];document.activeElement&&document.activeElement.blur();
    $('hecho').hidden=true;H().hidden=false;H().scrollTop=0;pinta();
    const x=await precioDe(n);if(v!==vez||pend!==i)return;info=x;
    if(x&&x.E.length===1&&(x.E[0][4]||x.E[0][5]))ed={i:0,foil:!x.E[0][4]};
    else if(x&&modo==='ordenar'&&!gest){const y=copias(n).find(z=>z.m==='previa'&&/ /.test(z.e)),q=y?x.E.findIndex(e=>e[0]+' '+e[1]===y.e):-1;if(q>=0&&(x.E[q][4]||x.E[q][5]))ed={i:q,foil:!x.E[q][4]}}
    if(gest&&x)deLaCopia();
    pinta();
    if(q&&x&&!ed&&x.E.length>1){leyo='Leyendo la edición…';pinta();const k=await detecta(q,x);if(v!==vez||pend!==i)return;
      leyo='';if(!ed&&k>=0){const e=x.E[k];if(e[4]||e[5])ed={i:k,foil:!e[4]};leyo=`Leí la edición ${e[0]} ${e[1]}, ${e[2]}.${e[4]&&e[5]?' Si es foil, cámbialo abajo.':''}`}else if(!ed&&primeras.length)leyo=`Es de ${x.E[primeras[0]][2]}. Elige cuál abajo.`;pinta()}
  }
  function deLaCopia(){const G=grupos(C[pend][3][0][0]);if(!G.length||!info)return;const e=G[Math.min(sel,G.length-1)][0].e,f=/ foil$/.test(e),k=info.E.findIndex(q=>q[0]+' '+q[1]===e.replace(/ foil$/,''));ed=k>=0&&info.E[k][f?5:4]?{i:k,foil:f}:null}
  // ---- modo rápido: todo lo que escaneas va al mismo montón, sin tocar la pantalla ----
  async function alTiro(i,q){
    const n=C[i][3][0][0],x={n,m:rapido.m,e:'',u:null,t:Date.now(),l:idioma};if(rapido.z)x.z=rapido.z;
    mete(x);chip();aviso(`${lugar(x)}: ${nom(C[i])}`);seguir();
    const P=await precioDe(n);if(!P)return;let k=P.E.length===1?0:-1;if(k<0&&!x.e)k=await detecta(q,P);const r=rango(P);
    if(k<0&&x.e)k=P.E.findIndex(e=>e[0]+' '+e[1]===x.e);
    if(k>=0&&(P.E[k][4]||P.E[k][5])){const f=!P.E[k][4];x.e=P.E[k][0]+' '+P.E[k][1]+(f?' foil':'');x.u=P.E[k][4]||P.E[k][5]}else x.u=r?r.min:0;
    if(L.includes(x))guarda();if(ult&&ult.x===x&&!$('hecho').hidden)$('hecho').querySelector('span').textContent=`${lugar(x)}: ${nom(C[i])}${x.u?' · '+clp(x.u):''}`;
  }
  function eligeRapido(){
    if(rapido){rapido=null;chip();return}
    panel(`<h1>Modo rápido</h1><p class="nota">Elige un montón y escanea una carta tras otra: se anotan solas ahí. Si tienes dos iguales, toca +1.</p><div class="mon">${Object.entries(MONT).filter(x=>x[0]!=='previa'&&x[0]!=='mazo').map(([k,v])=>`<button data-rm="${k}">${v[0]}</button>`).join('')}</div><h2>O un mazo armado</h2><div class="mon">${Object.keys(MZ).map(k=>`<button data-rz="${esc(k)}">${esc(k)}</button>`).join('')}</div>`,e=>{const b=e.target.closest('button');if(!b)return;rapido=b.dataset.rz?{m:'mazo',z:b.dataset.rz}:{m:b.dataset.rm};chip();previa=null;vista(false);cierraPanel()});
  }
  function cierra(){vez++;pend=null;actual=null;H().hidden=true;if(origen==='camara'){vista(false);seguir()}else if(origen==='orden')verLista();else if(!$('lista').hidden&&($('q').value.trim()||activos())){const s=$('lista').scrollTop;buscarLista();$('lista').scrollTop=s}}
  // Si hay una copia conocida sin ordenar, esta carta es esa. Si no, es una copia nueva.
  function mete(x){
    const antes=L.slice(),k=L.findIndex(y=>y.n===x.n&&y.m==='previa');
    if(k>=0){const w=L[k];if(!x.e||x.e.split(' ').slice(0,2).join(' ')===w.e)x.e=x.e||w.e;x.l=x.l||w.l;if(w.p&&!x.p)x.p=w.p;L[k]=x}else L.push(x);
    ult={x,antes,nueva:k<0};guarda();cambio(1);
  }
  const edTxt=()=>{const e=ed!=null&&info?info.E[ed.i]:null;return e?e[0]+' '+e[1]+(ed.foil?' foil':''):''};
  function anota(m,z){
    const n=C[pend][3][0][0],nn=nom(C[pend]);
    if(gest&&copias(n).length){ // mover la copia que ya estaba
      const w=grupos(n)[sel][0],x={...w,m};delete x.z;if(z)x.z=z;const e=edTxt();if(e){x.e=e;x.u=refe()}else if(x.u==null)x.u=refe();
      const antes=L.slice();L[L.indexOf(w)]=x;ult={x,antes,mov:true};guarda();cambio(1);chip();aviso(`${nn} pasó a ${lugar(x)}`,true);cierra();return}
    const x={n,m,e:edTxt(),u:refe(),t:Date.now(),l:idioma};if(z)x.z=z;
    mete(x);chip();aviso(`${lugar(x)}: ${nn}`);cierra();
  }
  let ta;function aviso(t,solo){const b=$('hecho');b.innerHTML=`<span>${esc(t)}</span>${solo?'':'<button data-a="otra">+1</button>'}<button data-a="des">Deshacer</button>`;b.hidden=false;clearTimeout(ta);ta=setTimeout(()=>b.hidden=true,rapido?15000:7000)}
  $('hecho').onclick=e=>{const a=e.target.dataset.a;if(!a||!ult)return;
    if(a==='otra'){const o=ult.x;mete({...o,t:Date.now()});chip();aviso(`${lugar(o)}: ×${copias(o.n).filter(x=>x.m===o.m&&x.z===o.z).length} ${nom(C[porNombre.get(o.n)])}`)}
    else{L=ult.antes;ult=null;guarda();chip();$('hecho').hidden=true}if(!$('lista').hidden&&modo==='ordenar'&&!$('q').value&&pend==null)verLista()};
  $('hoja').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.ed!=null){const f=d.f==='1',i=+d.ed;ed=ed&&ed.i===i&&ed.foil===f?null:{i,foil:f};
      if(gest){const n=C[pend][3][0][0],w=grupos(n)[sel][0],x={...w,e:edTxt(),u:refe()},antes=L.slice();L[L.indexOf(w)]=x;ult={x,antes};guarda();cambio(1);sel=grupos(n).findIndex(g=>g.includes(x))}pinta()}
    else if(d.m==='mazo'){cualMazo=true;pinta()}
    else if(d.z)anota('mazo',d.z);
    else if(d.m)anota(d.m);
    else if(d.g!=null){sel=+d.g;deLaCopia();cualMazo=false;pinta()}
    else if(d.a==='mas'){gest=false;ed=null;cualMazo=false;pinta()}
    else if(d.a==='quita'){const w=grupos(C[pend][3][0][0])[sel][0],antes=L.slice();L.splice(L.indexOf(w),1);ult={x:w,antes};guarda();cambio(1);chip();aviso(`Quitaste ${nom(C[pend])}`,true);cierra()}
    else if(d.a==='qui'){const n=C[pend][3][0][0];Quiero.tiene(n)?Quiero.saca(n):Quiero.pon(n);pinta()}
    else if(d.a==='compre'){const n=C[pend][3][0][0],x={n,m:'previa',e:edTxt(),u:refe(),t:Date.now(),l:idioma},p=+pide.replace(/\D/g,'');if(p)x.p=p;const antes=L.slice();L.push(x);ult={x,antes};Quiero.saca(n);guarda();cambio(1);aviso(`${nom(C[pend])} quedó en Por ordenar`,true);cierra()}
    else if(d.a==='sig')cierra();
    else if(d.a==='noes'){const u=ultimas.slice(1);vez++;pend=null;actual=null;H().hidden=true;vista(true);lista('¿Cuál de estas es?',u)}
    else if(d.a==='ver'){history.pushState({c:1},'');abrir(pend,'hoja')}};
  // ---- lista de la carpeta ----
  function texto(){return Object.entries(MONT).map(([k,v])=>{const c={};L.filter(x=>x.m===k).forEach(x=>c[x.n]=(c[x.n]||0)+1);const f=Object.entries(c).sort();return f.length?`// ${v[0]} (${f.reduce((a,x)=>a+x[1],0)})\n`+f.map(x=>`${x[1]} ${x[0]}`).join('\n'):''}).filter(Boolean).join('\n\n')}
  // Texto compacto para pegar en el chat con Claude: cantidad, nombre en inglés, edición, idioma, precio y dónde está
  function paraClaude(){
    const g={};for(const x of L){const k=[x.n,x.e,x.l||'',x.m,x.z||''].join('|');(g[k]=g[k]||{...x,q:0}).q++}
    const F=Object.values(g),un=new Set(L.map(x=>x.n)).size;
    return `MI COLECCIÓN MAGIC (cartones reales) · ${hoy()}\n${L.length} cartas, ${un} distintas\ncantidad | nombre | edición | idioma | US$ | lugar\n`+Object.keys(MONT).flatMap(m=>F.filter(x=>x.m===m).sort((a,b)=>a.n.localeCompare(b.n)).map(x=>`${x.q} | ${x.n} | ${x.e||'-'} | ${x.l||'-'} | ${x.u!=null?x.u.toFixed(2):'-'} | ${m==='mazo'?'mazo '+x.z:MONT[m][0]}`)).join('\n');
  }
  function verLista(){
    const alto=$('lista').querySelector('.mont')?$('lista').scrollTop:0;
    const falta=L.filter(x=>x.u==null).length;let h=`<h2>Mi colección · ${L.length} carta${L.length===1?'':'s'} real${L.length===1?'':'es'}</h2>`;const total=L.reduce((a,x)=>a+(x.u||0),0);if(total)h+=`<p class="total"><b>${clp(total)}</b> de referencia · ${indice().size.toLocaleString('es-CL')} distinta${indice().size===1?'':'s'}</p>`;
    if(!L.length)h+='<p>Todavía no hay cartas. Escanea una y elige su montón, o toca «Restaurar» para cargar tu colección. Anota solo cartones reales, no proxys.</p>';
    else{h+='<div class="mazos"><button class="btn2" data-l="cop">Copiar para Claude</button><button class="btn2" data-l="env">Enviar archivo</button></div>';const s=LS.get('sinresp',0);if(s>=20)h+=`<p class="ver">Llevas ${s} cambios sin respaldar. Toca «Guardar respaldo» más abajo.</p>`}
    for(const [k,v] of Object.entries(MONT)){const X=L.filter(x=>x.m===k);if(!X.length)continue;const g={};X.forEach(x=>{(g[x.n]=g[x.n]||[]).push(x)});const s=X.reduce((a,x)=>a+(x.u||0),0);
      h+=`<details class="mont" data-k="${k}"${abiertos.has(k)?' open':''}><summary>${v[0]} · ${X.length}${s?` · ${clp(s)}`:''}</summary><p class="nota">${v[1]}</p>${Object.entries(g).map(([n,z])=>[porNombre.get(n),n,z]).sort((a,b)=>(a[0]==null?a[1]:nom(C[a[0]])).localeCompare(b[0]==null?b[1]:nom(C[b[0]]),'es')).map(([i,n,z])=>`<button class="it" data-o="${i==null?'':i}"><span><b>${esc(i==null?n:nom(C[i]))}${z.length>1?' ×'+z.length:''}</b><small>${esc([...new Set(z.flatMap(x=>[x.z,x.e]).filter(Boolean))].join(', ')||'edición sin elegir')}</small></span><span>${z[0].u!=null?clp(z.reduce((a,x)=>a+(x.u||0),0)):'—'}</span></button>`).join('')}</details>`}
    const top=[...L].filter(x=>x.u>=1).sort((a,b)=>b.u-a.u).slice(0,15);
    if(top.length>2)h+=`<details class="mont" data-k="top"${abiertos.has('top')?' open':''}><summary>Las más valiosas</summary>${top.map(x=>{const i=porNombre.get(x.n);return `<button class="it" data-o="${i??''}"><span><b>${esc(i==null?x.n:nom(C[i]))}</b><small>${esc([x.e,lugar(x)].filter(Boolean).join(' · '))}</small></span><span>${clp(x.u)}</span></button>`}).join('')}</details>`;
    h+=`<div class="mazos" style="margin-top:18px">${falta?`<button class="btn2" data-l="pre">Buscar ${falta} precio${falta>1?'s':''} que falta${falta>1?'n':''}</button>`:''}${L.length?'<button class="btn2" data-l="com">Lista para el PC</button><button class="btn2" data-l="res">Guardar respaldo</button>':''}<button class="btn2" data-l="rec">Restaurar</button></div><input type="file" id="fres" accept=".json,application/json" hidden>`;
    $('lista').innerHTML=h;$('lista').scrollTop=alto;$('lista').querySelectorAll('.mont').forEach(d=>d.ontoggle=()=>abiertos[d.open?'add':'delete'](d.dataset.k));
    $('fres').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!Array.isArray(j.orden))throw 0;const N=j.orden.filter(x=>x&&typeof x.n==='string'&&MONT[x.m]).map(x=>({n:x.n,m:x.m,e:String(x.e||''),u:typeof x.u==='number'?x.u:null,t:+x.t||0,l:['es','en','ja'].includes(x.l)?x.l:'',...(typeof x.p==='number'?{p:x.p}:{}),...(typeof x.z==='string'?{z:REN[x.z]||x.z.slice(0,40)}:{})}));const ya=new Set(L.map(x=>x.t+x.n)),hay={};L.forEach(x=>hay[x.n]=(hay[x.n]||0)+1);
      // las conocidas solo completan lo que falta: lo que ya escaneaste no se cuenta dos veces
      L=L.concat(N.filter(x=>{if(ya.has(x.t+x.n))return false;if((x.m==='previa'||j.conocidas)&&hay[x.n]>0){hay[x.n]--;return false}return true}));if(j.mazos&&typeof j.mazos==='object'){const M=LS.get('mazos',{});for(const k in j.mazos)if(!(k in M)&&(j.mazos[k]===null||Array.isArray(j.mazos[k])))M[k.slice(0,40)]=j.mazos[k]&&j.mazos[k].filter(n=>typeof n==='string');LS.set('mazos',M);aplicarMazos();indexarMazos()}if(Array.isArray(j.quiero))j.quiero.forEach(n=>typeof n==='string'&&Quiero.pon(n));guarda();chip();verLista()}catch(_){alertaLista('Ese archivo no es un respaldo de Grimorio.')}};
  }
  const alertaLista=t=>{const p=document.createElement('p');p.className='ver';p.textContent=t;$('lista').prepend(p)};
  async function comparte(nombre,txt,tipo){
    const f=new File([txt],nombre,{type:tipo});
    try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return true}}catch(e){if(e.name==='AbortError')return false}
    const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return true;
  }
  async function accion(l,b){
    if(l==='com')comparte('Mi coleccion para Grimorio PC.txt',texto().replace(/^\/\/.*\n/gm,''),'text/plain');
    if(l==='env'){comparte('Mi coleccion Magic.txt',paraClaude(),'text/plain')}
    if(l==='cop'){try{await navigator.clipboard.writeText(paraClaude());b.textContent='Copiada: pégala en el chat'}catch(e){comparte('Mi coleccion Magic.txt',paraClaude(),'text/plain')}}
    if(l==='res'&&await comparte('Respaldo carpeta Grimorio.json',JSON.stringify({grimorio:1,fecha:new Date().toISOString(),orden:L,mazos:LS.get('mazos',{}),quiero:Quiero.L}),'application/json')){LS.set('sinresp',0);verLista()}
    if(l==='rec')$('fres').click();
    if(l==='pre'){b.disabled=true;const N=[...new Set(L.filter(x=>x.u==null).map(x=>x.n))];let k=0;for(const n of N){b.textContent=`Buscando ${++k} de ${N.length}…`;try{const o=await precios(n),r=o&&rango(o);if(o)L.forEach(x=>{if(x.n===n&&x.u==null)x.u=r?r.min:0})}catch(e){}if(k%20===0)guarda();await new Promise(f=>setTimeout(f,120))}guarda();if(!$('lista').hidden&&modo==='ordenar'&&!$('q').value.trim()&&pend==null)verLista()}
  }
  // ---- modo ----
  function chip(){const r=$('rec');if(modo==='ordenar'){r.hidden=false;r.innerHTML=`<button data-carpeta="1">Mi colección · ${L.length} carta${L.length===1?'':'s'}</button><button data-rap="1" class="${rapido?'on':''}">${rapido?`Rápido: ${esc(rapido.z||MONT[rapido.m][0])} ✕`:'Modo rápido'}</button>`}else recientes()}
  function pon(m){
    modo=m;previa=null;LS.set('modo',m);document.querySelectorAll('#modos button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modo===m));
    if(pend!=null){vez++;pend=null;actual=null;H().hidden=true}$('hecho').hidden=true;rapido=null;chip();if(m!=='jugar')verDolar();
    if(!$('lista').hidden)buscarLista();seguir();
  }
  const inicio=()=>modo==='ordenar'?verLista():inicioLista();
  $('modos').onclick=e=>{const b=e.target.closest('button');if(b)pon(b.dataset.modo)};
  return {copias,nombres,eligeRapido,renombra(a,b){L=L.map(x=>x.z===a?{...x,z:b}:x);guarda()},set idioma(x){idioma=x},paraClaude,get modo(){return modo},get pend(){return pend},abre,pon,inicio,verLista,accion,chip,sugiere,arranca(){pon(modo)}};
})();
