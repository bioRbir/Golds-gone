/** Tickets de la compra: convierte lo que lee el lector en productos y compara sus precios. Sin pantalla ni red. */
const plain=s=>String(s||'').toUpperCase().normalize('NFD').replace(/(?!\u0303)[\u0300-\u036f]/g,'').normalize('NFC');
/** El lector no conoce la Ñ: estas palabras de supermercado se arreglan solas. */
const spell=[['PINA','PIÑA'],['PINAS','PIÑAS'],['PINON','PIÑÓN'],['PINONES','PIÑONES'],['LASANA','LASAÑA'],['LASANAS','LASAÑAS'],['BOLONESA','BOLOÑESA'],['PANAL','PAÑAL'],['PANALES','PAÑALES'],['PANUELO','PAÑUELO'],['PANUELOS','PAÑUELOS'],['CHAMPINON','CHAMPIÑÓN'],['CHAMPINONES','CHAMPIÑONES'],['CANA','CAÑA'],['ESPANA','ESPAÑA'],['ESPANOL','ESPAÑOL'],['ESPANOLA','ESPAÑOLA'],['PEQUENO','PEQUEÑO'],['PEQUENA','PEQUEÑA'],['NINO','NIÑO'],['NINOS','NIÑOS'],['MONTANA','MONTAÑA'],['BANO','BAÑO'],['UNAS','UÑAS'],['LENA','LEÑA'],['CASTANA','CASTAÑA'],['CASTANAS','CASTAÑAS'],['RINON','RIÑÓN'],['RINONES','RIÑONES'],['JALAPENO','JALAPEÑO'],['JALAPENOS','JALAPEÑOS'],['BUNUELO','BUÑUELO'],['BUNUELOS','BUÑUELOS'],['ALINO','ALIÑO'],['ALINADA','ALIÑADA'],['ALINADAS','ALIÑADAS'],['CARINENA','CARIÑENA'],['MANCHEGO','MANCHEGO']];
const fixes=new Map(spell);
export const productKey=s=>plain(s).replace(/Ñ/g,'N').replace(/[^A-Z0-9,%]+/g,' ').trim();
/** Un precio escrito en el ticket, en céntimos. Acepta «1,15», «1.15», «1:15» y «0.,85». */
export function readPrice(text){const m=/^\D{0,1}(\d{1,3})[.,:;]{1,2}(\d{2})\D{0,1}$/.exec(String(text||'').replace(/\s/g,'').replace(/^[QO](?=[.,:;])/,'0'));return m?Number(m[1])*100+Number(m[2]):null}
/** Si se ha perdido la coma, vale otra lectura o las mismas cifras: «160» es 1,60. */
const priceOf=r=>r?readPrice(r.text)??(r.other||[]).map(readPrice).find(v=>v!==null)??(/^\D?\d{3,4}\D?$/.test(r.text)?Number(r.text.replace(/\D/g,'')):null):null;
const unitWord='(?:KG|K6|K9|KQ|KGS)',weightRow=new RegExp(`^\\D?(\\d{1,2})\\s?[.,:;]\\s?(\\d{3})\\s*${unitWord}`,'i');
const clean=s=>s.replace(/^[^A-Z0-9ÁÉÍÓÚÑ]+/i,'').replace(/[^A-Z0-9ÁÉÍÓÚÑ.%)]+$/i,'').replace(/\s+/g,' ').trim();
/** Palabras corrientes del súper y letras que el lector confunde: «POLLU» es POLLO y «HICRO» es MICRO. */
const usual=new Set('ACEITE AGUA AJO ALCALINA ALUMINIO ARROZ ATUN AVENA AZUCAR BACON BAYETAS BEBIDA BIO BLANCAS BLANCO BLANQUEADOR BOCADOS BOLSA BOLSAS BRICK BURGER CACAHUETE CAFE CALABACIN CALDO CANELA CARNE CEBOLLA CERDO CERVEZA CHICLE CIERRA CHOCOLATE CLARO COCINA COLAGENO CONEJO CREMA DENTIFRICO DESCAFEINADO DETERGENTE ENSALADA ENTERA ESPINACAS FIDEOS FILETE FREGONA FRESAS FRITO FRUTOS GALLETA GALLETAS GAMBAS GARBANZO GEL HARINA HELADO HELICES HERMETICO HIGO HIGIENICO HOJA HOJAS HUEVOS INTEGRAL JABON JAMON JUDIAS KETCHUP LAUREL LECHE LECHUGA LEJIA LENTEJA LIMON LIMPIADOR LONCHAS LOTE MACARRON MANTEQUILLA MANZANA MAYONESA MERLUZA MERMELADA MICRO MIEL MINI MIXTA MOLIDA NARANJA NATURAL ONION PALITO PAN PAPEL PATATA PATATAS PAVO PEPINO PERA PIMENTON PIMIENTO PINZAS PIPAS PIZZA PLASTICO PLATANO POLLO POLVO PRINGLES PUERRO QUESO REBOZADA RECIPIENTES ROLLO ROMERO ROPA SACARINA SALCHICHAS SALMON SALSA SEMI SERVIL SNACK SOBRES SOLOMILLO SOPA SUAVIZANTE SECOS TARTA TERNERA TOMATE TORTA TORTILLA TRIGO TRIPLE UVA VACUNO VEGETAL VINAGRE VIRGEN YOGUR ZANAHORIA ZERO ZUMO'.split(' ')),alike=['UO','HM','HN','TI','IL','FT','PF','RB','KH','CG','QO','YV','EF','PR'];
const accents=new Map('acción atún azúcar café calabacín champú colágeno dentífrico fácil hélices hermético higiénico jabón jamón judías lejía limón línea macarrón melocotón orégano pimentón plástico plátano plátanos salmón sésamo'.split(' ').map(w=>[plain(w),w]));
const repair=w=>{const p=plain(w);if(fixes.has(p))return fixes.get(p);if(p.length<4||usual.has(p)||!/^[A-Z]+$/.test(p))return w;for(const good of usual){if(good.length!==p.length)continue;const d=[...p].flatMap((c,i)=>c===good[i]?[]:[c+good[i]]);if(d.length===1&&alike.some(a=>a===d[0]||a===d[0][1]+d[0][0]))return good}return w};
const nice=s=>clean(s).replace(/([A-ZÑ]{3,})(\d)/gi,'$1 $2').replace(/(\d)([A-ZÑ]{4,})/gi,'$1 $2')// «PIZZA POLLO BACON» se guarda como «Pizza pollo bacon», con sus tildes; los códigos y medidas se quedan igual.
 .replace(/([A-ZÑ])[.,](?=[A-ZÑ]{2})/gi,'$1. ').replace(/(^|\s)IL(?=\s|$)/g,'$11L').split(' ').map(repair).map(w=>/\d/.test(w)?w:w.split(/([\/-])/).map(p=>accents.get(plain(p))||p.toLocaleLowerCase('es')).join('')).join(' ').replace(/^\p{L}/u,c=>c.toLocaleUpperCase('es'));
