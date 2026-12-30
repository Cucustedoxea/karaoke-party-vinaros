import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = new URL('.', import.meta.url).pathname;
const port = Number(process.env.PORT || 3000);
const apiKey = process.env.OPENAI_API_KEY;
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
const priceList = menu.map(([name,day,night]) => `${name}: tarde ${day.toFixed(2)} €, noche ${night.toFixed(2)} €`).join('\n');
const businessContext = `Eres el asistente oficial de Karaoke Party Vinaròs. Responde en el idioma del cliente, de forma natural, útil y concreta. Contesta directamente a lo que pregunta; no enumeres categorías si pide un dato concreto. Usa los datos de este contexto y no inventes información.\nDIRECCIÓN: Carrer de l'Àngel, 11, 12500 Vinaròs, Castelló, España.\nHORARIOS: tarde miércoles-domingo 18:00-22:00; lunes y martes cerrado por la tarde. Noche lunes-domingo 22:00-07:30 del día siguiente.\nCARTA Y PRECIOS (euros):\n${priceList}\nREGLAS: Si preguntan por la bebida más cara o barata, calcula la respuesta según la tarifa indicada o pregunta si se refieren a tarde o noche. En la tarifa de noche, Macallan es la bebida más cara (22 €); en tarde, Chivas, Bucana’s Deluxe, Cardhu y Macallan cuestan 15 €. Si preguntan por una bebida concreta, indica ambos precios y aclara cuál corresponde a cada franja. No inventes teléfono, WhatsApp, correo, eventos, fotos, disponibilidad ni reservas. Cuando la pregunta sea sobre precios, compara los importes de la carta antes de responder y distingue siempre tarde y noche. Si hay empate, menciona todos los productos empatados. Si falta información, dilo claramente. Si la pregunta es ambigua, haz una sola pregunta aclaratoria.`;
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};

function priceRankingAnswer(message) {
 const q = message.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const asksMax = /(mas caro|mas cara|precio mas alto|mas costoso|mayor precio)/.test(q);
 const asksMin = /(mas barato|mas barata|precio mas bajo|menor precio|mas economico)/.test(q);
 if (!asksMax && !asksMin) return null;
 const rank = index => {
  const values = menu.map(([name,day,night]) => ({name,price:index===1?day:night}));
  const target = asksMax ? Math.max(...values.map(x=>x.price)) : Math.min(...values.map(x=>x.price));
  return {target, names:values.filter(x=>x.price===target).map(x=>x.name)};
 };
 const format = r => `${r.names.join(', ')} (${r.target.toFixed(2).replace('.',',')} €)`;
 const day = rank(1), night = rank(2);
 if (asksMax) {
  return `Según nuestra carta, la bebida más cara depende de la tarifa:\n\n• Tarde: ${format(day)}.\n• Noche: ${format(night)}.\n\nEstos son los precios registrados en la carta.`;
 }
 return `Según nuestra carta, las opciones más baratas son:\n\n• Tarde: ${format(day)}.\n• Noche: ${format(night)}.\n\nEstos son los precios registrados en la carta.`;
}

const server=http.createServer(async(req,res)=>{
 if(req.url==='/api/chat'&&req.method==='POST'){
  let body='';for await(const chunk of req)body+=chunk;
  try{const {message}=JSON.parse(body);if(!message||typeof message!=='string'||message.length>1200){res.writeHead(400,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Pregunta no válida'}));}
   const exactPriceAnswer=priceRankingAnswer(message);
   if(exactPriceAnswer){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({reply:exactPriceAnswer,source:'menu'}));}
   if(!apiKey){res.writeHead(503,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'El asistente de IA no está conectado todavía. Configura OPENAI_API_KEY en Render. Las consultas de precios comparativos de la carta sí están disponibles.'}));}
   const upstream=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model,instructions:businessContext,input:message,max_output_tokens:220})});
   const data=await upstream.json();if(!upstream.ok)throw new Error(data.error?.message||'AI request failed');
   const reply=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n').trim();res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({reply:reply||'No he podido generar una respuesta. Prueba otra vez.'}));
  }catch(err){res.writeHead(500,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'No se pudo responder'}));}
 }
 const raw=req.url==='/'?'/index.html':(req.url||'/index.html').split('?')[0];const file=normalize(join(root,raw));if(!file.startsWith(normalize(root))){res.writeHead(403);return res.end('Forbidden');}
 try{const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404);res.end('Not found')}
});
server.listen(port,()=>console.log(`Karaoke Party Vinaròs: http://localhost:${port}`));
