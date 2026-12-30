/** Safe, portable visual metadata. No third-party URLs are rendered at runtime. */
export const iconChoices=[['auto','Logotipo del servicio (automático)'],['initial','Inicial del nombre'],['bag','Saquito de monedas'],['graduation','Estudios'],['cart','Compras'],['home','Hogar'],['heart','Salud'],['receipt','Recibo'],['calendar','Calendario']];
const ids=new Set(iconChoices.map(([id])=>id));
export const brandIds=['amazon','netflix','spotify','prime','disney','hbo','youtube','apple','icloud','google','chatgpt','claude','microsoft','adobe','playstation','xbox','dazn','movistar','canva','chess'];
/** Sitios que vienen con la app. Los iconos los eligió su dueña; todos llenan el cuadro. */
export const places=[{"id":"mercadona","name":"Mercadona","category":"Comida","color":"#256548","ground":"#ffffff"},
{"id":"hiperusera","name":"HiperUsera","category":"Comida","color":"#256548","ground":"#ffffff"},
{"id":"transporte","name":"Transporte de Madrid","category":"Transporte","color":"#cf2738","ground":"#cf2738"},
{"id":"renfe","name":"Renfe","category":"Transporte","color":"#7b1759","ground":"#7b1759"},
{"id":"gasolina","name":"Gasolina 95","category":"Transporte","color":"#0c684f","ground":"#0c684f"},
{"id":"mcdonalds","name":"McDonald’s","category":"Comida","color":"#d52a1d","ground":"#d52a1d"},
{"id":"burgerking","name":"Burger King","category":"Comida","color":"#f4ebdc","ground":"#f4ebdc"},
{"id":"kfc","name":"KFC","category":"Comida","color":"#e21e2d","ground":"#e21e2d"},
{"id":"kagura","name":"Ramen Kagura","category":"Comida","color":"#f9eb26","ground":"#f9eb26"},
{"id":"amazon","name":"Amazon","category":"Compras","color":"#dfb97b","ground":"#dfb97b"},
{"id":"primark","name":"Primark","category":"Ropa","color":"#00a0d4","ground":"#00a0d4"},
{"id":"pullbear","name":"Pull&Bear","category":"Ropa","color":"#050006","ground":"#050006"},
{"id":"stradivarius","name":"Stradivarius","category":"Ropa","color":"#fef8ec","ground":"#fef8ec"},
{"id":"bershka","name":"Bershka","category":"Ropa","color":"#000000","ground":"#000000"},
{"id":"deichmann","name":"Deichmann","category":"Ropa","color":"#008d58","ground":"#008d58"},
{"id":"druni","name":"Druni","category":"Belleza","color":"#d81365","ground":"#d81365"},
{"id":"primor","name":"Primor","category":"Belleza","color":"#010101","ground":"#010101"},
{"id":"cinesa","name":"Cinesa","category":"Ocio","color":"#0a1c3a","ground":"#0a1c3a"},
{"id":"casadellibro","name":"Casa del Libro","category":"Compras","color":"#004c41","ground":"#004c41"},
{"id":"juguettos","name":"Juguettos","category":"Regalos","color":"#001c85","ground":"#001c85"},
{"id":"steam","name":"Steam","category":"Ocio","color":"#256548","ground":"#ffffff"},
{"id":"nintendo","name":"Nintendo","category":"Ocio","color":"#e60012","ground":"#e60012"},
{"id":"giantx","name":"GiantX","category":"Ocio","color":"#063b79","ground":"#063b79"},
{"id":"coolmod","name":"Coolmod","category":"Tecnología","color":"#000000","ground":"#000000"},
{"id":"uoc","name":"UOC","category":"Estudios","color":"#00eeff","ground":"#00eeff"},
{"id":"urjc","name":"URJC","category":"Estudios","color":"#256548","ground":"#ffffff"}];
const placeById=new Map(places.map(p=>[p.id,p]));
const brands=new Set([...brandIds,...placeById.keys()]);
/** Logotipos con fondo propio: llenan todo el cuadro. El color cubre sus esquinas transparentes. */
const fullBleed={adobe:'#eb1000',amazon:'#dfb97b',apple:'#fafafa',canva:'#0fb3cf',chatgpt:'#ffffff',chess:'#ffffff',claude:'#d97656',dazn:'#0b151b',disney:'#091f2c',icloud:'#ffffff',prime:'#0578ff'};
export function validImageData(value){return typeof value==='string'&&value.length<=180000&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)}
export function validVisual(s){return (s.image===undefined||s.image===null||validImageData(s.image))&&(s.icon===undefined||ids.has(s.icon))}
export function visualSource(s){if(validImageData(s.image))return {type:'photo',src:s.image};const choice=s.icon||'auto';const brand=brands.has(s.brand)?s.brand:guessBrand(s.name);if(choice==='auto'&&brand&&!brandIds.includes(brand))return {type:'brand',src:`./assets/places/${brand}.webp`,full:placeById.get(brand).ground};if(choice==='auto'&&brand)return {type:'brand',src:`./assets/brands/${brand}.${brand==='hbo'?'svg':'png'}`,full:fullBleed[brand]||null};if(choice!=='auto'&&choice!=='initial'&&ids.has(choice))return choice==='bag'?{type:'bag',src:'./icon-192-v3.png'}:{type:'symbol',id:choice};return {type:'initial',letter:(s.name||'?').trim().charAt(0).toUpperCase()||'?'}}

export function guessBrand(name){const value=String(name||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');const aliases=[['amazon prime','prime'],['prime video','prime'],['amazon','amazon'],['netflix','netflix'],['spotify','spotify'],['disney','disney'],['hbo','hbo'],['max','hbo'],['youtube','youtube'],['apple music','apple'],['icloud','icloud'],['google one','google'],['chatgpt','chatgpt'],['claude','claude'],['microsoft 365','microsoft'],['office 365','microsoft'],['adobe','adobe'],['playstation','playstation'],['xbox','xbox'],['dazn','dazn'],['movistar','movistar'],['canva','canva'],['chess.com','chess'],['mcdonalds','mcdonalds'],["mcdonald's",'mcdonalds'],['mcdonald’s','mcdonalds'],['burger king','burgerking'],['kfc','kfc'],['ramen kagura','kagura'],['kagura','kagura'],['mercadona','mercadona'],['hiperusera','hiperusera'],['hiper usera','hiperusera'],['transporte de madrid','transporte'],['metro de madrid','transporte'],['renfe','renfe'],['cercanias','renfe'],['ave','renfe'],['iryo','renfe'],['ouigo','renfe'],['gasolina','gasolina'],['primark','primark'],['pull&bear','pullbear'],['pull and bear','pullbear'],['stradivarius','stradivarius'],['bershka','bershka'],['deichmann','deichmann'],['druni','druni'],['primor','primor'],['cinesa','cinesa'],['casa del libro','casadellibro'],['juguettos','juguettos'],['steam','steam'],['nintendo','nintendo'],['giantx','giantx'],['coolmod','coolmod'],['uoc','uoc'],['urjc','urjc']];return aliases.find(([alias])=>value===alias||value.startsWith(alias+' ')||value.startsWith(alias+'+')||value.startsWith(alias+'·')||value.startsWith(alias+'-'))?.[1]||null}
