import http from 'node:http';
import pg from 'pg';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = new URL('.', import.meta.url).pathname;
const port = Number(process.env.PORT || 3000);
const apiKey = process.env.OPENAI_API_KEY?.trim();
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';

const menu = [
 ['Café solo',1.50,2],['Café con leche',2,2.5],['Cortado',2,2.5],['Bombón',2.5,3],['Carajillo',3,4],['Café americano',2,2.5],['Infusiones',1.5,2],
 ['Coca-Cola',2.5,4],['Fanta limón',2.5,4],['Fanta naranja',2.5,4],['Tónica',2.5,4],['Seven Up',2.5,4],['Aquarius',3,4],['Nestea',3,4],['Vichy Catalán',3,4],['Bitter Kas',2.5,4],['Energética',3.5,4],['Red Bull',3.5,4],['Monster',3.5,4],['Schweppes',3,4],
 ['Zumo de piña',2.5,4],['Zumo de naranja',2.5,4],['Zumo de melocotón',2.5,4],['Agua natural',1.5,2],
 ['Estrella Damm',2.5,4],['Free Damm',2.5,4],['Lemon Damm',2.5,4],['Bock Damm (cerveza negra)',3,4],['Daura Damm (sin gluten)',3,4],['Turia',3,4],['Alhambra 1925',3,4],['Heineken',3,4],['Desperados',3,4],['Corona',3,4],
 ['Vino blanco (copa)',3,5],['Vino tinto (copa)',3,5],['Vermut',5,7.5],
 ['Ginebra · Puerto de Indias',7.5,9],['Ginebra · Beefeater',7.5,9],['Ginebra · Masters',7.5,9],['Ginebra · Tanqueray',7.5,9],['Ron · Barceló',8,9],['Ron · Cacique',7.5,9],['Ron · Brugal',7.5,9],['Ron · Bacardí',7.5,9],['Ron · Legendario',8,9],['Whisky · Red Label',7.5,9],['Whisky · Dewars',7.5,9],['Whisky · Cutty Sark',7.5,9],['Whisky · JB',7.5,9],['Whisky · Ballantines',7.5,9],
 ['Ginebra · Sapphire',8,10],['Ron · Havana 7',8,10],['Whisky · Jack Daniel',8,10],['Whisky · Black Label',8,10],['Whisky · Golden Label',9,15],['Chivas',15,20],['Bucana’s Deluxe',15,20],['Cardhu',15,20],['Macallan',15,22],
 ['Mojito clásico',6.5,9],['Mojito de fresa',6.5,9],['Piña colada',6.5,9],['Margarita',6.5,9],['Aperol Spritz',7.5,10]
];

const pool = process.env.DATABASE_URL ? new pg.Pool({
 connectionString: process.env.DATABASE_URL,
 ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
 max: 5,
 idleTimeoutMillis: 30000,
 connectionTimeoutMillis: 10000
}) : null;

const sessions = new Map();
const adminPassword = process.env.ADMIN_PASSWORD || '';
const cookieName = 'kpv_admin';
const seedMenu = menu.map(([name,day,night]) => ({name,day,night}));

async function initDb(){
 if(!pool) return;
 await pool.query(`
 CREATE TABLE IF NOT EXISTS menu_items (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  day_price NUMERIC(10,2) NOT NULL CHECK(day_price>=0),
  night_price NUMERIC(10,2) NOT NULL CHECK(night_price>=0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 CREATE TABLE IF NOT EXISTS reviews (
  id BIGSERIAL PRIMARY KEY,
  alias TEXT NOT NULL,
  rating SMALLINT NOT NULL CHECK(rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  admin_reply TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 CREATE TABLE IF NOT EXISTS reservations (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  contact TEXT NOT NULL,
  requested_at TEXT NOT NULL DEFAULT '',
  party_size INTEGER NOT NULL DEFAULT 1,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 CREATE TABLE IF NOT EXISTS events (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '',
  event_date TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  image_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 ALTER TABLE events ADD COLUMN IF NOT EXISTS image_urls JSONB NOT NULL DEFAULT '[]'::jsonb;

 CREATE TABLE IF NOT EXISTS site_social_links (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK(id=1),
  instagram TEXT NOT NULL DEFAULT '',
  facebook TEXT NOT NULL DEFAULT '',
  tiktok TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 );
 INSERT INTO site_social_links(id) VALUES(1) ON CONFLICT(id) DO NOTHING;
 `);

 const count=await pool.query('SELECT COUNT(*)::int AS n FROM menu_items');
 if(count.rows[0].n===0){
  for(const x of seedMenu){
   await pool.query(
    'INSERT INTO menu_items(name,day_price,night_price) VALUES($1,$2,$3) ON CONFLICT(name) DO NOTHING',
    [x.name,x.day,x.night]
   );
  }
 }
}