const near=(a,b)=>{if(a===b)return 0;if(Math.abs(a.length-b.length)>2)return 9;let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let prev=row[0];row[0]=i;for(let j=1;j<=b.length;j++){const t=row[j];row[j]=Math.min(row[j]+1,row[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=t}}return row[b.length]};
const numbers=s=>s.replace(/[^0-9]+/g,' ').trim();
/** ¿Es el mismo producto aunque el lector haya cambiado una letra? Los números tienen que coincidir. */
export function sameProduct(a,b){const x=productKey(a),y=productKey(b);if(x===y)return true;const n=Math.min(x.length,y.length);return n>=7&&numbers(x)===numbers(y)&&near(x.replaceAll(' ',''),y.replaceAll(' ',''))<=(n>=13?2:1)}

/** Junta las letras sueltas en renglones: cada precio con su producto, aunque el papel esté curvado. */
function pairUp(names,prices){
 if(!names.length||!prices.length)return new Map();const mid=a=>[...a].sort((x,y)=>x-y)[a.length>>1]??0,pitch=mid(prices.slice(1).map((p,i)=>p.y-prices[i].y).filter(v=>v>0))||names[0].h*1.2,skip=.62*pitch;
 const close=(list,y,n)=>[...list].sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y)).slice(0,n),long=names.filter(n=>n.x2-n.x>n.h*4),tilt=n=>mid(close(long,n.y,7).map(l=>(l.y2-l.y)/(l.x2-l.x)));
 // Emparejar en orden, sin cruzar renglones, dejando sueltos los que no encajan.
 const match=where=>{const N=names.length,P=prices.length,cost=Array.from({length:N+1},()=>new Float64Array(P+1).fill(Infinity)),from=Array.from({length:N+1},()=>new Uint8Array(P+1));cost[0][0]=0;
  for(let i=0;i<=N;i++)for(let j=0;j<=P;j++){if(i&&cost[i-1][j]+skip<cost[i][j]){cost[i][j]=cost[i-1][j]+skip;from[i][j]=1}if(j&&cost[i][j-1]+skip<cost[i][j]){cost[i][j]=cost[i][j-1]+skip;from[i][j]=2}if(i&&j){const d=Math.abs(where[i-1]-prices[j-1].y);if(cost[i-1][j-1]+d<cost[i][j]){cost[i][j]=cost[i-1][j-1]+d;from[i][j]=3}}}
  const pairs=[];for(let i=N,j=P;i||j;){const f=from[i][j];if(f===3){pairs.push([names[i-1],prices[j-1]]);i--;j--}else if(f===1)i--;else j--}return {pairs,cost:cost[N][P]}};
 // Se prueban varias inclinaciones de partida, se corrige la curva con lo aprendido y gana la que mejor encaja.
 const x=mid(prices.map(p=>p.x)),usual=mid(long.map(l=>(l.y2-l.y)/(l.x2-l.x)));let best=null;
 for(const start of [n=>n.y+(x-n.x)*tilt(n),n=>n.y+(x-n.x)*usual,n=>n.y,n=>n.y+(x-n.x)*tilt(n)/2,n=>n.y+(x-n.x)*tilt(n)+pitch/3,n=>n.y+(x-n.x)*tilt(n)-pitch/3]){let where=names.map(start);
  for(let turn=0;turn<4;turn++){const m=match(where);if(!best||m.cost<best.cost-1e-6)best=m;const seen=m.pairs.map(([n,p])=>({y:n.y,off:p.y-n.y}));if(!seen.length)break;where=names.map(n=>n.y+mid(close(seen,n.y,7).map(s=>s.off)))}}
 return new Map(best.pairs)}

