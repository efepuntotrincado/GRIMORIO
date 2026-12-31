// Buscador de nombres (tolera errores) y lectura del nombre con la cámara. Todo ocurre en el teléfono.
const Lector=(()=>{
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’'`´]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  let N=[],G=new Map(),W=new Map(); // N: [normalizado, idCarta]
  const grams=s=>{const t=' '+s+' ',o=new Set();for(let i=0;i<t.length-2;i++)o.add(t.substr(i,3));return o};
  function agregar(txt,id){
    const n=norm(txt);if(!n)return;const k=N.length;N.push([n,id]);
    for(const g of grams(n)){let a=G.get(g);if(!a)G.set(g,a=[]);a.push(k)}
  }
  function limpiar(){N=[];G=new Map()}
  function lev(a,b,max){
    const m=a.length,n=b.length;if(Math.abs(m-n)>max)return max+1;
    let p=new Uint8Array(n+1),q=new Uint8Array(n+1);for(let j=0;j<=n;j++)p[j]=j;
    for(let i=1;i<=m;i++){q[0]=i;let mn=i;for(let j=1;j<=n;j++){const c=a.charCodeAt(i-1)===b.charCodeAt(j-1)?0:1;const v=Math.min(p[j]+1,q[j-1]+1,p[j-1]+c);q[j]=v;if(v<mn)mn=v}
      if(mn>max)return max+1;[p,q]=[q,p]}
    return p[n];
  }
  const sim=(a,b)=>{const L=Math.max(a.length,b.length),mx=Math.ceil(L*.45),d=lev(a,b,mx);return d>mx?0:1-d/L};
  function candidatos(n,tope){
    const c=new Map(),gs=grams(n);
    for(const g of gs){const a=G.get(g);if(!a)continue;const w=1/Math.log2(4+a.length);for(const k of a)c.set(k,(c.get(k)||0)+w)}
    return [...c].map(([k,v])=>[k,v/Math.sqrt(N[k][0].length+4)]).sort((x,y)=>y[1]-x[1]).slice(0,tope).map(x=>x[0]);
  }
  // Compara una línea leída (con posible ruido al lado) con todos los nombres.
  function parecido(linea){
    const n=norm(linea);if(n.length<3)return null;
    const pal=[...new Set(n.split(' '))].filter((p,i,a)=>p.length>2||a.length<4||/^(a|al|de|el|en|la|lo|of|o|u|y|un|su|tu|mi|to|in|no|an|x)$/.test(p)),largo=p=>p.length>2?p.length:0,total=pal.reduce((a,p)=>a+largo(p),0),best=new Map();
    for(const k of candidatos(n,60)){
      const [m,id]=N[k],w=m.split(' ').length;let s=0;
      for(let t=Math.max(1,w-1);t<=Math.min(pal.length,w+2);t++)for(let i=0;i+t<=pal.length;i++){
        const u=pal.slice(i,i+t),v=u.join(' '),x=sim(v,m)-(total-u.reduce((a,p)=>a+largo(p),0))*.03;if(x>s)s=x}
      s+=Math.min(m.length,24)*.0015;
      if(!best.has(id)||best.get(id)[0]<s)best.set(id,[s,m]);
    }
    const o=[...best].map(([id,[s,m]])=>({id,s,m})).sort((a,b)=>b.s-a.s);
    if(!o.length)return null;
    return {id:o[0].id,nombre:o[0].m,s:Math.min(1,o[0].s),margen:o[0].s-(o[1]?o[1].s:0),leido:linea.trim()};
  }
  function buscar(q,peso){
    const n=norm(q);if(!n)return[];const res=new Map(),ps=n.split(' ');
    const pon=(id,v)=>{v+=Math.min(peso(id),60)*.02;if(!res.has(id)||res.get(id)<v)res.set(id,v)};
    for(const [m,id] of N){
      if(m===n)pon(id,100);
      else if(m.startsWith(n))pon(id,60-m.length*.2);
      else if((' '+m).includes(' '+n))pon(id,45-m.length*.2);
      else if(ps.length>1&&ps.every(p=>(' '+m).includes(' '+p)))pon(id,35-m.length*.2);
      else if(n.length>3&&m.includes(n))pon(id,20-m.length*.2);
    }
    if(res.size<8&&n.length>3){
      for(const k of candidatos(n,40)){const [m,id]=N[k];let s=sim(n,m);
        const mp=m.split(' ');let c=0;for(const p of ps){let b=0;for(const x of mp)b=Math.max(b,p===x?1:p.length>3?sim(p,x):0);c+=b*p.length}
        s=Math.max(s,c/n.replace(/ /g,'').length*.92);if(s>.5)pon(id,s*22)}
    }
    return [...res].sort((a,b)=>b[1]-a[1]).slice(0,30).map(x=>x[0]);
  }
  // --- OCR ---
  let trabajador=null,cargando=null;
  function preparar(){
    if(cargando)return cargando;
    return cargando=(async()=>{
      if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='ocr/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
      const b=new URL('ocr/',location.href).href;
      const w=await Tesseract.createWorker('spa',1,{workerPath:b+'worker.min.js',corePath:b,langPath:b,workerBlobURL:false,gzip:true,cacheMethod:'none'});
      await w.setParameters({tessedit_pageseg_mode:'7',preserve_interword_spaces:'1',user_defined_dpi:'200'});
      return trabajador=w;
    })().catch(e=>{cargando=null;throw e});
  }
  // 1) En la franja busca letras sueltas y con ellas la línea del nombre, aunque esté torcida.
  const L1=document.createElement('canvas'),L2=document.createElement('canvas');
  function renglones(src,x,y,w,h,inv,sua,tope=2,ja){
    const W=760,H=Math.max(60,Math.round(W*h/w));L1.width=W;L1.height=H;
    const c=L1.getContext('2d',{willReadFrequently:true});c.imageSmoothingQuality='high';c.drawImage(src,x,y,w,h,0,0,W,H);
    const d=c.getImageData(0,0,W,H).data,N=W*H,g=new Uint8Array(N),I=new Float64Array((W+1)*(H+1));
    for(let p=0;p<N;p++)g[p]=(d[p*4]*77+d[p*4+1]*150+d[p*4+2]*29)>>8;
    for(let j=0;j<H;j++){let s=0;for(let i=0;i<W;i++){s+=g[j*W+i];I[(j+1)*(W+1)+i+1]=I[j*(W+1)+i+1]+s}}
    const R=Math.round(W*(sua?.045:.026)),M=new Uint8Array(N);
    for(let j=0;j<H;j++){const a=Math.max(0,j-R),b=Math.min(H,j+R);for(let i=0;i<W;i++){const e=Math.max(0,i-R),f=Math.min(W,i+R);
      const m=(I[b*(W+1)+f]-I[a*(W+1)+f]-I[b*(W+1)+e]+I[a*(W+1)+e])/((b-a)*(f-e)),v=g[j*W+i];
      M[j*W+i]=inv?(v>m*(sua?1.05:1.1)+(sua?5:9)?1:0):(v<m*(sua?.95:.9)-3?1:0)}}
    const pila=new Int32Array(N),P=[];
    for(let p=0;p<N;p++)if(M[p]===1){let n=0,x0=W,x1=0,y0=H,y1=0,ar=0;pila[n++]=p;M[p]=2;
      while(n){const q=pila[--n],i=q%W,j=(q/W)|0;ar++;if(i<x0)x0=i;if(i>x1)x1=i;if(j<y0)y0=j;if(j>y1)y1=j;
        for(let dj=-1;dj<2;dj++)for(let di=-1;di<2;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<W&&b<H&&M[b*W+a]===1){M[b*W+a]=2;pila[n++]=b*W+a}}}
      const cw=x1-x0+1,ch=y1-y0+1;if(ch>=W*.011&&ch<=W*.055&&cw<=W*(sua?.5:.24)&&cw>=2&&ar>cw*ch*.12&&!(cw>ch*(sua?16:7)&&ch<W*.02))P.push({x0,x1,y0,y1,cw,ch,cx:(x0+x1)/2})}
    const o=[];
    for(const s of P)for(let k=-10;k<=10;k++){const m=k*.011;let v=0,ga=[];
      for(const q of P){const by=s.y1+(q.cx-s.cx)*m;if(Math.abs(q.y1-by)<W*.0075&&q.ch<s.ch*2.2&&q.ch>s.ch*.45){v+=Math.min(q.cw,q.ch*(sua?6:1.2));ga.push(q)}}
      if(ga.length>=(sua?1:3)&&v>W*.05)o.push({v:v-Math.abs(k)*.4,m,s,ga})}
    o.sort((a,b)=>b.v-a.v);const sal=[];
    for(const l of o){if(sal.length>=tope)break;
      const yb=l.s.y1+(W*.3-l.s.cx)*l.m;if(sal.some(z=>Math.abs(z.yb-yb)<W*.03))continue;
      let G=l.ga.sort((a,b)=>a.x0-b.x0);const cap=G.map(q=>q.ch).sort((a,b)=>a-b)[Math.floor(G.length*.8)];
      // corta donde hay un hueco grande (ahí empieza el costo de maná)
      let mejor=[],act=[];for(const q of G){if(act.length&&q.x0-act[act.length-1].x1>cap*2.6){if(act.length>mejor.length)mejor=act;act=[]}act.push(q)}if(act.length>mejor.length)mejor=act;
      if(ja){ // el nombre es el primer grupo desde la izquierda; se sacan el borde del marco y el costo de maná
        const gs=[];let a=[];for(const q of G){if(q.ch>cap*1.35||q.x0<W*.012)continue;if(a.length&&q.x0-a[a.length-1].x1>cap*1.7){gs.push(a);a=[]}a.push(q)}if(a.length)gs.push(a);
        const an=z=>Math.max(...z.map(q=>q.x1))-z[0].x0;mejor=gs.find(z=>an(z)>cap*1.7&&z[0].x0<W*.45)||[];if(!mejor.length)continue;
        sal.push({yb,cap,m:l.m,e:w/W,x0:mejor[0].x0-cap*.3,x1:Math.max(...mejor.map(q=>q.x1))+cap*.35,by:l.s.y1,bx:l.s.cx});continue}
      if(mejor.length<(sua?1:3))continue;
      sal.push({yb,cap,m:l.m,e:w/W,x0:mejor[0].x0-cap*.9,x1:Math.max(...mejor.map(q=>q.x1))+cap*.9,by:l.s.y1,bx:l.s.cx})}
    return sal;
  }
  // 2) Endereza ese renglón y lo deja listo para leer.
  function franja(src,x,y,r,inv,ja){
    const an=Math.atan(r.m),z=46/(r.cap*r.e),W=Math.round((r.x1-r.x0)*r.e*z),H=92;
    L2.width=Math.max(60,Math.min(2200,W+24));L2.height=H;const c=L2.getContext('2d',{willReadFrequently:true});c.fillStyle='#888';c.fillRect(0,0,L2.width,H);c.imageSmoothingQuality='high';
    c.save();c.translate(12,68);c.rotate(-an);c.scale(z,z);
    const px=x+r.x0*r.e,py=y+(r.by+(r.x0-r.bx)*r.m)*r.e;c.translate(-px,-py);c.drawImage(src,0,0);c.restore();
    const im=c.getImageData(0,0,L2.width,H),d=im.data,hi=new Uint32Array(256);
    for(let i=0;i<d.length;i+=4){const v=(d[i]*77+d[i+1]*150+d[i+2]*29)>>8;d[i]=v;const f=(i/4/L2.width)|0;if(f>20&&f<72)hi[v]++}
    const T=L2.width*51;let a=0,b=255,s=0;for(;a<255&&(s+=hi[a])<T*.04;a++);s=0;for(;b>0&&(s+=hi[b])<T*.25;b--);if(inv){s=0;b=255;for(;b>0&&(s+=hi[b])<T*.04;b--);s=0;a=0;for(;a<255&&(s+=hi[a])<T*.25;a++);}
    const k=255/Math.max(24,b-a);
    for(let i=0;i<d.length;i+=4){let v=Math.max(0,Math.min(255,(d[i]-a)*k));if(inv)v=255-v;d[i]=d[i+1]=d[i+2]=v}
    if(ja)for(let i=0;i<d.length;i++){const f=(i/4/L2.width)|0;if((f<16||f>75)&&i%4<3)d[i]=255} // tapa la lectura chica que va sobre los kanjis
    c.putImageData(im,0,0);return L2;
  }
  // --- Japonés: otro modelo y otra comparación, porque no hay espacios ni letras latinas ---
  const IG={'一':'ー','-':'ー','—':'ー','―':'ー','‐':'ー','−':'ー','～':'ー','二':'ニ','力':'カ','口':'ロ','夕':'タ','卜':'ト','工':'エ','八':'ハ','へ':'ヘ','べ':'ベ','ぺ':'ペ','り':'リ','ァ':'ア','ィ':'イ','ゥ':'ウ','ェ':'エ','ォ':'オ','ッ':'ツ','ャ':'ヤ','ュ':'ユ','ョ':'ヨ','っ':'つ','ゃ':'や','ゅ':'ゆ','ょ':'よ','ぁ':'あ','ぃ':'い','ぅ':'う','ぇ':'え','ぉ':'お'};
  const normJa=t=>[...t.normalize('NFKC')].map(c=>IG[c]||c).join('').replace(/[^\u3041-\u3096\u30a1-\u30fa\u30fc\u3400-\u9fff々0-9A-Za-z]/g,'');
  let JN=[],JG=new Map(),jaT=null,jaC=null;
  function agregarJa(L){JN=[];JG=new Map();for(const [n,id] of L){const m=normJa(n);if(!m)continue;const k=JN.length;JN.push([m,id,n]);const v=new Set(m);for(const c of v){let a=JG.get(c);if(!a)JG.set(c,a=[]);a.push(k)}}}
  function dentro(n,l){ // errores mínimos para encontrar el nombre dentro de lo leído
    let p=new Uint8Array(l.length+1),q=new Uint8Array(l.length+1);
    for(let i=1;i<=n.length;i++){q[0]=i;for(let j=1;j<=l.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(n[i-1]===l[j-1]?0:1));[p,q]=[q,p]}
    return Math.min(...p)}
  function parecidoJa(t){
    const l=normJa(t);if(l.length<2)return null;const c=new Map();
    for(const x of new Set(l)){const a=JG.get(x);if(!a)continue;const w=1/Math.log2(3+a.length);for(const k of a)c.set(k,(c.get(k)||0)+w)}
    const o=[...c].map(([k,v])=>[k,v/Math.sqrt(JN[k][0].length+2)]).sort((a,b)=>b[1]-a[1]).slice(0,120).map(([k])=>{const [m,id]=JN[k];return{id,m,s:1-dentro(m,l)/m.length-Math.max(0,l.length-m.length)*.05+Math.min(m.length,12)*.003}}).sort((a,b)=>b.s-a.s);
    if(!o.length)return null;const z=o.find(x=>x.id!==o[0].id&&!o[0].m.includes(x.m));
    return{id:o[0].id,nombre:o[0].m,s:Math.min(1,o[0].s),margen:o[0].s-(z?z.s:0),leido:t.trim(),ja:true}}
  // Cartas nuevas que no están en la lista: pregunta a Scryfall por los pedazos leídos y compara los nombres impresos
  async function enLineaJa(t,quien){
    const l=normJa(t).replace(/[0-9A-Za-z]/g,'');if(l.length<3||l.length>32)return null;
    if(/^(.)\1+$/.test(l.replace(/ー/g,'')||'aa'))return null;
    const crudo=t.normalize('NFKC').replace(/[^\u3041-\u3096\u30a1-\u30fa\u30fc\u3400-\u9fff々]/g,''),b=[];
    for(let i=0;i<crudo.length;i++){const k=/[\u3400-\u9fff]/.test(crudo[i])&&/[\u3400-\u9fff]/.test(crudo[i+1]||''),g=crudo.substr(i,k?2:/^[ァ-ヺー]{4}/.test(crudo.substr(i,4))?4:3);if(g.length>=(k?2:3)&&!/^ー+$/.test(g))b.push(g)}
    if(!b.length)return null;b.sort((x,y)=>y.length-x.length);
    const r=await fetch('https://api.scryfall.com/cards/search?unique=cards&order=released&q='+encodeURIComponent('lang:ja ('+[...new Set(b)].slice(0,14).map(g=>'name:'+g).join(' or ')+')'),{headers:{Accept:'application/json'}});if(!r.ok)return null;
    const o=[];for(const c of (await r.json()).data||[])for(const f of c.card_faces||[c]){const p=(f.printed_name||c.printed_name||'').replace(/[（(].*?[)）]/g,''),m=normJa(p);if(!m)continue;const id=quien(c.name.split(' // ')[0]);if(id==null)continue;o.push({id,p,m,s:1-dentro(m,l)/m.length-Math.max(0,l.length-m.length)*.05+Math.min(m.length,12)*.003})}
    o.sort((a,b)=>b.s-a.s);if(!o.length)return null;const z=o.find(x=>x.id!==o[0].id&&!o[0].m.includes(x.m));
    return{id:o[0].id,nombre:o[0].m,impreso:o[0].p,web:true,s:Math.min(1,o[0].s),margen:o[0].s-(z?z.s:0),leido:t,ja:true}}
  const mismaJa=(a,b,m)=>{const x=normJa(a||''),y=normJa(b||'');if(x.length<2||y.length<2)return false;const [c,l]=x.length<=y.length?[x,y]:[y,x];return c.length>=x.length*.6&&1-dentro(c,l)/c.length>=m};
  const sumaJa=(n,id)=>{const m=normJa(n);if(!m||JN.some(x=>x[0]===m&&x[1]===id))return;const k=JN.length;JN.push([m,id,n]);for(const c of new Set(m)){let a=JG.get(c);if(!a)JG.set(c,a=[]);a.push(k)}};
  // Junta varias lecturas de la misma carta: cada una acierta letras distintas. Cuenta solo las que caen en su lugar y si el largo calza.
  let AC=new Map(),lect=0,ACt=0,UL=[];
  // Un texto que sale parecido dos veces está bien leído: vale la pena buscarlo en línea
  function estable(t){const l=normJa(t).replace(/[0-9A-Za-z]/g,'');if(l.length<3||l.length>32)return null;const v=UL.some(u=>Math.abs(u.length-l.length)<=2&&1-dentro(l,u)/l.length>=.65);UL.push(l);if(UL.length>10)UL.shift();return v?t:null}
  const olvidaJa=()=>{AC=new Map();lect=0;UL=[]};
  const peL=c=>1/Math.log2(4+((JG.get(c)||[]).length));
  const m0=m=>/^[\u3041-\u30fc]+$/.test(m)?m.length*.7:m.length*.5; // una sola lectura tiene que haber visto al menos la mitad
  function juntaJa(t,largo){
    const l=normJa(t);if(!l)return null;if(Date.now()-ACt>9000)olvidaJa();ACt=Date.now();lect++;
    const vis=new Set();for(const c of new Set(l))for(const k of JG.get(c)||[]){if(vis.has(k))continue;vis.add(k);const m=JN[k][0];if(Math.abs(m.length-largo)>Math.max(1,largo*.22))continue;
      let mejor=null,mv=0;for(let o=-1;o<=3;o++){let b=[],v=0;for(let i=0;i<m.length;i++)if(l[i+o]===m[i]||l[i+o+1]===m[i]&&l[i+o]!==m[i+1]){b.push(i);v+=peL(m[i])}if(v>mv){mv=v;mejor=b}}
      if(!mejor)continue;let a=AC.get(k);if(!a)AC.set(k,a=Object.assign(new Uint8Array(m.length),{top:0}));if(mejor.length>a.top)a.top=mejor.length;for(const i of mejor)if(a[i]<250)a[i]++}
    const o=[];for(const [k,a] of AC){const [m,id]=JN[k];let v=0,T=0,n=0;for(let i=0;i<m.length;i++){const w=peL(m[i]);T+=w;if(a[i]){n++;v+=w*Math.min(1,.8+a[i]*.1)}}o.push({id,m,n,top:a.top,s:v/T-Math.abs(m.length-largo)*.02})}
    o.sort((a,b)=>b.s-a.s);if(!o.length)return null;const z=o.find(x=>x.id!==o[0].id),q=o[0];
    return{id:q.id,nombre:q.m,s:Math.min(1,q.s),margen:q.s-(z?z.s:0),n:q.n,leido:t,ja:true,junta:true,firme:q.top>=Math.max(2,Math.ceil(m0(q.m)))&&(q.n>=4&&(q.s>=.62&&q.s-(z?z.s:0)>=.18||q.s>=.8&&q.s-(z?z.s:0)>=.12)||q.n===3&&q.s>=.85&&q.s-(z?z.s:0)>=.2)}}
  function prepararJa(){
    if(jaC)return jaC;
    return jaC=(async()=>{await preparar();
      if(!JN.length)agregarJa(await (await fetch('japones.json')).json());
      const b=new URL('ocr/',location.href).href,w=await Tesseract.createWorker('jpn',1,{workerPath:b+'worker.min.js',corePath:b,langPath:b,workerBlobURL:false,gzip:true,cacheMethod:'none'});
      await w.setParameters({tessedit_pageseg_mode:'7',user_defined_dpi:'200'});return jaT=w})().catch(e=>{jaC=null;throw e})}
  const L3=document.createElement('canvas');let vez=0;
  function chica(c){L3.width=Math.round(c.width*.55)+20;L3.height=Math.round(c.height*.55)+16;const x=L3.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,L3.width,L3.height);x.imageSmoothingQuality='high';x.drawImage(c,10,8,c.width*.55,c.height*.55);return L3}
  async function leer(src,x,y,w,h,inv,sua,ja){
    const ch=ja&&vez++%2;
    const t=ja?await prepararJa():await preparar();let mejor=null,fijo=null;const L=[];
    for(const r of renglones(src,x,y,w,h,inv,sua,ja?3:2,ja)){
      const q=await t.recognize(ch?chica(franja(src,x,y,r,inv,ja)):franja(src,x,y,r,inv,ja),{},{text:true,blocks:false});const l=q.data.text.replace(/\n/g,' ').trim();if(l.length<(ja?2:3))continue;L.push(l);
      let p=ja?parecidoJa(l):parecido(l);if(ja&&!(p&&probable(p))){const j=juntaJa(l,(r.x1-r.x0-r.cap*.65)/(r.cap*1.1));if(j&&j.firme)p=j;else if(p)p.j=j;fijo=fijo||estable(l)}if(p&&(!mejor||p.junta||p.s>mejor.s)){mejor=p;p.sitio={x:x+r.x0*r.e,y:y+(r.by+(r.x0-r.bx)*r.m)*r.e,m:r.m,cap:r.cap*r.e}}if(mejor&&seguro(mejor))break;
    }
    return {mejor,texto:L.join(' | '),fijo};
  }
  // Edición: lee el código y el número de abajo a la izquierda y los compara con las ediciones que existen de esa carta.
  const dig=s=>s.replace(/[OoQD]/g,'0').replace(/[Il|!]/g,'1').replace(/[Ss]/g,'5').replace(/[Bb]/g,'8').replace(/[Zz]/g,'2');
  const letra=s=>s.toUpperCase().replace(/0/g,'O').replace(/1/g,'I').replace(/5/g,'S').replace(/8/g,'B').replace(/2/g,'Z');
  function calza(txts,E){ // devuelve el índice de la edición, o -1. calza.set queda con las que comparten código.
    const nums=new Set(),cods=new Set(),fuertes=[];calza.set=[];
    for(const l of txts){const f=l.match(/^\W*([A-Za-z0-9|!]{3,4})\W+(E\s?N|E\s?[lI1]|ES|SP|JP|JA|S[pP]|EM)\b/);if(f)fuertes.push(letra(f[1]));
      for(let t of l.split(/[^A-Za-z0-9|!]+/)){if(!t)continue;if(t.length>=3&&t.length<=4&&!/[a-z]/.test(t.replace(/l/g,'I')))cods.add(letra(t));const u=t.replace(/^[MRUCTLSmruct](?=[0-9OoIl|]{3,4}$)/,''),d=dig(u);if(/^\d{1,4}$/.test(d)&&/\d/.test(u))nums.add(String(+d))}}
    const R=E.map((e,i)=>{const nu=String(e[1]).replace(/\D/g,'');return {i,n:nums.has(String(+nu)),c:cods.has(letra(e[0])),k:letra(e[0]),l:nu.length}});
    if(!R.some(r=>r.c)&&fuertes.length){const K=[...new Set(R.map(r=>r.k))].filter(k=>fuertes.some(f=>f.length===k.length&&lev(f,k,1)<=1));if(K.length===1)R.forEach(r=>{r.c=r.k===K[0]})}
    const sc=R.filter(r=>r.c),dos=sc.filter(r=>r.n);if(new Set(sc.map(r=>r.k)).size===1)calza.set=sc.map(r=>r.i);
    if(dos.length===1)return dos[0].i;if(dos.length)return -1;
    if(sc.length)return sc.length===1?sc[0].i:-1;
    return -1;
  }
  async function edicion(src,W,H,sitio,ancho,E){
    if(!E||!E.length)return -1;const t=await preparar(),alto=ancho*88/63;
    const x0=sitio.x-ancho*.075,yb=sitio.y+alto*.86-(sitio.m*0),x=Math.max(0,x0-ancho*.03),y=Math.min(H-40,Math.max(0,yb-alto*.10)),w=Math.min(W-x,ancho*.56),h=Math.min(H-y,alto*.185);
    if(w<60||h<30)return -1;const tx=[];
    for(const [inv,sua] of [[true,false],[false,false],[true,true]]){
      for(const r of renglones(src,x,y,w,h,inv,sua,5)){const q=await t.recognize(franja(src,x,y,r,inv),{},{text:true,blocks:false});const l=q.data.text.replace(/\n/g,' ').trim();if(l.length>2)tx.push(l)}
      const k=calza(tx,E);if(k>=0){edicion.leido=tx;return k}
    }
    edicion.leido=tx;return -1;
  }
  // Foto completa: prueba varias franjas de arriba hacia abajo.
  async function foto(src,W,H,avisar){
    let mejor=null;
    const zonas=[];for(const f of [[0,.13],[.08,.22],[.18,.32],[.28,.42],[.38,.54],[.5,.66],[.62,.8]])zonas.push(f);
    for(const [inv,sua] of [[false,false],[true,false],[false,true]])for(const [a,b] of zonas){
      if(avisar)avisar();
      const r=await leer(src,0,H*a,W,H*(b-a),inv,sua);
      if(r.mejor&&(!mejor||r.mejor.s>mejor.s))mejor=r.mejor;
      if(mejor&&seguro(mejor))return mejor;
    }
    if(mejor&&probable(mejor))return mejor;
    try{olvidaJa();for(const sua of [false,true])for(const [a,b] of zonas){if(avisar)avisar();const r=await leer(src,0,H*a,W,H*(b-a),false,sua,true);if(r.mejor&&probable(r.mejor))return r.mejor}}catch(e){}
    return mejor;
  }
  const seguro=p=>p.web?probable(p):p.junta?p.firme:p.ja?p.nombre.length>=4&&p.s>=.92&&p.margen>.05:p.s>=.9&&p.nombre.length>=5&&p.margen>.02;
  const kana=m=>/^[\u3041-\u30fc]+$/.test(m);
  const probable=p=>p.web?p.nombre.replace(/ー/g,'').length>=3&&p.s>=(p.nombre.length<6?(kana(p.nombre)?.92:.78):.7)&&p.margen>.1:p.junta?p.firme:p.ja?p.nombre.length>1&&(p.nombre.length<4?p.s>=.98:p.s>=(p.nombre.length<6?(kana(p.nombre)?.9:.72):.65))&&p.margen>.08:p.s>=(p.nombre.length<6?.95:.8)&&p.margen>.02;
  const exacto=t=>{const n=norm(t);if(!n)return null;for(const [m,id] of N)if(m===n)return id;return null};
  return {mismaJa,olvidaJa,sumaJa,enLineaJa,get listoJa(){return !!jaT},agregarJa,parecidoJa,prepararJa,norm,exacto,agregar,limpiar,buscar,parecido,preparar,leer,edicion,calza,foto,seguro,probable,get n(){return N.length}};
})();
