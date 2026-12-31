// Convierte el texto de la carta en jugadas: qué pasa solo, qué activas tú y qué está siempre.
const Explica=(()=>{
  // clave visible, patrón, explicación
  const K=[
    ['Vuela',/\bvuelan?\b|habilidad(es)? de volar|\by volar\b/i,'Solo la bloquean criaturas que vuelan o tienen alcance.'],
    ['Alcance',/\balcance\b/i,'Puede bloquear criaturas que vuelan.'],
    ['Arrolla',/\barroll(a|an|ar)\b/i,'Si la bloquean, el daño que sobra pasa al jugador.'],
    ['Prisa',/\bprisa\b/i,'Puede atacar y girarse el mismo turno en que entra.'],
    ['Vigilancia',/\bvigilancia\b/i,'Ataca sin girarse, así que igual puede bloquear después.'],
    ['Vínculo vital',/vínculo vital/i,'El daño que hace también te lo suma en vidas.'],
    ['Toque mortal',/toque mortal/i,'Cualquier daño que le haga a una criatura la destruye.'],
    ['Daña dos veces',/daña dos veces|dañar dos veces/i,'Hace daño antes que las demás y después otra vez.'],
    ['Daña primero',/daña primero|dañar primero/i,'Hace su daño de combate antes. Si mata, no recibe daño de vuelta.'],
    ['Amenaza',/\bamenaza\b/i,'Tienen que bloquearla entre dos criaturas o más.'],
    ['Indestructible',/indestructible/i,'Ni el daño ni «destruye» la matan. Sí la sacan el exilio, el sacrificio o dejarla en resistencia 0.'],
    ['Antimaleficio',/antimaleficio/i,'Tus rivales no pueden elegirla como objetivo. Tú sí.'],
    ['Velo',/\bvelo\b/i,'Nadie puede elegirla como objetivo, ni siquiera tú.'],
    ['Rebatir',/\brebatir\b/i,'Si un rival la elige como objetivo, tiene que pagar ese costo o su hechizo se contrarresta.'],
    ['Destello',/\bdestello\b/i,'La puedes lanzar cuando podrías lanzar un instantáneo, también en turno rival.'],
    ['Defensor',/\bdefensora?\b/i,'No puede atacar.'],
    ['Destreza',/\bdestreza\b/i,'Cada vez que lanzas un hechizo que no es de criatura, obtiene +1/+1 por ese turno.'],
    ['Protección',/protección contra/i,'Nada de esa cualidad puede hacerle daño, anexársele, bloquearla ni elegirla como objetivo.'],
    ['Equipar',/^equipar|\bequipar\b/i,'Pagas ese costo para ponérsela a una criatura tuya. Solo en tu turno, en fase principal.'],
    ['Tripular',/\btripular\b/i,'Giras criaturas tuyas que sumen esa fuerza y el Vehículo pasa a ser criatura por este turno.'],
    ['Ciclo',/\bciclo\b|\bciclo de/i,'Pagas el costo y la descartas desde tu mano para robar una carta (o buscar lo que diga).'],
    ['Estímulo',/estímulo|estimulad[oa]/i,'Costo extra opcional. Si lo pagas al lanzarla, hace más.'],
    ['Retrospectiva',/retrospectiva/i,'La puedes lanzar desde tu cementerio por ese costo. Después se exilia.'],
    ['Aterrizaje',/aterrizaje/i,'Pasa cada vez que una tierra tuya entra a la mesa.'],
    ['Convocar',/\bconvocar\b/i,'Puedes girar criaturas tuyas para ayudar a pagarla.'],
    ['Afinidad',/\bafinidad\b/i,'Cuesta {1} menos por cada permanente tuyo de ese tipo.'],
    ['Cascada',/\bcascada\b/i,'Al lanzarla, exilias cartas de arriba hasta una más barata que no sea tierra y puedes lanzarla gratis.'],
    ['Persistir',/^persistir/i,'Si muere sin contadores -1/-1, vuelve con uno.'],
    ['Extorsión',/extorsi[oó]n|extorsionar/i,'Cada vez que lanzas un hechizo puedes pagar {W/B}: cada rival pierde 1 vida y tú ganas eso.'],
    ['Infectar',/\binfectar\b/i,'Daña a criaturas con contadores -1/-1 y a jugadores con veneno. Con 10 de veneno se pierde.'],
    ['Tóxico',/\btóxic[oa]\b/i,'Si le hace daño de combate a un jugador, además le pone esos contadores de veneno. Con 10 se pierde.'],
    ['Adivinar',/\badivina(r|s)?\b/i,'Miras esa cantidad de cartas de arriba de tu mazo y dejas cada una arriba o abajo.'],
    ['Escrutar',/\bescruta(s|r)?\b|\bvigila(s|r)? \d|\bvigila(r|s)?\b(?! ?ncia)/i,'Miras esa cantidad de cartas de arriba de tu mazo y dejas cada una arriba o en el cementerio.'],
    ['Contador de mejora',/contador(es)? de mejora/i,'Cada uno sobre un Equipo le da +1/+0 a la criatura equipada.'],
    ['Confabular',/\bconfabula/i,'Robas una carta y descartas una. Si la que descartaste no era tierra, la criatura recibe un contador +1/+1.'],
    ['Explorar',/\bexplora\b/i,'Muestras la carta de arriba. Si es tierra, va a tu mano. Si no, la criatura recibe un contador +1/+1 y dejas la carta arriba o en el cementerio.'],
    ['Ferocidad',/\bferocidad\b/i,'Solo cuenta si controlas una criatura con fuerza de 4 o más.'],
    ['Improvisar',/\bimprovisar\b/i,'Puedes girar artefactos tuyos para ayudar a pagarla.'],
    ['Contemplar',/\bcontempla/i,'Eliges uno de ese tipo que controles o muestras una carta de ese tipo de tu mano.'],
    ['Moler',/\bmuel(e|as|a|es)\b|\bmoler\b|\bmolid[oa]/i,'Cartas de arriba del mazo van al cementerio.'],
    ['Proliferar',/\bprolifera/i,'Eliges permanentes o jugadores con contadores y les sumas uno de cada tipo que ya tengan.'],
    ['Incitar u hostigar',/\bhostiga|\bincita/i,'Esa criatura tiene que atacar en cada combate, y a otro jugador que no seas tú si puede.'],
    ['Luchar',/\blucha(n|r)?\b/i,'Las dos criaturas se hacen daño igual a su fuerza.'],
    ['Alistar',/\brecluta(s|r)?\b|\balistas?\b/i,'Robas una carta y descartas una. Si la que descartaste no era tierra, creas un Soldado Humano blanco 1/1.'],
    ['Enrolar',/\bamasa|\benrolas?\b/i,'Pones esa cantidad de contadores +1/+1 en un Ejército tuyo. Si no tienes, primero creas uno 0/0.'],
    ['Historiado',/historiad[oa]|historia sempiterna/i,'Si controlas tres o más artefactos, legendarias o Sagas, tienes una historia sempiterna por el resto de la partida.'],
    ['Empoderar a Jace',/empodera a Jace/i,'Pones esa lealtad en una ficha de Jace tuya. Si no tienes, primero la creas. Esa ficha tiene -1: escruta 1, y -3: roba una carta.'],
    ['Contador de aturdimiento',/contador(es)? de aturdimiento/i,'La próxima vez que se fuera a enderezar, en vez de eso pierde un contador.'],
    ['Monarca',/\bmonarca\b/i,'Al terminar su turno, el monarca roba una carta. Si te hacen daño de combate, ese jugador pasa a serlo.'],
    ['Tesoro',/\btesoros?\b/i,'Artefacto que giras y sacrificas para agregar un maná de cualquier color.'],
    ['Comida',/fichas? de comida/i,'Artefacto: pagas {2}, lo giras y lo sacrificas para ganar 3 vidas.'],
    ['Pista',/fichas? de pista|\binvestiga/i,'Artefacto: pagas {2} y lo sacrificas para robar una carta.'],
    ['Sangre',/fichas? de sangre/i,'Artefacto: pagas {1}, lo giras, descartas una carta y lo sacrificas para robar una.'],
    ['Exiliar',/\bexili(a|ar|as|e|en|ada|ado|adas|ados)\b/i,'Sale de la partida. No va al cementerio, así que cuesta mucho más recuperarla.'],
    ['Salir de fase',/sale(n)? de fase|fuera de fase/i,'Es como si no existiera hasta que vuelva a empezar el turno de su dueño.'],
    ['Eminencia',/\beminencia\b/i,'Funciona aunque tu comandante siga en la zona de mando.'],
    ['Escuadrón',/\bescuadrón\b/i,'Puedes pagar ese costo las veces que quieras. Por cada vez, entra una copia más.'],
    ['Metamorfosis',/\bmetamorfosis\b/i,'La puedes lanzar boca abajo como una 2/2 por {3} y darla vuelta después pagando ese costo.'],
    ['Camaradería o compañero',/\bcompañeros?\b(?! de manada)/i,'Si las dos lo tienen, puedes jugar con dos comandantes.'],
    ['Deslumbrar o intimidar',/\bintimidar?\b/i,'Solo la bloquean criaturas artefacto o que compartan color con ella.'],
  ];
  const sinRec=s=>s.replace(/\s*\([^()]*(\([^()]*\)[^()]*)*\)/g,'').trim();
  function simple(s){
    return s
      .replace(/criatura objetivo que controla un oponente/g,'criatura objetivo RIVALX')
      .replace(/\b([Ll])a criatura objetivo que controlas/g,(m,l)=>(l==='L'?'U':'u')+'na criatura tuya que elijas')
      .replace(/\b([Ll])a criatura objetivo RIVALX/g,(m,l)=>(l==='L'?'U':'u')+'na criatura rival que elijas').replace(/RIVALX/g,'que controla un rival')
      .replace(/\b([Ll])a criatura objetivo/g,(m,l)=>(l==='L'?'U':'u')+'na criatura que elijas')
      .replace(/\b([Ee])l oponente objetivo/g,(m,l)=>(l==='E'?'U':'u')+'n rival que elijas').replace(/\bal oponente objetivo/g,'a un rival que elijas').replace(/\bdel oponente objetivo/g,'de un rival que elijas')
      .replace(/\b([Ee])l jugador objetivo/g,(m,l)=>(l==='E'?'U':'u')+'n jugador que elijas').replace(/\bal jugador objetivo/g,'a un jugador que elijas').replace(/\bdel jugador objetivo/g,'de un jugador que elijas')
      .replace(/\b([Ee])l permanente objetivo/g,(m,l)=>(l==='E'?'U':'u')+'n permanente que elijas').replace(/\b([Ee])l hechizo objetivo/g,(m,l)=>(l==='E'?'U':'u')+'n hechizo que elijas')
      .replace(/que controlan tus oponentes/g,'de tus rivales').replace(/que controla un oponente/g,'de un rival')
      .replace(/\b(entren?|entra|entró|entran) al campo de batalla/g,'$1').replace(/\ben juego\b/g,'en la mesa')
      .replace(/\bel campo de batalla/g,'la mesa').replace(/\bal campo de batalla/g,'a la mesa').replace(/\bdel campo de batalla/g,'de la mesa')
      .replace(/hasta el final del turno/g,'por este turno').replace(/[Hh]asta el final de tu próximo turno/g,m=>m[0]==='H'?'Hasta que termine tu próximo turno':'hasta que termine tu próximo turno')
      .replace(/de la parte superior de tu biblioteca/g,'de arriba de tu mazo').replace(/en la parte superior de tu biblioteca/g,'arriba de tu mazo').replace(/en el fondo de tu biblioteca/g,'al fondo de tu mazo')
      .replace(/la primera carta de tu biblioteca/g,'la carta de arriba de tu mazo').replace(/las primeras (\S+) cartas de tu biblioteca/g,'las $1 cartas de arriba de tu mazo')
      .replace(/\btu biblioteca/g,'tu mazo').replace(/\bsu biblioteca/g,'su mazo').replace(/\bde la biblioteca/g,'del mazo').replace(/\ba la biblioteca/g,'al mazo').replace(/\bla biblioteca/g,'el mazo')
      .replace(/valor de maná|coste de maná convertido/g,'costo total').replace(/\bcostes\b/g,'costos').replace(/\bcoste\b/g,'costo')
      .replace(/(gana|ganan|tiene|tienen) la habilidad de /g,'$1 ').replace(/(gana|ganan|tiene|tienen) las habilidades de /g,'$1 ').replace(/con la habilidad de volar/g,'que vuela')
      .replace(/hace a ([^.]*?) una cantidad de daño igual a/g,'le hace daño a $1 igual a').replace(/una cantidad de vidas igual a/g,'tantas vidas como')
      .replace(/([Aa])l comienzo de tu mantenimiento/g,'$1l empezar tu turno, antes de robar').replace(/([Aa])l comienzo de tu paso final/g,'$1l terminar tu turno').replace(/([Aa])l comienzo del próximo paso final/g,'$1l próximo final de turno').replace(/([Aa])l comienzo de cada paso final/g,'$1l terminar cada turno').replace(/([Aa])l comienzo del combate en tu turno/g,'$1l empezar tu combate')
      .replace(/([Ss])iempre que/g,(m,l)=>(l==='S'?'C':'c')+'ada vez que')
      .replace(/,? donde X es/g,'. X es').replace(/Activa (esta habilidad|esto) solo como un conjuro\.?/g,'Solo en tu turno, en fase principal.').replace(/\boponentes\b/g,'rivales').replace(/\boponente\b/g,'rival')
      .replace(/un rival que elijas pierde/g,'un rival que elijas pierde');
  }
  const VERBO=/\b(entren?|muera[ns]?|ataques?|ataquen|bloqueen?|robes?|roben|lances?|juegues?|haga[ns]?|ganes?|ganen|pierda[ns]?|descartes?|sacrifiques?|gire[ns]?|deje[ns]?|ponga[ns]?|vaya[ns]?|sea[ns]?|reciba[ns]?|actives?|busques?|se convierta[ns]?|cree[ns]?|exilies?|explore|cause[ns]?|equipe[ns]?|comienzo|principio|inicio|final|regrese[ns]?|transforme|endereces?|enderece[ns]?|elija[ns]?|abandone|quede|resuelva|copies?|tengas?|cicles?|muelas?|muela[ns]?|prolifere[ns]?|vigiles?|adivines?)\b/i;
  function corta(s,nombres){
    let t=s;nombres.forEach((n,i)=>{t=t.split(n).join('\u0001'+String.fromCharCode(65+i))});
    let i=-1,prof=0,q=false;
    for(let j=0;j<t.length;j++){const c=t[j];if(c==='"'||c==='“'||c==='”')q=!q;if(q)continue;
      if(c===','&&VERBO.test(t.slice(0,j))&&!/^,\s*(\S+\s){0,3}(o|y|u)\s/.test(t.slice(j).split(',').slice(0,2).join(',').slice(0,28))){i=j;break}}
    const vuelve=x=>x.replace(/\u0001([A-Z])/g,(m,l)=>nombres[l.charCodeAt(0)-65]);
    return i<0?[null,s]:[vuelve(t.slice(0,i)),vuelve(t.slice(i+1).trim())];
  }
  const May=s=>s&&s[0].toUpperCase()+s.slice(1);
  function bloques(cara){
    const [en,es,tipo,,,txt]=cara,B=[];const hechizo=/instantáneo|conjuro|instant|sorcery/i.test(tipo);
    const nom=[es,es&&es.split(',')[0],en,en.split(',')[0]].filter(Boolean).filter(x=>x.includes(',')||x.length>3).sort((a,b)=>b.length-a.length).slice(0,6);
    for(const l0 of txt.replace(/([a-záéíóúñ)"”]\.)(?=[A-ZÁÉÍÓÚ][a-záéíóúñ])/g,'$1\n').split('\n')){
      const l=sinRec(l0);if(!l)continue;let m;
      if(m=l.match(/^((?:[IVX]+)(?:, ?[IVX]+)*) ?[—–-] ?(.+)$/)){B.push({t:'cap',tag:'Capítulo '+m[1],ef:simple(m[2])});continue}
      if(m=l.match(/^\[?([+\-−–]?(?:\d+|X))\]?: ?(.+)$/)){B.push({t:'tu',tag:'Lealtad '+m[1].replace(/[−–]/,'-'),ef:simple(m[2]),nota:'Una sola habilidad de lealtad por turno, en tu fase principal.'});continue}
      if(/^[•*]/.test(l)){const u=B[B.length-1];const x=simple(l.replace(/^[•*]\s*/,''));if(u&&u.op)u.op.push(x);else if(u&&/elige|elegid/i.test(u.ef))u.op=[x];else B.push({t:hechizo?'ya':'fijo',tag:'Opción',ef:x});continue}
      if(l.length<70&&!/\{T\}:/.test(l)&&l.replace(/\.$/,'').split(/, | y /).every(p=>p.length<34&&K.some(k=>{const x=p.trim().match(k[1]);return x&&x.index===0}))&&!/ (que|cada|una|la) /.test(l)){B.push({t:'hab',tag:'Habilidades',ef:l.replace(/\.$/,'')});continue}
      let pre='',r=l;if((m=l.match(/^([A-ZÁÉÍÓÚÑ][a-záéíóúñ ]{2,28}) [—–-] (.+)$/))){pre=m[1];r=m[2]}
      const q=r.search(/["“]/),c=r.indexOf(': ');
      if(c>0&&(q<0||c<q)&&/\{|sacrifi|descart|discard|pag|pay|exil|gir|tap |remo?v|quit/i.test(r.slice(0,c))&&c<130){
        const cos=r.slice(0,c),ef=r.slice(c+2),soloC=/Activa esta habilidad solo como un conjuro|como un conjuro|solo durante tu turno/i.test(ef),mana=/^(Agrega|Agregas|Add)/i.test(ef);
        B.push({t:mana?'mana':'tu',tag:mana?'Da maná':'La activas tú',pre,cos:May(simple(cos)),ef:May(simple(ef)),nota:mana?'':soloC?'':'Cuando quieras, también en turno rival.'});continue}
      if(/^(When|Whenever|At the (beginning|end))\b/.test(r)){const k=r.search(/, (?!or |and )/);B.push({t:'sola',tag:'Pasa sola',pre,con:k>0?r.slice(0,k):'',ef:May(k>0?r.slice(k+2):r)});continue}
      if(/^(Cuando|Siempre que|Al comienzo|Al principio|Al inicio|Al final|La primera vez|Cada vez|En cuanto)/.test(r)){
        const [co,ef]=corta(r,nom);B.push({t:'sola',tag:'Pasa sola',pre,con:co?simple(co):'',ef:May(simple(ef))});continue}
      B.push({t:hechizo?'ya':'fijo',tag:hechizo?'Al jugarla':'Siempre activo',pre,ef:May(simple(r))});
    }
    return B;
  }
  const claves=txt=>K.filter(k=>k[1].test(txt)).map(k=>[k[0],k[2]]);
  function cuando(tipo,txt){
    if(/instant/i.test(tipo))return 'Juégala cuando quieras, también en el turno de un rival.';
    if(/(^|\n)[^\n:.]*\b[Dd]estello\b/.test(txt.split('\n')[0]||''))return 'Tiene destello: juégala cuando quieras, también en turno rival.';
    if(/tierra|^land/i.test(tipo))return 'Es tu tierra del turno: una por turno, en tu fase principal.';
    return 'Juégala en tu turno, en fase principal.';
  }
  return {bloques,claves,cuando,simple};
})();