const yearNow=()=>new Date().getFullYear();
/** La fecha del ticket: «29/12/2026» o, si no hay otra, con el año corto, «29/12/26». */
function findDate(list){const ok=(d,m,y)=>m>=1&&m<=12&&d>=1&&d<=new Date(y,m,0).getDate()?`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`:null;
 for(const r of list){const m=/(\d{2})\s?[\/.-]\s?(\d{2})\s?[\/.-]\s?(20\d{2})/.exec(r.text),d=m&&ok(+m[1],+m[2],+m[3]);if(d)return d}
 for(const r of list){const m=/(?<![\d\/.,-])(\d{2})([\/.-])(\d{2})\2(\d{2})(?![\d\/.,-]\d|\d)/.exec(r.text),y=m&&2000+ +m[4],d=m&&y>=yearNow()-10&&y<=yearNow()&&ok(+m[1],+m[3],y);if(d)return d}
 return null}
/** La tienda: una que ya se conozca o el nombre de la empresa («FORN ORTIZ, S.L.»). Si no se sabe, se deja vacía. */
function findStore(rows,stores){const lines=rows.map(r=>` ${productKey(r.text)} `);
 for(const s of stores){const k=productKey(s);if(k&&lines.some(l=>k.length<4?l.trim()===k:l.includes(` ${k} `)))return s}
 for(const r of rows){const m=/^(.*[A-ZÑ]{3}.*?)[\s.,]+(?:S\s?\.?\s?[LA]\s?\.?(?:\s?[UL]\s?\.?)?|C\s?\.\s?B\s?\.?|S\s?\.?\s?COOP.*)$/.exec(plain(r.text).trim());if(m)return clean(r.text.trim().slice(0,m[1].length)).toLocaleLowerCase('es').replace(/(^|[\s-])\p{L}/gu,c=>c.toLocaleUpperCase('es')).slice(0,80)}
 return ''}
/** El nombre que encabeza el ticket cuando no lleva S.L. ni se conoce: lo primero que no sea dirección, teléfono, fecha ni saludo. */
function topName(rows){for(const r of rows.slice(0,3)){const t=plain(r.text).trim();if(t.replace(/[^A-ZÑ]/g,'').length<4||/\d{3}/.test(t)||/^(C\s?\/|CALLE|CL\b|AVD?A?\b|AVENIDA|PLAZA|PZA|PASEO|CTRA|TE?LE?F?\b|TELEFONO|[CN]\.?I\.?F|FACTURA|FACT\b|TICKET|TIQUET|RECIBO|MESA|FECHA|HORA|GRACIAS|BIENVENID|HOLA|WWW|HTTP|CAMARER|SALA|CLIENTE|COPIA|OP\b|CAJA|NUM)/.test(t))continue;return clean(r.text.trim()).toLocaleLowerCase('es').replace(/(^|[\s-])\p{L}/gu,c=>c.toLocaleUpperCase('es')).slice(0,80)}return ''}
/** «0,35REPOSTERIA»: el peso va pegado delante del nombre. */
const weightFirst=/^([\dOQ]{1,2})\s?[.,:;]\s?(\d{2,3})\s?(?=[A-ZÑ]{3})/;