function json(res,status,data){
 res.writeHead(status,{
  'Content-Type':'application/json; charset=utf-8',
  'Cache-Control':'no-store'
 });
 res.end(JSON.stringify(data));
}

async function readBody(req,limit=20000){
 const chunks=[];
 let size=0;
 for await(const c of req){
  size+=c.length;
  if(size>limit) throw new Error('Solicitud demasiado grande');
  chunks.push(c);
 }
 const raw=Buffer.concat(chunks).toString('utf8');
 return raw?JSON.parse(raw):{};
}

function isAdmin(req){
 const cookie=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='));
 const token=cookie?.slice(cookieName.length+1);
 if(!token) return false;
 const expiry=sessions.get(token);
 if(!expiry) return false;
 if(expiry<Date.now()){
  sessions.delete(token);
  return false;
 }
 return true;
}

function requireAdmin(req,res){
 if(!isAdmin(req)){
  json(res,401,{error:'Acceso no autorizado'});
  return false;
 }
 return true;
}

async function getMenu(){
 if(!pool) return menu.map(([name,day,night])=>({name,day,night}));
 const r=await pool.query(
  'SELECT name,day_price AS day,night_price AS night FROM menu_items WHERE active=true ORDER BY id'
 );
 return r.rows.map(x=>({name:x.name,day:Number(x.day),night:Number(x.night)}));
}

const priceList = menu.map(([name,day,night]) =>
 `${name}: tarde ${day.toFixed(2)} €, noche ${night.toFixed(2)} €`
).join('\n');

const businessContext = `Eres el asistente oficial de Karaoke Party Vinaròs.
Responde en el idioma del cliente, de forma natural, útil y concreta.
Contesta directamente a lo que pregunta; no enumeres categorías si pide un dato concreto.
Usa los datos de este contexto y no inventes información.

DIRECCIÓN: Carrer de l'Àngel, 11, 12500 Vinaròs, Castelló, España.
HORARIOS: tarde miércoles-domingo 18:00-22:00; lunes y martes cerrado por la tarde. Noche lunes-domingo 22:00-07:30 del día siguiente.

CARTA Y PRECIOS (euros):
${priceList}

REGLAS:
Si preguntan por la bebida más cara o barata, calcula la respuesta según la tarifa indicada o pregunta si se refieren a tarde o noche.
En la tarifa de noche, Macallan es la bebida más cara (22 €); en tarde, Chivas, Bucana’s Deluxe, Cardhu y Macallan cuestan 15 €.
Si preguntan por una bebida concreta, indica ambos precios y aclara cuál corresponde a cada franja.
No inventes teléfono, WhatsApp, correo, eventos, fotos, disponibilidad ni reservas.
Cuando la pregunta sea sobre precios, compara los importes de la carta antes de responder y distingue siempre tarde y noche.
Si hay empate, menciona todos los productos empatados.
Si falta información, dilo claramente.
Si la pregunta es ambigua, haz una sola pregunta aclaratoria.`;

const types={
 '.html':'text/html; charset=utf-8',
 '.css':'text/css; charset=utf-8',
 '.js':'text/javascript; charset=utf-8',
 '.json':'application/json; charset=utf-8'
};

