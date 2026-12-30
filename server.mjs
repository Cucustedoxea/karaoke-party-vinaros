import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const root = new URL('.', import.meta.url).pathname;
const port = Number(process.env.PORT || 3000);
const apiKey = process.env.OPENAI_API_KEY;
const model = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const businessContext = `Eres el asistente de Karaoke Party Vinaròs. Responde en español, de forma amable y concisa, usando solo estos datos. Dirección: Carrer de l'Àngel, 11, 12500 Vinaròs, Castelló, España. Horario de tarde: miércoles a domingo 18:00-22:00; lunes y martes cerrado por la tarde. Horario de noche: lunes a domingo 22:00-07:30 del día siguiente. La carta tiene tarifas distintas de tarde y noche. No inventes teléfono, WhatsApp, correo, eventos, fotos ni detalles de Sobre nosotros: esos datos están pendientes o se anunciarán próximamente. Si preguntan por precios concretos, indícales que consulten la carta web y seleccionen la tarifa. No inventes reservas ni disponibilidad.`;
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 if(req.url==='/api/chat'&&req.method==='POST'){
  let body='';for await(const chunk of req)body+=chunk;
  try{const {message}=JSON.parse(body);if(!message||typeof message!=='string'||message.length>1200){res.writeHead(400,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'Pregunta no válida'}));}
   if(!apiKey){res.writeHead(503,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'AI key not configured'}));}
   const upstream=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Authorization':`Bearer ${apiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model,instructions:businessContext,input:message,max_output_tokens:220})});
   const data=await upstream.json();if(!upstream.ok)throw new Error(data.error?.message||'AI request failed');
   const reply=(data.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n').trim();res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({reply:reply||'No he podido generar una respuesta. Prueba otra vez.'}));
  }catch(err){res.writeHead(500,{'Content-Type':'application/json'});return res.end(JSON.stringify({error:'No se pudo responder'}));}
 }
 const raw=req.url==='/'?'/index.html':(req.url||'/index.html').split('?')[0];const file=normalize(join(root,raw));if(!file.startsWith(normalize(root))){res.writeHead(403);return res.end('Forbidden');}
 try{const data=await readFile(file);res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404);res.end('Not found')}
});
server.listen(port,()=>console.log(`Karaoke Party Vinaròs: http://localhost:${port}`));