/** «2 x 4,50» o «4,50 x 2»: unidades y precio de una. */
const timesRow=/(?:^|\s)(\d{1,2})\s?(?:UDS?|UNID|UN|U)?\.?\s?[X*]\s?(\d{1,3})\s?[.,:]\s?(\d{2})(?!\d)|(?:^|\s)(\d{1,3})[.,:](\d{2})\s?(?:€|EUR)?\s?[X*]\s?(\d{1,2})(?![\d.,])/;
function times(t){const m=timesRow.exec(t);if(!m)return null;const [qty,unit]=m[1]?[+m[1],+m[2]*100+ +m[3]]:[+m[6],+m[4]*100+ +m[5]];return qty&&unit?{qty,unit,at:m.index,len:m[0].length}:null}

/** Lee un ticket entero. Devuelve productos con importes en céntimos y marca lo que conviene mirar.
 *  Cada producto: name, qty, unit (precio de uno o del kilo), cents (lo pagado), kg si va a peso, doubt si hay duda. */
export function readTicket(rows,{names=[],known=[],stores=[],whole=true}={}){
 const list=rows.map(r=>({...r,text:String(r.text||'').trim()})).filter(r=>r.text).sort((a,b)=>a.y-b.y),result={store:'',date:null,total:null,items:[],sum:0};if(!list.length)return result;
 const all=list.map(r=>plain(r.text).replace(/\s/g,'')),left=Math.min(...list.map(r=>r.x)),right=Math.max(...list.map(r=>r.x2)),width=right-left;
 if(all.some(t=>near(t.slice(0,9),'MERCADONA')<=2))result.store='Mercadona';else if(all.some(t=>t.replace(/\D/g,'').includes('46103834')))result.store='Mercadona';
 result.date=findDate(list);
 const letters=r=>plain(r.text).replace(/[^A-Z]/g,''),head=list.find(r=>{const t=letters(r);return near(t.slice(0,11),'DESCRIPCION')<=3&&t.length>=8})
  // Otras tiendas titulan «Uds. ARTICULO … PRECIO IMPORTE».
  ||list.find(r=>/^(UDS?|UNID|CANT|CTD)?(ARTICULO|PRODUCTO|CONCEPTO)/.test(letters(r))&&list.some(o=>Math.abs(o.y-r.y)<r.h&&/PRECIO|IMPORTE|PVP/.test(letters(o))));
 const above=list.filter(r=>head?r.y<head.y-head.h*.3:r.y<list[0].y+(list.at(-1).y-list[0].y)*.35);if(!result.store)result.store=findStore(above,stores);
 if(!result.store&&head){const name=topName(above);
  // Con la cabecera típica de Mercadona solo vale como pista si arriba no pone otro nombre: muchos bares llevan también «Imp.» y «P. Unit».
  const typical=near(letters(head).slice(0,11),'DESCRIPCION')<=3&&all.some(t=>/UNIT/.test(t))&&all.some(t=>/IMP\.?\(/.test(t));result.store=typical&&(!name||near(plain(name).replace(/\s/g,'').slice(0,9),'MERCADONA')<=4)?'Mercadona':name}
 const isTotal=t=>/^T[O0Q]TA[LI1]/.test(t),priced=r=>priceOf(r)!==null&&/\d{3}|\d\D{1,3}\d/.test(r.text),totals=list.filter((r,i)=>isTotal(all[i])&&(!head||r.y>head.y)),cards=list.filter((r,i)=>/^TARJE|^EFECTI|^BIZUM/.test(all[i]));
 const lone=list.filter(r=>r.x>left+width*.5&&priced(r)),beside=n=>{const h=Math.max(n.h,20),y=n.y2+(n.y2-n.y)/Math.max(1,n.x2-n.x)*30;return lone.filter(p=>p.x>n.x2-h&&Math.abs(p.y-y)<h*1.1).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0]};
 let end=Infinity;for(const t of [...totals,...cards].sort((a,b)=>a.y-b.y)){end=Math.min(end,t.y-t.h*.35);const p=beside(t);if(p){result.total=priceOf(p);const again=[...totals,...cards].filter(o=>o!==t).map(beside).filter(Boolean).map(x=>readPrice(x.text)),votes=[p,...(p.other||[]).map(text=>({text}))].map(x=>readPrice(x.text)).filter(v=>v!==null);const both=again.find(v=>votes.includes(v));if(both!==undefined)result.total=both;break}}
 // «P. Unit» e «Imp.» están a la altura de la cabecera; lo que va debajo son los productos.
 const body=list.filter(r=>(!head||r.y>head.y+head.h*.3)&&r.y2<end&&!(head&&/UNIT|IMP\.|IMPORTE/.test(plain(r.text)))&&r!==head),numeric=body.filter(r=>/^\D?[\dQO][\d\s.,:;]*\D?$/.test(r.text)&&!/^\d$/.test(r.text)&&r.x>left+width*.4),edge=Math.max(...numeric.filter(priced).map(r=>r.x2),0),amounts=[],units=[];
 for(const r of numeric)(r.x2>edge-width*.13?amounts:units).push(r);
 const words=body.filter(r=>!numeric.includes(r)&&/[A-Z0-9]{2}/i.test(r.text));
 // Un nombre partido en dos por tinta borrada se vuelve a unir.
 const lines=[];for(const w of [...words].sort((a,b)=>a.x-b.x)){const s=(w.y2-w.y)/Math.max(1,w.x2-w.x),host=w.x>left+width*.17&&lines.find(l=>w.x>l.x2-l.h*.3&&Math.abs(l.y+(l.y2-l.y)/Math.max(1,l.x2-l.x)*(w.x-l.x)-w.y)<l.h*.42);if(host){host.text+=' '+w.text;host.x2=w.x2;host.y2=w.y2;host.broken=true;host.worst=Math.min(host.worst??1,w.worst??1)}else lines.push({...w,tilt:s})}
 lines.sort((a,b)=>a.y-b.y);amounts.sort((a,b)=>a.y-b.y);
 const pairs=pairUp(lines,amounts),used=new Set(pairs.values()),starts=lines.filter(l=>/^[1-9]/.test(l.text)).map(l=>l.x).sort((a,b)=>a-b),qtyAt=starts[starts.length>>1]??left;
 const unitFor=l=>{const p=pairs.get(l),y=p?l.y2+(p.y-l.y2)*.6:l.y2;return units.filter(u=>priceOf(u)!==null&&Math.abs(u.y-y)<l.h*.75).sort((a,b)=>Math.abs(a.y-y)-Math.abs(b.y-y))[0]};
 // ¿Lleva el ticket una columna de unidades? Entonces el número de delante son unidades y no parte del nombre.
 const counted=!!head&&list.some(r=>Math.abs(r.y-head.y)<head.h&&/^(UDS?|UNID|CANT|CTD)/.test(letters(r))),singles=body.filter(r=>/^[X]?\s?\d{1,2}\s?(X|UDS?|U)?\.?$/.test(plain(r.text))&&!amounts.includes(r)&&!/^0/.test(r.text)),countFor=l=>{const s=singles.filter(r=>r!==l&&Math.abs(r.y-(l.y2+(l.y2-l.y)/Math.max(1,l.x2-l.x)*(r.x-l.x2)))<l.h*.6||r!==l&&r.x<l.x&&Math.abs(r.y-l.y)<l.h*.6)[0];return s?Number(s.text.replace(/\D/g,'')):0};
 const named=lines.filter(l=>/[A-Z]{3}/.test(plain(l.text))),column=counted||named.length>1&&named.filter(l=>/^[1-9]\d?\s?[A-Z]/.test(plain(l.text))||countFor(l)).length>=named.length*.6,strict=result.store==='Mercadona';
 let ahead=null;
 let waiting=null;const push=i=>result.items.push(i),spot=(l,p)=>({x:l.x,y:l.y,y2:(p||l).y2,x2:(p||l).x2,h:l.h});
 for(const l of lines){const amount=pairs.get(l),weight=weightRow.exec(plain(l.text));
  if(weight){const kg=Number(weight[1])*1000+Number(weight[2]),rest=plain(l.text).slice(weight[0].length),inside=/(\d{1,3})[.,:;](\d{2})/.exec(rest),u=inside?Number(inside[1])*100+Number(inside[2]):priceOf(unitFor(l)),cents=priceOf(amount)??(u?Math.round(u*kg/1000):null);if(waiting){Object.assign(waiting,{kg,cents,unit:u||(cents?Math.round(cents*1000/kg):0),qty:1,prices:amount,doubt:cents===null});waiting.spot.y2=l.y2;waiting=null}continue}
  // «2 x 4,50» en su propio renglón: es del producto de encima o, si no cuadra, del de debajo.
  const multi=times(plain(l.text)),rest=multi?(l.text.slice(0,multi.at)+' '+l.text.slice(multi.at+multi.len)).trim():'';
  if(multi&&!/[A-Z]{3}/i.test(rest.replace(/EUR|UDS?|UNID/gi,''))){const whole=multi.qty*multi.unit,prev=result.items.at(-1),paid=priceOf(amount),set=i=>Object.assign(i,{qty:multi.qty,unit:multi.unit,doubt:false});if(waiting){set(waiting);waiting.cents=paid??whole;waiting.prices=amount;waiting.doubt=waiting.cents!==whole;waiting.spot.y2=l.y2;waiting=null}else if(prev&&paid===null&&prev.qty===1&&!prev.kg&&prev.cents===whole)set(prev);else ahead={...multi,whole,paid,amount};continue}
  if(singles.includes(l))continue;
  let text=multi?rest:l.text,qty=1,kg=0,unsure=false;const unit=unitFor(l),unitCents=multi?multi.unit:priceOf(unit),cents=priceOf(amount),first=weightFirst.exec(plain(text));
  // El peso del ticket viene recortado (0,22 por 0,225): el bueno sale de dividir lo pagado entre el precio del kilo.
  if(first){const shown=Number(first[1].replace(/[OQ]/g,'0'))*1000+Number(first[2].padEnd(3,'0')),real=unitCents&&cents?Math.round(cents*1000/unitCents):0,fits=real&&Math.abs(real-shown)<=(first[2].length<3?10:1)+1000/unitCents;
   text=text.slice(first[0].length);if(shown%1000===0&&shown)qty=shown/1000;else kg=fits?real:shown;unsure=!fits||!kg&&qty<2&&!shown}
  const lead=/^([1-9]\d?)\s?(?:(?:UDS?|UNID|U)\.?\s|X\s)?\s*(?=[A-Z]{2}|\d)/.exec(plain(text)),side=countFor(l),tail=/\s[X]\s?(\d{1,2})$/.exec(plain(text)),shown=side||(column&&l.x<qtyAt+l.h*.9&&lead?Number(lead[1]):0)||(tail?Number(tail[1]):0);
  // El ticket puede decir cuántas son y traer solo lo pagado por todas: el precio de una sale de dividir.
  if(first);else if(!unitCents&&shown>1&&(strict?shown<10&&cents&&cents%shown===0:shown<=50)){qty=shown;if(!side)text=lead&&Number(lead[1])===shown?text.slice(lead[0].length):tail?text.slice(0,tail.index):text;unsure=cents!==null&&cents%shown!==0}
  else if(unitCents&&cents){qty=Math.max(1,Math.round(cents/unitCents));text=text.replace(new RegExp(`^${qty}\\s?|^\\S\\s`),'')}else if(l.x<qtyAt+l.h*.9)text=text.replace(/^[1IilLT|!]\s+(?=\S{2}|\d)|^1(?=\d\D|\d{2,}|[A-Z])/,'');
  let name=nice(text);if(!name)continue;const raw=name.slice(0,60),learnt=names.find(n=>productKey(n.from)===productKey(name))||names.find(n=>sameProduct(n.from,name));if(learnt)name=learnt.to;else{const twin=known.find(k=>productKey(k)===productKey(name))||known.find(k=>sameProduct(k,name));if(twin)name=twin}
  if(waiting&&!waiting.cents)waiting.doubt=true;
  if(ahead){if(qty===1&&!kg&&(cents===ahead.whole||cents===null&&ahead.paid!==null)){qty=ahead.qty;if(cents===null){const a=ahead;ahead=null;push({name:name.slice(0,60),raw,qty,unit:a.unit,cents:a.paid,prices:a.amount,doubt:a.paid!==a.whole,spot:spot(l,a.amount),broken:false});continue}}ahead=null}
  const item={name:name.slice(0,60),raw,qty,unit:kg?unitCents||(cents?Math.round(cents*1000/kg):0):cents===null?0:Math.round(cents/qty),cents,...(kg?{kg}:{}),prices:amount,doubt:unsure,spot:spot(l,amount),broken:!!l.broken&&!learnt&&!known.includes(name)};push(item);waiting=cents===null?item:null}
 // Los precios que se han quedado sin nombre no se pierden.
 for(const p of amounts)if(!used.has(p)&&priceOf(p)!==null){const c=priceOf(p);push({name:'',qty:1,unit:c,cents:c,prices:p,doubt:true,spot:{x:left,y:p.y,x2:p.x2,y2:p.y2,h:p.h}})}
 result.items.sort((a,b)=>a.spot.y-b.spot.y);
 // En una captura suelta puede haber arriba letras que no son del ticket (la hora, un botón…).
 if(!head){const first=result.items.findIndex(i=>i.cents!==null);result.items.splice(0,first<0?result.items.length:first)}
 if(end===Infinity&&!whole)while(result.items.length&&result.items.at(-1).cents===null)result.items.pop();
 result.head=!!head;return whole?settle(result):result}