function priceRankingAnswer(message,currentMenu=menu){
 const q=message.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const asksMax=/(mas caro|mas cara|precio mas alto|mas costoso|mayor precio)/.test(q);
 const asksMin=/(mas barato|mas barata|precio mas bajo|menor precio|mas economico)/.test(q);
 if(!asksMax&&!asksMin) return null;

 const rank=index=>{
  const values=currentMenu.map(item=>Array.isArray(item)
   ?({name:item[0],price:index===1?item[1]:item[2]})
   :({name:item.name,price:index===1?Number(item.day):Number(item.night)}));
  const target=asksMax?Math.max(...values.map(x=>x.price)):Math.min(...values.map(x=>x.price));
  return {target,names:values.filter(x=>x.price===target).map(x=>x.name)};
 };

 const format=r=>`${r.names.join(', ')} (${r.target.toFixed(2).replace('.',',')} €)`;
 const day=rank(1);
 const night=rank(2);

 if(asksMax){
  return `Según nuestra carta, la bebida más cara depende de la tarifa:\n\n• Tarde: ${format(day)}.\n• Noche: ${format(night)}.\n\nEstos son los precios registrados en la carta.`;
 }
 return `Según nuestra carta, las opciones más baratas son:\n\n• Tarde: ${format(day)}.\n• Noche: ${format(night)}.\n\nEstos son los precios registrados en la carta.`;
}

