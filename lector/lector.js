/* Lector de tickets de Gold's Gone. Trabaja aparte para no congelar la pantalla y nunca usa internet.
 * Encuentra las zonas con letras (zonas.onnx) y lee cada una (letras.onnx). Ver LICENCIAS.txt. */
importScripts('./ort.js');
let ready=null;
const bytes=async f=>{const r=await fetch('./'+f);if(!r.ok)throw Error('Falta '+f);return r.arrayBuffer()};
function load(){return ready??=(async()=>{
 ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;ort.env.logLevel='error';
 const [wasm,zones,letters,chars]=await Promise.all([bytes('ort-wasm-simd.wasm'),bytes('zonas.onnx'),bytes('letras.onnx'),fetch('./letras.json').then(r=>r.json())]);
 ort.env.wasm.wasmBinary=wasm;const o={executionProviders:['wasm'],graphOptimizationLevel:'all'};
 return {zones:await ort.InferenceSession.create(zones,o),letters:await ort.InferenceSession.create(letters,o),chars}})().catch(e=>{ready=null;throw e})}
const run=async(s,data,dims)=>{const out=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',data,dims)});return out[s.outputNames[0]]};

/** Rectángulo girado más pequeño que contiene los puntos. */
function rectOf(points){
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=list=>{const h=[];for(const p of list){while(h.length>1&&cross(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop();return h},hull=[...half(points),...half([...points].reverse())];
 if(hull.length<3)return null;let best=null;
 for(let i=0;i<hull.length;i++){const a=hull[i],b=hull[(i+1)%hull.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)continue;const ux=(b[0]-a[0])/len,uy=(b[1]-a[1])/len;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of hull){const u=p[0]*ux+p[1]*uy,v=-p[0]*uy+p[1]*ux;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
  const area=(u1-u0)*(v1-v0);if(!best||area<best.area)best={area,ux,uy,w:u1-u0,h:v1-v0,cx:(u0+u1)/2*ux-(v0+v1)/2*uy,cy:(u0+u1)/2*uy+(v0+v1)/2*ux}}
 let {ux,uy,w,h,cx,cy}=best;if(Math.abs(uy)>Math.abs(ux)){[ux,uy,w,h]=[uy,-ux,h,w]}if(ux<0){ux=-ux;uy=-uy}return {cx,cy,ux,uy,w,h}}

/** Zonas con letras, en coordenadas de la imagen original. */
async function findZones(m,src,side){
 const k=side/Math.max(src.width,src.height),W=Math.max(32,Math.round(src.width*k/32)*32),H=Math.max(32,Math.round(src.height*k/32)*32),c=new OffscreenCanvas(W,H),x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(src,0,0,W,H);
 const px=x.getImageData(0,0,W,H).data,n=W*H,data=new Float32Array(n*3),mean=[.485,.456,.406],std=[.229,.224,.225];for(let i=0;i<n;i++)for(let j=0;j<3;j++)data[i+n*j]=(px[i*4+2-j]/255-mean[j])/std[j];
 const p=(await run(m.zones,data,[1,3,H,W])).data,on=new Uint8Array(n);for(let y=0;y<H;y++)for(let q=0;q<W;q++){const i=y*W+q;if(p[i]>.3){on[i]=1;if(q+1<W)on[i+1]=1;if(y+1<H){on[i+W]=1;if(q+1<W)on[i+W+1]=1}}}
 const zones=[],stack=[],fx=src.width/W,fy=src.height/H;
 for(let s=0;s<n;s++){if(on[s]!==1)continue;on[s]=2;stack.push(s);const edge=[];let sum=0,count=0;
  while(stack.length){const i=stack.pop(),q=i%W,y=(i-q)/W;if(p[i]>.3){sum+=p[i];count++}let border=q===0||y===0||q===W-1||y===H-1;for(let dy=-1;dy<2;dy++)for(let dx=-1;dx<2;dx++){const a=q+dx,b=y+dy;if(a<0||b<0||a>=W||b>=H)continue;const j=b*W+a;if(!on[j])border=true;else if(on[j]===1){on[j]=2;stack.push(j)}}if(border)edge.push([q,y])}
  if(count<12||sum/count<.5)continue;const r=rectOf(edge);if(!r||Math.min(r.w,r.h)<3)continue;const d=r.w*r.h*1.6/(2*(r.w+r.h));
  // El ángulo cambia un poco si la imagen no se redujo igual a lo ancho y a lo alto.
  const ax=r.ux*fx,ay=r.uy*fy,l=Math.hypot(ax,ay);zones.push({cx:(r.cx+.5)*fx,cy:(r.cy+.5)*fy,ux:ax/l,uy:ay/l,w:(r.w+2*d)*fx,h:(r.h+2*d)*fy})}
 return zones}

/** Recorte enderezado de una zona, con 48 puntos de alto. */
function strip(src,z,grow=0){const h=48,w=Math.max(16,Math.min(1400,Math.ceil(h*(z.w+grow*z.h)/(z.h*(1+grow))))),c=new OffscreenCanvas(w,h),x=c.getContext('2d',{willReadFrequently:true}),k=h/(z.h*(1+grow));x.imageSmoothingQuality='high';x.fillStyle='#ddd';x.fillRect(0,0,w,h);x.setTransform(k*z.ux,-k*z.uy,k*z.uy,k*z.ux,w/2-k*(z.cx*z.ux+z.cy*z.uy),h/2-k*(-z.cx*z.uy+z.cy*z.ux));x.drawImage(src,0,0);return {w,px:x.getImageData(0,0,w,h).data}}
async function readStrips(m,list,step=()=>{}){
 const order=list.map((_,i)=>i).sort((a,b)=>list[a].w-list[b].w),out=[];
 for(let s=0;s<order.length;s+=6){const part=order.slice(s,s+6),W=Math.max(...part.map(i=>list[i].w)),n=48*W,data=new Float32Array(part.length*3*n);
  part.forEach((i,b)=>{const {w,px}=list[i];for(let y=0;y<48;y++)for(let q=0;q<w;q++)for(let j=0;j<3;j++)data[(b*3+j)*n+y*W+q]=px[(y*w+q)*4+2-j]/127.5-1});
  const r=await run(m.letters,data,[part.length,3,48,W]),[,T,C]=r.dims;
  part.forEach((i,b)=>{let text='',last=0,worst=1,sum=0,count=0;for(let t=0;t<T;t++){const o=(b*T+t)*C;let k=0;for(let c=1;c<C;c++)if(r.data[o+c]>r.data[o+k])k=c;if(k&&k!==last){const v=r.data[o+k];text+=m.chars[k];worst=Math.min(worst,v);sum+=v;count++}last=k}out[i]={text:text.trim(),worst,score:count?sum/count:0}});
  step((s+part.length)/order.length)}
 return out}
const turned=(src,q)=>{const c=new OffscreenCanvas(q%2?src.height:src.width,q%2?src.width:src.height),x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(q*Math.PI/2);x.drawImage(src,-src.width/2,-src.height/2);return c};
const priceLike=t=>/^\D?\d{1,3}\s?[.,:;]{1,2}\s?\d{2}\D?$/.test(t);

async function read(bitmap){
 const t0=performance.now(),times={},mark=n=>times[n]=Math.round(performance.now()-t0),say=(done,text)=>postMessage({type:'step',done,text});say(.03,'Preparando el lector…');const m=await load();
 let src=new OffscreenCanvas(bitmap.width,bitmap.height);src.getContext('2d').drawImage(bitmap,0,0);bitmap.close?.();mark('carga');say(.12,'Buscando el ticket…');
 // Primero se mira la foto en pequeño para saber dónde está el ticket y si está girado.
 let rough=await findZones(m,src,ROUGH);if(!rough.length)return {rows:[],ms:performance.now()-t0,width:src.width,height:src.height};
 const tall=rough.filter(z=>z.h>z.w*1.6).length;if(tall>rough.length*.55){src=turned(src,1);rough=await findZones(m,src,ROUGH)}
 const sample=[...rough].sort((a,b)=>b.w*b.h-a.w*a.h).filter(z=>z.w<z.h*16).slice(0,8),score=async s=>{const r=await readStrips(m,sample.map(z=>strip(s,z)));return r.reduce((n,x)=>n+x.score*x.text.length,0)/Math.max(1,r.reduce((n,x)=>n+x.text.length,0))};
 mark('zonas1');const straight=await score(src);mark('sentido');if(straight<.72){const flipped=turned(src,2),before=sample.map(z=>({...z}));sample.forEach(z=>{z.cx=src.width-z.cx;z.cy=src.height-z.cy});if(await score(flipped)>straight+.05){src=flipped;rough=rough.map(z=>before.includes(z)?z:{...z,cx:src.width-z.cx,cy:src.height-z.cy});rough=await findZones(m,src,ROUGH)}}
 say(.3,'Buscando el ticket…');
 // Después se mira de cerca solo la parte con letras.
 const xs=rough.flatMap(z=>[z.cx-z.w/2,z.cx+z.w/2]),ys=rough.flatMap(z=>[z.cy-z.h/2,z.cy+z.h/2]),pad=.02*Math.max(src.width,src.height),x0=Math.max(0,Math.floor(Math.min(...xs)-pad)),y0=Math.max(0,Math.floor(Math.min(...ys)-pad)),x1=Math.min(src.width,Math.ceil(Math.max(...xs)+pad)),y1=Math.min(src.height,Math.ceil(Math.max(...ys)+pad));
 const cut=new OffscreenCanvas(x1-x0,y1-y0);cut.getContext('2d').drawImage(src,-x0,-y0);
 const sizes=rough.map(z=>z.h).sort((a,b)=>a-b),letter=sizes[sizes.length>>1],side=Math.max(960,Math.min(SIDE,Math.max(cut.width,cut.height)*(34/letter)));
 let zones=await findZones(m,cut,side);if(zones.length<rough.length*.7)zones=rough.map(z=>({...z,cx:z.cx-x0,cy:z.cy-y0}));mark('zonas2');say(.5,'Leyendo los productos…');
 zones=zones.slice(0,400);const texts=await readStrips(m,zones.map(z=>strip(cut,z)),d=>say(.5+.38*d,'Leyendo los productos…'));
 mark('letras');
 // Los precios se leen otra vez con el recorte algo distinto, y otra más si no están claros: si no coincide, hay duda.
const prices=zones.map((z,i)=>i).filter(i=>priceLike(texts[i].text)||/\d/.test(texts[i].text)&&texts[i].text.length<8&&zones[i].w<zones[i].h*5),digits=t=>t.replace(/\D/g,''),again=async(list,grow,from)=>{const r=await readStrips(m,list.map(i=>strip(cut,zones[i],grow)),d=>say(from+.05*d,'Repasando los precios…'));list.forEach((i,n)=>(texts[i].other??=[]).push(r[n].text))};
 await again(prices,.18,.88);await again(prices.filter(i=>texts[i].worst<.6||digits(texts[i].other[0])!==digits(texts[i].text)),-.1,.93);
 const picture=await cut.convertToBlob({type:'image/jpeg',quality:.7});
 return {rows:zones.map((z,i)=>({x:z.cx-z.w/2*z.ux,y:z.cy-z.w/2*z.uy,x2:z.cx+z.w/2*z.ux,y2:z.cy+z.w/2*z.uy,h:z.h,...texts[i]})).filter(r=>r.text),width:cut.width,height:cut.height,picture,side,times,ms:Math.round(performance.now()-t0)}}
let SIDE=1600,ROUGH=640;
onmessage=async e=>{try{if(e.data.side)SIDE=e.data.side;postMessage({type:'done',result:await read(e.data.bitmap)})}catch(error){postMessage({type:'error',message:String(error?.message||error)})}};