/** Varias fotos o capturas del mismo ticket: las pone en orden, quita lo repetido y deja que el total mande. */
export function readPages(pages,options={}){if(pages.length<2)return readTicket(pages[0]||[],options);
 const parts=pages.map((rows,page)=>{const t=readTicket(rows,{...options,whole:false});t.items.forEach(i=>i.spot.page=page);return t}),total=parts.map(t=>t.total).find(v=>v!==null)??null;
 const alike=(a,b)=>a.cents===b.cents&&(!a.name||!b.name||sameProduct(a.name,b.name)||near(productKey(a.name),productKey(b.name))<=3);
 /** Renglones que se repiten entre dos trozos. El del borde puede haber salido cortado: se prueba también sin él. */
 const join=(a,b)=>{for(const [p,q] of [[0,0],[1,0],[0,1],[1,1]]){const x=p?a.slice(0,-1):a,y=q?b.slice(1):b;for(let k=Math.min(x.length,y.length);k>(p||q?1:0);k--)if(y.slice(0,k).every((v,i)=>alike(x[x.length-k+i],v)))return {items:[...x.slice(0,-k),...y.slice(0,k).map((v,i)=>x[x.length-k+i].name&&!x[x.length-k+i].doubt?x[x.length-k+i]:v),...y.slice(k)],same:k}}return {items:[...a,...b],same:0}};
 const orders=n=>n<2?[[0]]:n>5?[pages.map((_,i)=>i)]:(function all(list){return list.length<2?[list]:list.flatMap((x,i)=>all([...list.slice(0,i),...list.slice(i+1)]).map(r=>[x,...r]))})(pages.map((_,i)=>i));
 let best=null;for(const order of orders(pages.length)){let items=[],same=0;for(const n of order){const r=items.length?join(items,parts[n].items):{items:parts[n].items,same:0};same+=r.same;items=r.items}
  const first=parts[order[0]],last=parts[order.at(-1)],sum=items.reduce((n,i)=>n+(i.cents||0),0),score=same*10+(first.head?40:0)+(first.date?5:0)+(last.total!==null?40:0)+(sum===total?25:0)-order.reduce((n,v,i)=>n+Math.abs(v-i),0)*.01;if(!best||score>best.score)best={score,items}}
 return settle({store:parts.map(t=>t.store).find(Boolean)||'',date:parts.map(t=>t.date).find(Boolean)||null,total,items:best.items,sum:0})}

