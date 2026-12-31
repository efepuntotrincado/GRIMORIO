// Modos Comprar y Ordenar. En Jugar nada de esto aparece.
const MONT={buena:['Buena','Joyas y cartas muy jugadas. Primeras páginas de la carpeta.'],util:['Útil','Sirven para tus mazos. Al medio, por color.'],vender:['Vender','Tienen precio y no las usas. Últimas páginas.'],challa:['Challa','A la otra caja.'],mazo:['En un mazo','Cartones reales que ya están armados en un mazo.'],previa:['Por ordenar','Copias que ya conocía. Escanéalas o tócalas para darles su lugar.']};
const COLMAZO={'Thorin':'RW','Thranduil':'BGU','Orzhov de vidas':'BW','Multiverse Reforged':'BRUW'};
const Orden=(()=>{
  let modo=LS.get('modo','jugar'),L=LS.get('orden',[]),PR=LS.get('precios',{}),pend=null,origen='camara',info=null,ed=null,ult=null,vez=0,cualMazo=false,idioma='';
  if(!['jugar','comprar','ordenar'].includes(modo))modo='jugar';
  const guarda=()=>LS.set('orden',L);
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
  function identidad(c){const s=c[3].map(f=>f[3].replace(/[^WUBRG ]/g,'')+(f[5].match(/\{[^}]+\}/g)||[]).join('').replace(/[^WUBRG]/g,'')).join('');return [...new Set(s.replace(/ /g,''))]}
  function sugiere(i){
    const c=C[i],m=(enMazo.get(i)||[]),p=refe(),r=info&&rango(info),rk=info&&info.rk,ci=identidad(c);
    const cal=Object.keys(COLMAZO).filter(k=>MZ[k]&&ci.every(x=>COLMAZO[k].includes(x))),ti=c[3][0][2].toLowerCase();
    if(/tierra básica/.test(ti))return['challa','Tierra básica: guárdalas aparte.'];
    if(info&&ed==null&&r&&r.min<3&&r.max>=10)return[m.length?'util':rk&&rk<=1500?'buena':null,`Ojo: según la edición va de ${clp(r.min)} a ${clp(r.max)}. Elige la tuya abajo.`];
    if(rk&&rk<=1500)return['buena','Es de las más jugadas en Commander.'+(m.length?` Está en tu lista de ${m[0]}.`:'')];
    if(m.length)return['util',`Está en tu lista de ${m.join(', ')}.`];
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
    return `<details id="eds"${info.E.length<=4||modo==='comprar'?' open':''}><summary>Elige tu edición (${info.E.length})</summary><p class="nota">El código sale abajo a la izquierda en la carta.</p>${info.E.map((e,i)=>`<div class="ed"><span><b>${esc(e[0])} ${esc(e[1])}</b><small>${esc(e[2])} · ${e[3]}</small></span>${[0,1].map(f=>e[4+f]?`<button data-ed="${i}" data-f="${f}" class="${ed&&ed.i===i&&ed.foil===!!f?'si':''}">${clp(e[4+f])}${f?'<small>foil</small>':''}</button>`:'').join('')||'<small>sin precio</small>'}</div>`).join('')}</details>`;
  }
  function veredicto(v){
    const p=refe();if(!v||!p)return '';const r=p*dolar(),x=v/r;
    if(ed==null){const g=rango(info);if(g&&g.max>g.min*1.6)return 'Primero elige la edición abajo: los precios cambian mucho.'}
    if(r<500&&v<=500)return 'Bien: es una carta barata.';
    return x<=.8?`Buen precio: ${Math.round((1-x)*100)} % bajo la referencia.`:x<=1.15?'Precio justo.':x<=1.5?`Algo cara: ${Math.round((x-1)*100)} % sobre la referencia.`:`Cara: ${x.toFixed(1).replace('.',',')} veces la referencia.`;
  }
  let pide='';
  function pinta(){
    const i=pend,c=C[i],n=c[3][0][0],m=enMazo.get(i),t=L.filter(x=>x.n===n),p=refe(),r=info&&rango(info),d=LS.get('dolar',{});
    const abierto=$('eds')?$('eds').open:null;
    let h=`<h1>${esc(nom(c))}</h1>${c[3][0][1]?`<p class="en">${esc(n)}</p>`:''}`;
    h+=info===null?'<p class="pre"><span>Buscando precio…</span></p>':!info?'<p class="pre"><span>Sin precio: falta internet</span></p>':!r?'<p class="pre"><span>Sin precio publicado</span></p>':`<p class="pre"><b>${ed==null&&r.n>1?'Desde ':''}${clp(p)}</b><span>${usd(p)}${ed==null&&r.max>r.min?` · hasta ${clp(r.max)} según edición`:''}</span></p>`;
    if(modo==='comprar'){
      h+=`<label class="pido">Me piden $<input id="pide" inputmode="numeric" value="${esc(pide)}" placeholder="2.000"></label><p id="ver" class="ver" role="status">${veredicto(+pide.replace(/\D/g,''))}</p>`;
      if(m)h+=`<p class="av">Está en tu lista de ${esc(m.join(', '))}.</p>`;
      if(t.length)h+=`<p class="av">Ya tienes ${t.length}: ${esc([...new Set(t.map(x=>x.z||MONT[x.m][0]))].join(', '))}.</p>`;
    }else{
      const [s,por]=info===null?[null,'']:sugiere(i);
      h+=`<p class="ver">${esc(por)}</p><div class="mon">${Object.entries(MONT).filter(x=>x[0]!=='previa').map(([k,v])=>`<button data-m="${k}" class="${k===s?'si':''}">${v[0]}${k===s?'<small>sugerida</small>':''}</button>`).join('')}</div>`;
      if(cualMazo)h+=`<p class="ver">¿En cuál?</p><div class="mon">${[...(m||[]),...Object.keys(MZ).filter(k=>!(m||[]).includes(k)),'Otro'].map(k=>`<button data-z="${esc(k)}" class="${m&&m[0]===k?'si':''}">${esc(k)}</button>`).join('')}</div>`;
      const pv=t.filter(x=>x.m==='previa').length;
      h+=`<p class="nota">${pv?`Ya la conocía: esta es la copia ${t.length-pv+1} de ${t.length}.`:t.length?`Ya tienes ${t.length}. Esta sería la copia ${t.length+1}.`:'Carta nueva en tu colección.'}</p>`;
      if(t.length)h+=`<div class="ya">Ya anotadas: ${Object.keys(MONT).map(k=>[k,t.filter(x=>x.m===k).length]).filter(x=>x[1]).map(([k,q])=>`<button data-q="${k}">${MONT[k][0]} ×${q} · quitar una</button>`).join('')}</div>`;
    }
    h+=edHTML()+`<div class="pies"><button class="btn2" data-a="ver">Qué hace</button><button class="btn2" data-a="sig">${modo==='comprar'?'Siguiente':'Saltar'}</button></div>${origen==='camara'&&ultimas.length>1?'<button class="noes" data-a="noes">No es esta carta</button>':''}<p class="nota">Referencia de TCGplayer en EE. UU., vía Scryfall, con dólar a $${Math.round(dolar()).toLocaleString('es-CL')}${d.f?'':' (aproximado)'}. En Chile puede variar.</p>`;
    H().innerHTML=h;if(abierto!=null&&$('eds'))$('eds').open=abierto;
    if($('pide'))$('pide').oninput=e=>{pide=e.target.value;$('ver').textContent=veredicto(+pide.replace(/\D/g,''))};
  }
  async function abre(i,o){
    pend=i;origen=o;info=null;ed=null;pide='';cualMazo=false;actual=i;const v=++vez,n=C[i][3][0][0];document.activeElement&&document.activeElement.blur();
    H().hidden=false;H().scrollTop=0;pinta();
    let x=false;try{x=await precios(n)||false}catch(e){x=PR[n]||false}
    if(v!==vez||pend!==i)return;info=x;if(x&&x.E.length===1&&(x.E[0][4]||x.E[0][5]))ed={i:0,foil:!x.E[0][4]};
    else if(x&&modo==='ordenar'){const y=L.find(z=>z.n===n&&z.m==='previa'&&/ /.test(z.e)),q=y?x.E.findIndex(e=>e[0]+' '+e[1]===y.e):-1;if(q>=0&&(x.E[q][4]||x.E[q][5]))ed={i:q,foil:!x.E[q][4]}}pinta();
  }
  function cierra(){vez++;pend=null;actual=null;H().hidden=true;if(origen==='camara'){vista(false);seguir()}else if(origen==='orden')verLista()}
  // Si hay una copia conocida sin ordenar, esta carta es esa. Si no, es una copia nueva.
  function mete(x){
    const k=L.findIndex(y=>y.n===x.n&&y.m==='previa');let viejo=null;
    if(k>=0){viejo=L[k];if(!x.e||x.e.split(' ').slice(0,2).join(' ')===viejo.e)x.e=x.e||viejo.e;x.l=x.l||viejo.l;L[k]=x}else L.push(x);
    guarda();cambio(1);return {x,viejo};
  }
  function anota(m,z){
    const e=ed!=null&&info?info.E[ed.i]:null,x={n:C[pend][3][0][0],m,e:e?e[0]+' '+e[1]+(ed.foil?' foil':''):'',u:refe(),t:Date.now(),l:idioma};if(z)x.z=z;
    ult=mete(x);chip();aviso(`${z||MONT[m][0]}: ${nom(C[pend])}`);cierra();
  }
  let ta;function aviso(t){const b=$('hecho');b.innerHTML=`<span>${esc(t)}</span><button data-a="otra">+1</button><button data-a="des">Deshacer</button>`;b.hidden=false;clearTimeout(ta);ta=setTimeout(()=>b.hidden=true,6000)}
  $('hecho').onclick=e=>{const a=e.target.dataset.a;if(!a||!ult)return;if(a==='otra'){ult=mete({...ult.x,t:Date.now()});const n=L.filter(x=>x.n===ult.x.n);chip();$('hecho').querySelector('span').textContent=`${ult.x.z||MONT[ult.x.m][0]}: ×${n.filter(x=>x.m===ult.x.m&&x.z===ult.x.z).length}${ult.viejo?'':' · copia nueva'}`;clearTimeout(ta);ta=setTimeout(()=>$('hecho').hidden=true,6000)}
    else{const k=L.indexOf(ult.x);if(k>=0){if(ult.viejo)L[k]=ult.viejo;else L.splice(k,1)}ult=null;guarda();chip();$('hecho').hidden=true}if(!$('lista').hidden&&modo==='ordenar'&&!$('q').value)verLista()};
  $('hoja').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.ed!=null){const f=d.f==='1',i=+d.ed;ed=ed&&ed.i===i&&ed.foil===f?null:{i,foil:f};pinta()}
    else if(d.m==='mazo'){cualMazo=true;pinta()}
    else if(d.z)anota('mazo',d.z);
    else if(d.m)anota(d.m);
    else if(d.q){const n=C[pend][3][0][0],k=L.map(x=>x.n+'|'+x.m).lastIndexOf(n+'|'+d.q);if(k>=0)L.splice(k,1);guarda();chip();pinta()}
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
    const falta=L.filter(x=>x.u==null).length;let h=`<h2>Mi colección · ${L.length} carta${L.length===1?'':'s'} real${L.length===1?'':'es'}</h2>`;
    if(!L.length)h+='<p>Todavía no hay cartas. Escanea una y elige su montón, o toca «Restaurar» para cargar tu colección. Anota solo cartones reales, no proxys.</p>';
    else{h+='<div class="mazos"><button class="btn2" data-l="cop">Copiar para Claude</button><button class="btn2" data-l="env">Enviar archivo</button></div>';const s=LS.get('sinresp',0);if(s>=20)h+=`<p class="ver">Llevas ${s} cambios sin respaldar. Toca «Guardar respaldo» más abajo.</p>`}
    for(const [k,v] of Object.entries(MONT)){const X=L.filter(x=>x.m===k);if(!X.length)continue;const g={};X.forEach(x=>{(g[x.n]=g[x.n]||[]).push(x)});const s=X.reduce((a,x)=>a+(x.u||0),0);
      h+=`<details class="mont"${k==='challa'||k==='previa'||L.length>60?'':' open'}><summary>${v[0]} · ${X.length}${s?` · ${clp(s)}`:''}</summary><p class="nota">${v[1]}</p>${Object.entries(g).map(([n,z])=>[porNombre.get(n),n,z]).sort((a,b)=>(a[0]==null?a[1]:nom(C[a[0]])).localeCompare(b[0]==null?b[1]:nom(C[b[0]]),'es')).map(([i,n,z])=>`<button class="it" data-o="${i==null?'':i}"><span><b>${esc(i==null?n:nom(C[i]))}${z.length>1?' ×'+z.length:''}</b><small>${esc([...new Set(z.flatMap(x=>[x.z,x.e]).filter(Boolean))].join(', ')||'edición sin elegir')}</small></span><span>${z[0].u!=null?clp(z.reduce((a,x)=>a+(x.u||0),0)):'—'}</span></button>`).join('')}</details>`}
    h+=`<div class="mazos" style="margin-top:18px">${falta?`<button class="btn2" data-l="pre">Buscar ${falta} precio${falta>1?'s':''} que falta${falta>1?'n':''}</button>`:''}${L.length?'<button class="btn2" data-l="com">Lista para el PC</button><button class="btn2" data-l="res">Guardar respaldo</button>':''}<button class="btn2" data-l="rec">Restaurar</button></div><input type="file" id="fres" accept=".json,application/json" hidden>`;
    $('lista').innerHTML=h;
    $('fres').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!Array.isArray(j.orden))throw 0;const N=j.orden.filter(x=>x&&typeof x.n==='string'&&MONT[x.m]).map(x=>({n:x.n,m:x.m,e:String(x.e||''),u:typeof x.u==='number'?x.u:null,t:+x.t||0,l:x.l==='es'||x.l==='en'?x.l:'',...(typeof x.z==='string'?{z:x.z.slice(0,40)}:{})}));const ya=new Set(L.map(x=>x.t+x.n)),hay={};L.forEach(x=>hay[x.n]=(hay[x.n]||0)+1);
      // las conocidas solo completan lo que falta: lo que ya escaneaste no se cuenta dos veces
      L=L.concat(N.filter(x=>{if(ya.has(x.t+x.n))return false;if((x.m==='previa'||j.conocidas)&&hay[x.n]>0){hay[x.n]--;return false}return true}));guarda();chip();verLista()}catch(_){alertaLista('Ese archivo no es un respaldo de Grimorio.')}};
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
    if(l==='res'&&await comparte('Respaldo carpeta Grimorio.json',JSON.stringify({grimorio:1,fecha:new Date().toISOString(),orden:L}),'application/json')){LS.set('sinresp',0);verLista()}
    if(l==='rec')$('fres').click();
    if(l==='pre'){b.disabled=true;const N=[...new Set(L.filter(x=>x.u==null).map(x=>x.n))];let k=0;for(const n of N){b.textContent=`Buscando ${++k} de ${N.length}…`;try{const o=await precios(n),r=o&&rango(o);if(o)L.forEach(x=>{if(x.n===n&&x.u==null)x.u=r?r.min:0})}catch(e){}if(k%20===0)guarda();await new Promise(f=>setTimeout(f,120))}guarda();if(!$('lista').hidden&&modo==='ordenar'&&!$('q').value.trim()&&pend==null)verLista()}
  }
  // ---- modo ----
  function chip(){const r=$('rec');if(modo==='ordenar'){r.hidden=false;r.innerHTML=`<button data-carpeta="1">Mi colección · ${L.length} carta${L.length===1?'':'s'}</button>`}else recientes()}
  function pon(m){
    modo=m;LS.set('modo',m);document.querySelectorAll('#modos button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.modo===m));
    if(pend!=null){vez++;pend=null;actual=null;H().hidden=true}$('hecho').hidden=true;chip();if(m!=='jugar')verDolar();
    if(!$('lista').hidden&&!$('q').value.trim())inicio();seguir();
  }
  const inicio=()=>modo==='ordenar'?verLista():inicioLista();
  $('modos').onclick=e=>{const b=e.target.closest('button');if(b)pon(b.dataset.modo)};
  return {set idioma(x){idioma=x},paraClaude,get modo(){return modo},get pend(){return pend},abre,pon,inicio,verLista,accion,chip,sugiere,arranca(){pon(modo)}};
})();
