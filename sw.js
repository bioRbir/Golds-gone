// RECONSTRUIDO: el original no venía en los archivos de texto recibidos.
// Escrito a partir de README.md, dist/app.mjs y tests/visuals.test.mjs.
// Al añadir archivos a dist/, inclúyelos en ASSETS y cambia el nombre de CACHE.
const PREFIX='aldia-';
const CACHE='aldia-v3-12-globo-del-dia';
const ASSETS=[
 './','./index.html','./style.css','./brand-theme.css','./app.mjs','./core.mjs','./visuals.mjs','./manifest.webmanifest',
 './favicon-v3.png','./icon-192-v3.png','./icon-512-v3.png',
 './assets/fonts/inter.woff2','./assets/monedin.webp','./assets/monedin-normal.webp','./assets/monedin-preocupado.webp','./assets/monedin-contento.webp','./assets/monedin-dormido.webp','./assets/monedin-sueno.webp','./assets/renewal-coin.webp',
 './assets/brands/amazon.png','./assets/brands/netflix.png','./assets/brands/spotify.png','./assets/brands/prime.png',
 './assets/brands/disney.png','./assets/brands/hbo.svg','./assets/brands/youtube.png','./assets/brands/apple.png',
 './assets/brands/icloud.png','./assets/brands/google.png','./assets/brands/chatgpt.png','./assets/brands/claude.png',
 './assets/brands/microsoft.png','./assets/brands/adobe.png','./assets/brands/playstation.png','./assets/brands/xbox.png',
 './assets/brands/dazn.png','./assets/brands/movistar.png','./assets/brands/canva.png','./assets/brands/chess.png'
];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
// Solo borra cachés antiguas de esta app: otros proyectos pueden compartir dominio.
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith(PREFIX)&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()));
});
// Primero la red, para no mezclar versiones; sin conexión, la copia guardada.
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 event.respondWith(fetch(request).catch(async()=>{
  const cache=await caches.open(CACHE);
  return await cache.match(request,{ignoreSearch:true})||(request.mode==='navigate'&&await cache.match('./index.html'))||Response.error();
 }));
});