/** Texto de un ticket en PDF, sin leer ninguna imagen: cada trozo trae ya su sitio y sus letras exactas. */
export function rowsFromText(pieces){const lines=[];for(const p of [...pieces].filter(p=>p.text.trim()).sort((a,b)=>a.y-b.y||a.x-b.x)){const l=lines.find(l=>Math.abs(l.y-p.y)<p.h*.45);if(l)l.parts.push(p);else lines.push({y:p.y,h:p.h,parts:[p]})}
 const rows=[],put=(y,x,x2,h,text)=>rows.push({x,x2,y,y2:y,h,text,worst:1});
 for(const l of lines.sort((a,b)=>a.y-b.y)){let text='',right=null;for(const p of l.parts.sort((a,b)=>a.x-b.x)){if(right!==null&&p.x-right>p.h*.15)text+=' ';text+=p.text;right=p.x2}text=text.replace(/\s+/g,' ').trim();
  const kilo=/^(\d{1,2},\d{3} ?kg .*?€\/kg) (\d{1,3},\d{2})$/i.exec(text),m=kilo||/^(.*?\S) (?:(\d{1,3},\d{2}) )?(\d{1,4},\d{2})(?: ?€)?$/.exec(text),h=20,y=l.y*20/l.h;
  if(kilo){put(y,30,400,h,kilo[1]);put(y,740,800,h,kilo[2])}else if(m){put(y,0,Math.min(560,m[1].length*13),h,m[1]);if(m[2])put(y,610,670,h,m[2]);put(y,740,800,h,m[3])}else put(y,0,Math.min(800,text.length*13),h,text)}
 return rows}