const server=http.createServer(async(req,res)=>{
 const pathname=(req.url||'/').split('?')[0];

 if(pathname==='/api/health'&&req.method==='GET'){
  return json(res,200,{ok:true,database:!!pool,openai:!!apiKey});
 }

 if(pathname==='/api/menu'&&req.method==='GET'){
  try{return json(res,200,{items:await getMenu()});}
  catch{return json(res,500,{error:'No se pudo cargar la carta'});}
 }

 if(pathname==='/api/reviews'&&req.method==='GET'){
  if(!pool) return json(res,503,{error:'Base de datos no configurada'});
  try{
   const r=await pool.query("SELECT id,alias,rating,comment,admin_reply,created_at FROM reviews WHERE status='approved' ORDER BY created_at DESC LIMIT 50");
   return json(res,200,{reviews:r.rows});
  }catch{
   return json(res,500,{error:'No se pudieron cargar las opiniones'});
  }
 }

 if(pathname==='/api/reviews'&&req.method==='POST'){
  if(!pool) return json(res,503,{error:'El sistema de opiniones aún no está conectado'});
  try{
   const b=await readBody(req);
   const alias=String(b.alias||'').trim().slice(0,50);
   const comment=String(b.comment||'').trim().slice(0,1500);
   const rating=Number(b.rating);
   if(!alias||!Number.isInteger(rating)||rating<1||rating>5||!comment){
    return json(res,400,{error:'Indica un alias, una valoración y un comentario.'});
   }
   await pool.query('INSERT INTO reviews(alias,rating,comment) VALUES($1,$2,$3)',[alias,rating,comment]);
   return json(res,201,{ok:true,message:'Gracias. Tu opinión queda pendiente de aprobación.'});
  }catch{
   return json(res,500,{error:'No se pudo enviar la opinión'});
  }
 }

 if(pathname==='/api/events'&&req.method==='GET'){
  if(!pool) return json(res,503,{error:'Base de datos no configurada'});
  try{
   const r=await pool.query("SELECT id,title,details,event_date,image_urls,created_at FROM events WHERE active=true ORDER BY created_at DESC");
   return json(res,200,{events:r.rows});
  }catch(e){
   console.error('Public events:',e);
   return json(res,500,{error:'No se pudieron cargar los eventos'});
  }
 }

 if(pathname==='/api/social-links'&&req.method==='GET'){
  if(!pool) return json(res,200,{instagram:'',facebook:'',tiktok:''});
  try{
   const r=await pool.query('SELECT instagram,facebook,tiktok FROM site_social_links WHERE id=1');
   return json(res,200,r.rows[0]||{instagram:'',facebook:'',tiktok:''});
  }catch(e){
   console.error('Public social links:',e);
   return json(res,500,{error:'No se pudieron cargar las redes sociales'});
  }
 }

 if(pathname==='/api/admin/login'&&req.method==='POST'){
  try{
   const b=await readBody(req);
   const supplied=String(b.password||'');
   if(!adminPassword) return json(res,503,{error:'Configura ADMIN_PASSWORD en Render'});
   const a=Buffer.from(supplied);
   const z=Buffer.from(adminPassword);
   if(a.length!==z.length||!timingSafeEqual(a,z)){
    return json(res,401,{error:'Contraseña incorrecta'});
   }
   const token=randomBytes(32).toString('hex');
   sessions.set(token,Date.now()+8*60*60*1000);
   res.writeHead(200,{
    'Content-Type':'application/json',
    'Set-Cookie':`${cookieName}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800`,
    'Cache-Control':'no-store'
   });
   return res.end(JSON.stringify({ok:true}));
  }catch{
   return json(res,400,{error:'Solicitud no válida'});
  }
 }

 if(pathname==='/api/admin/logout'&&req.method==='POST'){
  const c=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='));
  if(c) sessions.delete(c.slice(cookieName.length+1));
  res.writeHead(200,{
   'Content-Type':'application/json',
   'Set-Cookie':`${cookieName}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`
  });
  return res.end('{"ok":true}');
 }

 if(pathname.startsWith('/api/admin/')){
  if(!requireAdmin(req,res)) return;
  if(!pool) return json(res,503,{error:'Base de datos no configurada'});

  try{
   if(pathname==='/api/admin/events/upload'&&req.method==='POST'){
    const b=await readBody(req,8*1024*1024);
    const supabaseUrl=(process.env.SUPABASE_URL||'').trim().replace(/\/+$/,'');
    const supabaseKey=(process.env.SUPABASE_SERVICE_ROLE_KEY||'').trim();
    if(!supabaseUrl||!supabaseKey){
     return json(res,503,{error:'Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en Render'});
    }

    const mime=String(b.mime_type||'');
    const extensions={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
    if(!extensions[mime]) return json(res,400,{error:'Formato de imagen no permitido'});
    const encoded=String(b.data||'');
    if(!encoded||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return json(res,400,{error:'Imagen no válida'});
    const image=Buffer.from(encoded,'base64');
    if(!image.length||image.length>5*1024*1024) return json(res,400,{error:'Cada fotografía debe pesar como máximo 5 MB'});

    const objectPath=`events/${Date.now()}-${randomBytes(8).toString('hex')}.${extensions[mime]}`;
    let uploaded;
    try{
     uploaded=await fetch(`${supabaseUrl}/storage/v1/object/event-images/${objectPath}`,{
      method:'POST',
      headers:{'Authorization':`Bearer ${supabaseKey}`,'apikey':supabaseKey,'Content-Type':mime,'x-upsert':'false'},
      body:image
     });
    }catch(e){
     console.error('Supabase Storage connection:',e);
     return json(res,502,{error:'No se pudo conectar con Supabase Storage'});
    }

    if(!uploaded.ok){
     const detail=(await uploaded.text().catch(()=>'')).slice(0,500);
     console.error('Supabase Storage upload:',uploaded.status,detail);
     return json(res,502,{error:`Supabase no pudo guardar la fotografía (HTTP ${uploaded.status})`});
    }
    return json(res,201,{url:`${supabaseUrl}/storage/v1/object/public/event-images/${objectPath}`});
   }

   if(pathname==='/api/admin/summary'&&req.method==='GET'){
    const [reviews,reservations,events]=await Promise.all([
     pool.query("SELECT COUNT(*)::int n FROM reviews WHERE status='pending'"),
     pool.query("SELECT COUNT(*)::int n FROM reservations WHERE status='pending'"),
     pool.query("SELECT COUNT(*)::int n FROM events WHERE active=true")
    ]);
    return json(res,200,{
     pendingReviews:reviews.rows[0].n,
     pendingReservations:reservations.rows[0].n,
     activeEvents:events.rows[0].n
    });
   }

   if(pathname==='/api/admin/reviews'&&req.method==='GET'){
    const r=await pool.query('SELECT * FROM reviews ORDER BY created_at DESC LIMIT 200');
    return json(res,200,{reviews:r.rows});
   }

   const reviewMatch=pathname.match(/^\/api\/admin\/reviews\/(\d+)$/);
   if(reviewMatch&&req.method==='PATCH'){
    const b=await readBody(req);
    const status=['pending','approved','rejected'].includes(b.status)?b.status:null;
    if(!status) return json(res,400,{error:'Estado no válido'});
    await pool.query(
     'UPDATE reviews SET status=$1,admin_reply=$2 WHERE id=$3',
     [status,String(b.admin_reply||'').slice(0,1500),reviewMatch[1]]
    );
    return json(res,200,{ok:true});
   }

   if(pathname==='/api/admin/menu'&&req.method==='GET'){
    return json(res,200,{items:await getMenu()});
   }

   if(pathname==='/api/admin/menu'&&req.method==='PUT'){
    const b=await readBody(req);
    if(!Array.isArray(b.items)||b.items.length>300){
     return json(res,400,{error:'Carta no válida'});
    }
    const client=await pool.connect();
    try{
     await client.query('BEGIN');
     await client.query('UPDATE menu_items SET active=false');
     for(const item of b.items){
      const name=String(item.name||'').trim().slice(0,100);
      const day=Number(item.day);
      const night=Number(item.night);
      if(!name||!Number.isFinite(day)||!Number.isFinite(night)||day<0||night<0){
       throw new Error('Producto o precio no válido');
      }
      await client.query(
       'INSERT INTO menu_items(name,day_price,night_price,active) VALUES($1,$2,$3,true) ON CONFLICT(name) DO UPDATE SET day_price=EXCLUDED.day_price,night_price=EXCLUDED.night_price,active=true,updated_at=NOW()',
       [name,day,night]
      );
     }
     await client.query('COMMIT');
    }catch(e){
     await client.query('ROLLBACK');
     throw e;
    }finally{
     client.release();
    }
    return json(res,200,{ok:true});
   }

   if(pathname==='/api/admin/reservations'&&req.method==='GET'){
    const r=await pool.query('SELECT * FROM reservations ORDER BY created_at DESC LIMIT 200');
    return json(res,200,{reservations:r.rows});
   }

   const reservationMatch=pathname.match(/^\/api\/admin\/reservations\/(\d+)$/);
   if(reservationMatch&&req.method==='PATCH'){
    const b=await readBody(req);
    if(!['pending','confirmed','rejected'].includes(b.status)){
     return json(res,400,{error:'Estado no válido'});
    }
    await pool.query(
     'UPDATE reservations SET status=$1 WHERE id=$2',
     [b.status,reservationMatch[1]]
    );
    return json(res,200,{ok:true});
   }

   if(pathname==='/api/admin/events'&&req.method==='GET'){
    const r=await pool.query('SELECT * FROM events ORDER BY created_at DESC');
    return json(res,200,{events:r.rows});
   }

   if(pathname==='/api/admin/events'&&req.method==='POST'){
    const b=await readBody(req);
    const title=String(b.title||'').trim().slice(0,120);
    if(!title) return json(res,400,{error:'Falta el título'});
    const supabaseUrl=(process.env.SUPABASE_URL||'').trim().replace(/\/+$/,'');
    const imagePrefix=supabaseUrl?`${supabaseUrl}/storage/v1/object/public/event-images/`:'';
    const imageUrls=Array.isArray(b.image_urls)?b.image_urls.filter(u=>typeof u==='string'&&imagePrefix&&u.startsWith(imagePrefix)).slice(0,8):[];
    const r=await pool.query(
     'INSERT INTO events(title,details,event_date,image_urls) VALUES($1,$2,$3,$4::jsonb) RETURNING *',
     [title,String(b.details||'').slice(0,1500),String(b.event_date||'').slice(0,40),JSON.stringify(imageUrls)]
    );
    return json(res,201,{event:r.rows[0]});
   }

   const eventDeleteMatch=pathname.match(/^\/api\/admin\/events\/(\d+)$/);
   if(eventDeleteMatch&&req.method==='DELETE'){
    const result=await pool.query(
     'DELETE FROM events WHERE id=$1 RETURNING id',
     [eventDeleteMatch[1]]
    );
    if(result.rowCount===0){
     return json(res,404,{error:'El evento no existe o ya ha sido eliminado'});
    }
    return json(res,200,{ok:true,message:'Evento eliminado correctamente'});
   }

   if(pathname==='/api/admin/social-links'&&req.method==='GET'){
    const r=await pool.query('SELECT instagram,facebook,tiktok FROM site_social_links WHERE id=1');
    return json(res,200,r.rows[0]||{instagram:'',facebook:'',tiktok:''});
   }

   if(pathname==='/api/admin/social-links'&&req.method==='PUT'){
    const b=await readBody(req);
    const cleanUrl=(value,label)=>{
     const v=String(value||'').trim();
     if(!v)return '';
     let u;
     try{u=new URL(v);}catch{throw new Error(`El enlace de ${label} no es válido`);}
     if(u.protocol!=='https:'&&u.protocol!=='http:')throw new Error(`El enlace de ${label} debe comenzar por https://`);
     return u.toString().slice(0,500);
    };
    let instagram,facebook,tiktok;
    try{
     instagram=cleanUrl(b.instagram,'Instagram');
     facebook=cleanUrl(b.facebook,'Facebook');
     tiktok=cleanUrl(b.tiktok,'TikTok');
    }catch(e){
     return json(res,400,{error:e.message});
    }
    await pool.query(
     `INSERT INTO site_social_links(id,instagram,facebook,tiktok) VALUES(1,$1,$2,$3)
      ON CONFLICT(id) DO UPDATE SET instagram=EXCLUDED.instagram,facebook=EXCLUDED.facebook,tiktok=EXCLUDED.tiktok,updated_at=NOW()`,
     [instagram,facebook,tiktok]
    );
    return json(res,200,{ok:true});
   }

   return json(res,404,{error:'Ruta no encontrada'});
  }catch(e){
   console.error('Admin API:',e);
   return json(res,500,{error:'No se pudo completar la operación'});
  }
 }

 if(pathname==='/admin'||pathname==='/admin/'){
  try{
   const data=await readFile(join(root,'admin.html'));
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
   return res.end(data);
  }catch{
   return json(res,404,{error:'Panel no instalado'});
  }
 }

 if(pathname==='/api/chat'&&req.method==='POST'){
  try{
   const {message}=await readBody(req,10000);
   if(!message||typeof message!=='string'||message.length>1200){
    return json(res,400,{error:'Pregunta no válida'});
   }

   const currentMenu=await getMenu();
   const exactPriceAnswer=priceRankingAnswer(message,currentMenu);
   if(exactPriceAnswer){
    return json(res,200,{reply:exactPriceAnswer,source:'menu'});
   }

   if(!apiKey){
    return json(res,503,{error:'Falta OPENAI_API_KEY en las variables de entorno de Render.'});
   }

   const currentPriceList=currentMenu.map(x=>
    `${x.name}: tarde ${Number(x.day).toFixed(2)} €, noche ${Number(x.night).toFixed(2)} €`
   ).join('\n');

   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),30000);

   let upstream;
   try{
    upstream=await fetch('https://api.openai.com/v1/responses',{
     method:'POST',
     signal:controller.signal,
     headers:{
      'Authorization':`Bearer ${apiKey}`,
      'Content-Type':'application/json'
     },
     body:JSON.stringify({
      model,
      instructions:businessContext.replace(priceList,currentPriceList),
      input:message,
      max_output_tokens:300
     })
    });
   }finally{
    clearTimeout(timeout);
   }

   const data=await upstream.json().catch(()=>({}));
   if(!upstream.ok){
    const errorMessage=data.error?.message||`OpenAI ha devuelto HTTP ${upstream.status}`;
    console.error('OpenAI API:',upstream.status,errorMessage);
    return json(res,502,{
     error:`Error de OpenAI (${upstream.status}): ${errorMessage}`
    });
   }

   const reply=(data.output||[])
    .flatMap(x=>x.content||[])
    .filter(x=>x.type==='output_text')
    .map(x=>x.text)
    .join('\n')
    .trim();

   if(!reply){
    console.error('OpenAI no devolvió texto:',JSON.stringify(data).slice(0,1500));
    return json(res,502,{error:'OpenAI no ha devuelto una respuesta de texto.'});
   }

   return json(res,200,{reply});
  }catch(err){
   console.error('Error del asistente IA:',err);
   const message=err.name==='AbortError'
    ?'OpenAI ha tardado demasiado en responder. Inténtalo de nuevo.'
    :err.message||'Error desconocido';
   return json(res,500,{error:`No se pudo responder: ${message}`});
  }
 }

 const raw=req.url==='/'?'/index.html':(req.url||'/index.html').split('?')[0];
 const file=normalize(join(root,raw));
 if(!file.startsWith(normalize(root))){
  res.writeHead(403);
  return res.end('Forbidden');
 }

 try{
  const data=await readFile(file);
  res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});
  res.end(data);
 }catch{
  res.writeHead(404);
  res.end('Not found');
 }
});

initDb()
 .then(()=>server.listen(port,()=>console.log(`Karaoke Party Vinaròs: http://localhost:${port}`)))
 .catch(err=>{
  console.error('No se pudo inicializar PostgreSQL:',err);
  process.exit(1);
 });