/** Usa el total del ticket para resolver dudas: otra lectura del mismo precio, o el único que falte. */
function settle(r){
 const add=()=>r.items.reduce((n,i)=>n+(i.cents||0),0),options=i=>[...new Set((i.prices?.other||[]).map(readPrice).filter(v=>v!==null&&v!==i.cents))],set=(i,c)=>{i.cents=c;if(!i.kg)i.unit=Math.round(c/i.qty)};
 const missing=r.items.filter(i=>i.cents===null);let gap=r.total===null?null:r.total-add();
 if(gap!==null&&gap!==0&&!missing.length)for(const i of r.items){const v=options(i).find(v=>v-i.cents===gap);if(v!==undefined){set(i,v);gap=0;break}}
 // Casi todo acaba en 0 o en 5: un final raro y poco claro es lo primero que hay que mirar.
 const odd=r.items.filter(i=>i.cents!==null&&!i.kg&&i.cents%5&&(i.prices?.worst??1)<.75);
 if(gap!==null&&gap>0&&missing.length===1){const [m]=missing,fix=odd.find(i=>i.cents%10===6&&i.cents>1&&(gap+1)%5===0&&(i.prices?.worst??1)<.65);if(fix){set(fix,fix.cents-1);fix.doubt=true;gap++}m.cents=gap;if(!m.kg)m.unit=Math.round(gap/m.qty);else if(m.unit)m.kg=Math.round(gap*1000/m.unit)||m.kg;else m.unit=Math.round(gap*1000/m.kg);m.doubt=true;m.guessed=true;gap=0}
 const exact=gap===0&&r.items.length>0;
 for(const i of r.items){if(i.cents===null||!i.name||i.broken)i.doubt=true;else if(!exact&&(options(i).length||odd.includes(i)))i.doubt=true;delete i.prices;delete i.broken}
 r.sum=add();return r}

const cents=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999999,text=(s,max)=>typeof s==='string'&&s.length>0&&s.length<=max,day=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!Number.isNaN(Date.parse(s));
/** Los tickets van dentro de los datos de siempre: `tickets` y los nombres corregidos a mano, `names`. */
export function validTickets(data){const ids=new Set();return (data.tickets===undefined||Array.isArray(data.tickets)&&data.tickets.length<=3000&&data.tickets.every(t=>t&&text(t.id,100)&&!ids.has(t.id)&&ids.add(t.id)&&text(t.store,80)&&day(t.date)&&cents(t.total)&&Array.isArray(t.items)&&t.items.length<=300&&t.items.every(i=>i&&text(i.name,60)&&cents(i.cents)&&cents(i.unit)&&Number.isInteger(i.qty)&&i.qty>=1&&i.qty<=999&&(i.kg===undefined||Number.isInteger(i.kg)&&i.kg>0&&i.kg<1e6))))&&(data.names===undefined||Array.isArray(data.names)&&data.names.length<=3000&&data.names.every(n=>n&&text(n.from,60)&&text(n.to,60)))}
/** Tickets cuyo gasto sigue existiendo, del más antiguo al más nuevo. */
export function liveTickets(state){const alive=new Set([...state.subscriptions.map(s=>s.id),...state.payments.map(p=>p.subscriptionId)]);return (state.tickets||[]).filter(t=>alive.has(t.id)).sort((a,b)=>a.date.localeCompare(b.date))}
/** Lo que ha costado cada producto en cada tienda, con su subida o bajada desde la vez anterior y desde la primera. */
export function priceHistory(state){const map=new Map();for(const t of liveTickets(state))for(const i of t.items){if(!i.unit)continue;const k=`${productKey(t.store)}|${productKey(i.name)}|${i.kg?'kg':''}`;if(!map.has(k))map.set(k,{key:k,name:i.name,store:t.store,byKilo:!!i.kg,points:[]});const p=map.get(k);p.name=i.name;const last=p.points[p.points.length-1];if(last&&last.ticket===t.id&&last.unit===i.unit){last.qty+=i.qty;last.cents+=i.cents;continue}p.points.push({ticket:t.id,date:t.date,unit:i.unit,qty:i.qty,cents:i.cents})}
 return [...map.values()].map(p=>{const u=p.points.map(x=>x.unit),last=u[u.length-1],first=u[0],earlier=[...u].reverse().find(v=>v!==last);return {...p,last,first,times:new Set(p.points.map(x=>x.ticket)).size,change:last-first,percent:first?Math.round((last-first)/first*1000)/10:0,low:Math.min(...u),high:Math.max(...u),before:earlier??null}})}
