// Navegación multipágina: cada apartado se muestra como una página independiente.
const pageLabels={inicio:'Inicio',karaoke:'El karaoke',carta:'Carta de bebidas',eventos:'Eventos y concursos',galeria:'Galería',horarios:'Horarios',contacto:'Ubicación y contacto',opinion:'Tu opinión nos importa','sobre-nosotros':'Sobre nosotros'};
const pageSections=[...document.querySelectorAll('[data-page]')];
function showPage(id,updateHash=true){
  if(!pageLabels[id]) id='inicio';
  pageSections.forEach(section=>{const active=section.dataset.page===id;section.classList.toggle('page-active',active);section.setAttribute('aria-hidden',String(!active));});
  document.querySelectorAll('#mainNav a').forEach(link=>{const active=link.getAttribute('href')==='#'+id;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  const indicator=document.getElementById('pageIndicator');if(indicator)indicator.textContent=pageLabels[id];
  const viewport=document.getElementById('pageViewport');if(viewport)viewport.scrollTop=0;
  document.getElementById('mainNav')?.classList.remove('open');
  document.getElementById('menuToggle')?.setAttribute('aria-expanded','false');
  if(updateHash && location.hash!=='#'+id) history.pushState({page:id},'', '#'+id);
}
document.querySelectorAll('a[href^="#"]').forEach(link=>link.addEventListener('click',event=>{const id=link.getAttribute('href').slice(1);if(pageLabels[id]){event.preventDefault();showPage(id);}}));
window.addEventListener('popstate',()=>showPage(location.hash.slice(1)||'inicio',false));
showPage(location.hash.slice(1)||'inicio',false);

const menu = [
 {name:'Cafés e infusiones',items:[['Café solo',1.50,2],['Café con leche',2,2.5],['Cortado',2,2.5],['Bombón',2.5,3],['Carajillo',3,4],['Café americano',2,2.5],['Infusiones',1.5,2]]},
 {name:'Refrescos',items:[['Coca-Cola',2.5,4],['Fanta limón',2.5,4],['Fanta naranja',2.5,4],['Tónica',2.5,4],['Seven Up',2.5,4],['Aquarius',3,4],['Nestea',3,4],['Vichy Catalán',3,4],['Bitter Kas',2.5,4],['Energética',3.5,4],['Red Bull',3.5,4],['Monster',3.5,4],['Schweppes',3,4]]},
 {name:'Zumos',items:[['Zumo de piña',2.5,4],['Zumo de naranja',2.5,4],['Zumo de melocotón',2.5,4]]},
 {name:'Agua',items:[['Agua natural',1.5,2]]},
 {name:'Cervezas',items:[['Estrella Damm',2.5,4],['Free Damm',2.5,4],['Lemon Damm',2.5,4],['Bock Damm (cerveza negra)',3,4],['Daura Damm (sin gluten)',3,4],['Turia',3,4],['Alhambra 1925',3,4],['Heineken',3,4],['Desperados',3,4],['Corona',3,4]]},
 {name:'Copas de vino',items:[['Vino blanco (copa)',3,5],['Vino tinto (copa)',3,5]]},
 {name:'Vermut',items:[['Vermut',5,7.5]]},
 {name:'Combinados',items:[['Ginebra · Puerto de Indias',7.5,9],['Ginebra · Beefeater',7.5,9],['Ginebra · Masters',7.5,9],['Ginebra · Tanqueray',7.5,9],['Ron · Barceló',8,9],['Ron · Cacique',7.5,9],['Ron · Brugal',7.5,9],['Ron · Bacardí',7.5,9],['Ron · Legendario',8,9],['Whisky · Red Label',7.5,9],['Whisky · Dewars',7.5,9],['Whisky · Cutty Sark',7.5,9],['Whisky · JB',7.5,9],['Whisky · Ballantines',7.5,9]]},
 {name:'Combinados premium',items:[['Ginebra · Sapphire',8,10],['Ron · Havana 7',8,10],['Whisky · Jack Daniel',8,10],['Whisky · Black Label',8,10],['Whisky · Golden Label',9,15]]},
 {name:'Combinados reserva',items:[['Chivas',15,20],['Bucana’s Deluxe',15,20],['Cardhu',15,20],['Macallan',15,22]]},
 {name:'Cócteles',items:[['Mojito clásico',6.5,9],['Mojito de fresa',6.5,9],['Piña colada',6.5,9],['Margarita',6.5,9],['Aperol Spritz',7.5,10]]}
];
let tariff='day';
fetch('/api/menu').then(r=>r.ok?r.json():null).then(data=>{if(!data?.items)return;const categoryByName=new Map();menu.forEach(cat=>cat.items.forEach(item=>categoryByName.set(item[0],cat.name)));const grouped=new Map();for(const item of data.items){const category=categoryByName.get(item.name)||'Otras bebidas';if(!grouped.has(category))grouped.set(category,[]);grouped.get(category).push([item.name,Number(item.day),Number(item.night)]);}menu.splice(0,menu.length,...[...grouped].map(([name,items])=>({name,items})));renderMenu();}).catch(()=>{});
const money=n=>n.toLocaleString('es-ES',{style:'currency',currency:'EUR'});
const menuRoot=document.getElementById('menuCategories');
function renderMenu(){const q=document.getElementById('menuSearch').value.trim().toLocaleLowerCase('es');menuRoot.innerHTML='';let found=0;menu.forEach((cat,idx)=>{const items=cat.items.filter(x=>x[0].toLocaleLowerCase('es').includes(q));if(!items.length)return;found+=items.length;const section=document.createElement('section');section.className='menu-category';const head=document.createElement('button');head.className='category-head';head.innerHTML=`<span>${cat.name}</span><span class="count">${items.length}</span><span class="chevron">⌄</span>`;head.addEventListener('click',()=>section.classList.toggle('closed'));const list=document.createElement('div');list.className='category-items';items.forEach(item=>{const row=document.createElement('div');row.className='menu-item';const name=document.createElement('span');name.textContent=item[0];const price=document.createElement('strong');price.textContent=money(item[tariff==='night'?2:1]);row.append(name,price);list.append(row)});section.append(head,list);menuRoot.append(section)});if(!found)menuRoot.innerHTML='<p class="fineprint">No se han encontrado bebidas con esa búsqueda.</p>'}
renderMenu();
document.querySelectorAll('[data-tariff]').forEach(btn=>btn.addEventListener('click',()=>{tariff=btn.dataset.tariff==='auto'?autoTariff():btn.dataset.tariff;document.querySelectorAll('[data-tariff]').forEach(b=>b.classList.toggle('active',b===btn));document.getElementById('tariffMessage').textContent=btn.dataset.tariff==='auto'?'Tarifa automática según el horario local.':`Mostrando tarifa de ${tariff==='day'?'tarde':'noche'}.`;renderMenu()}));
function autoTariff(){const d=new Date(),day=d.getDay(),h=d.getHours()+d.getMinutes()/60;return (h>=22||h<7.5)?'night':((day>=3||day===0)&&h>=18&&h<22)?'day':'day'}
document.getElementById('menuSearch').addEventListener('input',renderMenu);document.getElementById('expandAll').addEventListener('click',()=>{const cats=[...document.querySelectorAll('.menu-category')],expand=cats.some(x=>x.classList.contains('closed'));cats.forEach(x=>x.classList.toggle('closed',!expand));document.getElementById('expandAll').textContent=expand?'Contraer categorías':'Expandir categorías'});

// Estado de apertura según los horarios del establecimiento.
function updateClock(){
  const now=new Date();
  const day=now.getDay();
  const hour=now.getHours()+now.getMinutes()/60;
  const open=hour>=22||hour<7.5||((day>=3||day===0)&&hour>=18&&hour<22);
  const statusText=open?'ABIERTO AHORA':'CERRADO AHORA';
  const heroStatus=document.getElementById('openStatus');
  const currentStatus=document.getElementById('currentStatus');
  const currentStatusText=document.getElementById('currentStatusText');
  const pill=document.getElementById('openStatusLink');
  if(heroStatus)heroStatus.textContent=statusText;
  if(currentStatusText)currentStatusText.textContent=statusText;
  if(pill){
    pill.classList.toggle('is-open',open);
    pill.classList.toggle('is-closed',!open);
  }
  if(currentStatus){
    currentStatus.classList.toggle('is-open',open);
    currentStatus.classList.toggle('is-closed',!open);
  }
  const clock=document.getElementById('localClock');
  if(clock){
    clock.textContent='Hora local: '+now.toLocaleTimeString('es-ES',{
      hour:'2-digit',
      minute:'2-digit',
      timeZone:'Europe/Madrid'
    });
  }
}
updateClock();
setInterval(updateClock,30000);

const chatPanel=document.getElementById('chatPanel'),chatMessages=document.getElementById('chatMessages');
const voiceInputBtn=document.getElementById('voiceInputBtn'),voiceOutputBtn=document.getElementById('voiceOutputBtn'),voiceStatus=document.getElementById('voiceStatus');
let speakReplies=true,recognition=null,isListening=false;
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SpeechRecognition){voiceInputBtn.disabled=true;voiceInputBtn.title='El reconocimiento de voz no está disponible en este navegador';voiceStatus.textContent='Tu navegador no admite dictado por voz. Prueba con Chrome o Edge actualizado.';}
else{recognition=new SpeechRecognition();recognition.lang='es-ES';recognition.continuous=false;recognition.interimResults=false;recognition.maxAlternatives=1;
 recognition.onstart=()=>{isListening=true;voiceInputBtn.classList.add('active');voiceInputBtn.innerHTML='⏹️ <span>Escuchando…</span>';voiceStatus.className='voice-status listening';voiceStatus.textContent='Te escucho. Habla ahora.';};
 recognition.onresult=event=>{const transcript=event.results?.[0]?.[0]?.transcript?.trim();if(transcript){document.getElementById('chatInput').value=transcript;askAssistant(transcript);}};
 recognition.onerror=event=>{voiceStatus.className='voice-status error';voiceStatus.textContent=event.error==='not-allowed'?'No hay permiso para usar el micrófono. Actívalo en los permisos del navegador.':event.error==='no-speech'?'No he detectado voz. Vuelve a intentarlo.':'No se ha podido iniciar el micrófono. Puedes escribir tu pregunta.';};
 recognition.onend=()=>{isListening=false;voiceInputBtn.classList.remove('active');voiceInputBtn.innerHTML='🎙️ <span>Hablar</span>';if(voiceStatus.classList.contains('listening')){voiceStatus.className='voice-status';voiceStatus.textContent='Pulsa «Hablar» para hacer otra pregunta.';}};
}
document.getElementById('chatLauncher').addEventListener('click',()=>{chatPanel.classList.add('open');chatPanel.setAttribute('aria-hidden','false')});
document.getElementById('chatClose').addEventListener('click',()=>{chatPanel.classList.remove('open');chatPanel.setAttribute('aria-hidden','true');if(isListening)recognition.stop();if('speechSynthesis' in window)window.speechSynthesis.cancel()});
function addMessage(text,who){const el=document.createElement('div');el.className='message '+who;el.textContent=text;chatMessages.append(el);chatMessages.scrollTop=chatMessages.scrollHeight}
function speakText(text){if(!speakReplies||!('speechSynthesis' in window))return;window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text);utterance.lang='es-ES';utterance.rate=1;utterance.pitch=1;const voices=window.speechSynthesis.getVoices();const spanishVoice=voices.find(v=>/^es(-|_)/i.test(v.lang)&&/es-ES/i.test(v.lang))||voices.find(v=>/^es(-|_)/i.test(v.lang));if(spanishVoice)utterance.voice=spanishVoice;window.speechSynthesis.speak(utterance)}
function localAnswer(question){const q=question.toLocaleLowerCase('es');if(/horario|abre|abierto|cerrad/.test(q))return 'El horario de tarde es de miércoles a domingo, de 18:00 a 22:00 (lunes y martes cerrado por la tarde). El horario de noche es de lunes a domingo, de 22:00 a 07:30 del día siguiente.';if(/dónde|donde|dirección|direccion|ubicación|ubicacion|llegar/.test(q))return "Estamos en Carrer de l'Àngel, 11, 12500 Vinaròs, Castelló, España. Puedes usar el botón «Cómo llegar» en la sección de contacto.";if(/precio|cuesta|carta|bebida|beber|café|cafe|cerveza|cóctel|coctel|combinado|refresco/.test(q))return 'Tenemos cafés e infusiones, refrescos, zumos, agua, cervezas, vinos, vermut, combinados, combinados premium y de reserva, y cócteles. En la sección «Carta de bebidas» puedes consultar todos los precios y cambiar entre tarifa de tarde y noche.';if(/teléfono|telefono|whatsapp|correo|email|contacto/.test(q))return 'Los datos de teléfono, WhatsApp y correo todavía no se han facilitado para la web. Puedes consultar la dirección en la sección de contacto.';if(/evento|concurso|fiesta/.test(q))return 'Los próximos eventos y concursos se anunciarán próximamente en la sección «Eventos y concursos».';if(/galería|galeria|foto|fotografía/.test(q))return 'La galería de fotografías oficiales estará disponible próximamente.';return 'Puedo ayudarte con horarios, ubicación, carta de bebidas, eventos y contacto. ¿Qué te gustaría consultar?'}
async function askAssistant(question){addMessage(question,'user');const input=document.getElementById('chatInput');input.disabled=true;voiceInputBtn.disabled=true;try{const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:question})});let data={};try{data=await response.json()}catch{}if(!response.ok){throw new Error(data.error||'No se ha podido conectar con el asistente.')}const reply=data.reply||'No he podido preparar una respuesta. Prueba de nuevo.';addMessage(reply,'bot');speakText(reply)}catch(e){const reply=e.message||'No se ha podido conectar con el asistente. Comprueba la conexión e inténtalo de nuevo.';addMessage(reply,'bot');speakText(reply)}finally{input.disabled=false;voiceInputBtn.disabled=!recognition;input.focus()}}
voiceInputBtn.addEventListener('click',()=>{if(!recognition)return;if(isListening){recognition.stop();return;}if('speechSynthesis' in window)window.speechSynthesis.cancel();try{recognition.start();}catch(e){voiceStatus.className='voice-status error';voiceStatus.textContent='El micrófono ya está activo. Espera un momento y vuelve a intentarlo.';}});
voiceOutputBtn.addEventListener('click',()=>{speakReplies=!speakReplies;voiceOutputBtn.classList.toggle('active',speakReplies);voiceOutputBtn.setAttribute('aria-pressed',String(speakReplies));voiceOutputBtn.innerHTML=speakReplies?'🔊 <span>Respuestas habladas: sí</span>':'🔇 <span>Respuestas habladas: no</span>';voiceOutputBtn.setAttribute('aria-label',speakReplies?'Desactivar respuestas habladas':'Activar respuestas habladas');if(!speakReplies&&'speechSynthesis' in window)window.speechSynthesis.cancel();voiceStatus.textContent=speakReplies?'Las respuestas se leerán en voz alta.':'Las respuestas se mostrarán solo por escrito.';});
document.getElementById('chatForm').addEventListener('submit',e=>{e.preventDefault();const input=document.getElementById('chatInput'),q=input.value.trim();if(!q)return;input.value='';askAssistant(q)});document.querySelectorAll('.quick-questions button').forEach(b=>b.addEventListener('click',()=>askAssistant(b.textContent)));
let rating=0;
const ratingButtons=[...document.querySelectorAll('#reviewForm [data-rating]')];
function paintRating(){ratingButtons.forEach(x=>{const active=Number(x.dataset.rating)<=rating;x.classList.toggle('selected',active);x.textContent=active?'★':'☆';x.setAttribute('aria-pressed',String(Number(x.dataset.rating)===rating));});}
ratingButtons.forEach(b=>{b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>{rating=Number(b.dataset.rating);paintRating();document.getElementById('reviewNote').textContent=`Has seleccionado ${rating} de 5 estrellas.`;});});
async function loadApprovedReviews(){const root=document.getElementById('approvedReviews');if(!root)return;try{const r=await fetch('/api/reviews');const d=await r.json();root.innerHTML=d.reviews.length?d.reviews.map(x=>`<article class="review-entry"><b>${escapeHtml(x.alias)}</b> <span>${'★'.repeat(x.rating)}</span><p>${escapeHtml(x.comment)}</p>${x.admin_reply?`<p><b>Respuesta:</b> ${escapeHtml(x.admin_reply)}</p>`:''}</article>`).join(''):'<p class="rating-line">★★★★★ <span>Aún no hay opiniones publicadas.</span></p>';}catch{root.textContent='No se pudieron cargar las opiniones.'}}
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function loadPublicEvents(){
 const root=document.getElementById('publicEvents');
 if(!root)return;
 fetch('/api/events')
  .then(response=>{if(!response.ok)throw new Error('No se pudieron cargar los eventos');return response.json();})
  .then(data=>{
   root.replaceChildren();
   const events=Array.isArray(data.events)?data.events:[];
   if(!events.length){
    const empty=document.createElement('div');
    empty.className='empty-state event-empty';
    empty.innerHTML='<span>▦</span><p>Estamos preparando nuestros próximos eventos. ¡Vuelve pronto!</p>';
    root.append(empty);
    return;
   }
   events.forEach(event=>{
    const card=document.createElement('article');
    card.className='event-card';
    const images=Array.isArray(event.image_urls)?event.image_urls.filter(url=>typeof url==='string'&&/^https:\/\//i.test(url)):[];
    if(images.length){
     const gallery=document.createElement('div');
     gallery.className='event-photo-gallery';
     images.slice(0,8).forEach((url,index)=>{
      const img=document.createElement('img');
      img.src=url;
      img.alt=`Fotografía ${index+1} del evento ${event.title||''}`;
      img.loading='lazy';
      img.addEventListener('click',()=>window.open(url,'_blank','noopener,noreferrer'));
      gallery.append(img);
     });
     card.append(gallery);
    }
    const content=document.createElement('div');
    content.className='event-card-content';
    const title=document.createElement('h3');
    title.textContent=event.title||'Evento';
    content.append(title);
    if(event.event_date){
     const date=document.createElement('div');
     date.className='event-date';
     date.textContent=event.event_date;
     content.append(date);
    }
    if(event.details){
     const details=document.createElement('p');
     details.textContent=event.details;
     content.append(details);
    }
    card.append(content);
    root.append(card);
   });
  })
  .catch(error=>{
   console.error('Eventos:',error);
   root.innerHTML='<div class="empty-state event-empty"><span>▦</span><p>Ahora mismo no se pueden cargar los eventos. Inténtalo más tarde.</p></div>';
  });
}
loadPublicEvents();
loadApprovedReviews();
document.getElementById('reviewForm').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,note=document.getElementById('reviewNote'),submit=form.querySelector('button[type=submit]');if(!rating){note.textContent='Selecciona una valoración antes de enviar.';return;}const alias=document.getElementById('reviewAlias').value.trim(),comment=document.getElementById('reviewText').value.trim();if(!alias||!comment){note.textContent='Completa tu nombre o alias y el comentario.';return;}submit.disabled=true;note.textContent='Enviando tu opinión…';try{const r=await fetch('/api/reviews',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({alias,rating,comment})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||`No se pudo enviar (HTTP ${r.status})`);note.textContent=d.message||'Gracias. Tu opinión queda pendiente de aprobación.';form.reset();rating=0;paintRating();}catch(err){note.textContent=`No se ha podido enviar: ${err.message}. Inténtalo de nuevo.`;}finally{submit.disabled=false;}});
document.getElementById('menuToggle').addEventListener('click',()=>{const nav=document.getElementById('mainNav'),open=nav.classList.toggle('open');document.getElementById('menuToggle').setAttribute('aria-expanded',String(open))});document.querySelectorAll('#mainNav a').forEach(a=>a.addEventListener('click',()=>document.getElementById('mainNav').classList.remove('open')));

// Selector multilingüe: más de 100 idiomas mediante traducción automática.
const LANGUAGES = [
 ['es','Castellano'],['en','English'],['ca','Català'],['eu','Euskara'],['gl','Galego'],['fr','Français'],['de','Deutsch'],['it','Italiano'],['pt','Português'],['pt-PT','Português (Portugal)'],['nl','Nederlands'],['af','Afrikaans'],['sq','Shqip'],['am','አማርኛ'],['ar','العربية'],['hy','Հայերեն'],['az','Azərbaycanca'],['ba','Bashkir'],['eu','Basque'],['be','Беларуская'],['bn','বাংলা'],['bs','Bosanski'],['bg','Български'],['my','မြန်မာ'],['zh-CN','简体中文'],['zh-TW','繁體中文'],['co','Corsu'],['hr','Hrvatski'],['cs','Čeština'],['da','Dansk'],['dv','ދިވެހި'],['eo','Esperanto'],['et','Eesti'],['fi','Suomi'],['fy','Frysk'],['ga','Gaeilge'],['gd','Gàidhlig'],['gl','Galego'],['ka','ქართული'],['el','Ελληνικά'],['gu','ગુજરાતી'],['ht','Kreyòl ayisyen'],['ha','Hausa'],['haw','ʻŌlelo Hawaiʻi'],['he','עברית'],['hi','हिन्दी'],['hmn','Hmong'],['hu','Magyar'],['is','Íslenska'],['ig','Igbo'],['id','Bahasa Indonesia'],['ga','Irish'],['ja','日本語'],['jv','Basa Jawa'],['kn','ಕನ್ನಡ'],['kk','Қазақша'],['km','ខ្មែរ'],['rw','Kinyarwanda'],['ko','한국어'],['ku','Kurdî'],['ky','Кыргызча'],['lo','ລາວ'],['la','Latina'],['lv','Latviešu'],['lt','Lietuvių'],['lb','Lëtzebuergesch'],['mk','Македонски'],['mg','Malagasy'],['ms','Bahasa Melayu'],['ml','മലയാളം'],['mt','Malti'],['mi','Māori'],['mr','मराठी'],['mn','Монгол'],['ne','नेपाली'],['no','Norsk'],['ny','Chichewa'],['or','ଓଡ଼ିଆ'],['ps','پښتو'],['fa','فارسی'],['pl','Polski'],['pa','ਪੰਜਾਬੀ'],['ro','Română'],['ru','Русский'],['sm','Gagana Samoa'],['sa','संस्कृतम्'],['sr','Српски'],['st','Sesotho'],['sn','Shona'],['sd','سنڌي'],['si','සිංහල'],['sk','Slovenčina'],['sl','Slovenščina'],['so','Soomaali'],['su','Basa Sunda'],['sw','Kiswahili'],['sv','Svenska'],['tl','Filipino'],['tg','Тоҷикӣ'],['ta','தமிழ்'],['tt','Татарча'],['te','తెలుగు'],['th','ไทย'],['tr','Türkçe'],['tk','Türkmençe'],['uk','Українська'],['ur','اردو'],['uz','Oʻzbekcha'],['vi','Tiếng Việt'],['cy','Cymraeg'],['xh','isiXhosa'],['yi','ייִדיש'],['yo','Yorùbá'],['zu','isiZulu'],['fil','Filipino'],['ceb','Cebuano'],['jw','Javanese'],['mww','Hmong Daw'],['sd','Sindhi'],['ug','Uyghur'],['yue','粵語']
];
const languageSelect=document.getElementById('languageSelect');
if(languageSelect){
 const unique=[...new Map(LANGUAGES.map(x=>[x[0],x])).values()];
 unique.forEach(([code,label])=>{if(code==='es')return;const o=document.createElement('option');o.value=code;o.textContent=label;languageSelect.append(o)});
 const cacheKey='kpv_translation_cache_v1';let translationCache={};try{translationCache=JSON.parse(localStorage.getItem(cacheKey)||'{}')}catch{}
 const originalTexts=new WeakMap();let translationRun=0;
 function textNodes(root){const out=[];const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){if(!n.nodeValue.trim()||n.parentElement?.closest('script,style,select,option,textarea,[data-no-translate]'))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}});while(walker.nextNode())out.push(walker.currentNode);return out}
 async function translateBatch(values,target){const joined=values.join('\n⟪KPV⟫\n');const url='https://translate.googleapis.com/translate_a/single?client=gtx&sl=es&tl='+encodeURIComponent(target)+'&dt=t&q='+encodeURIComponent(joined);const r=await fetch(url);if(!r.ok)throw new Error('Translation service unavailable');const data=await r.json();return (data[0]||[]).map(x=>x[0]).join('').split('\n⟪KPV⟫\n')}
 async function translatePage(target){const run=++translationRun;document.documentElement.lang=target;const nodes=textNodes(document.body);const records=[];nodes.forEach(n=>{if(!originalTexts.has(n))originalTexts.set(n,n.nodeValue);const source=originalTexts.get(n);if(source.trim())records.push({node:n,source})});
  if(target==='es'){records.forEach(x=>x.node.nodeValue=x.source);document.querySelectorAll('[data-original-placeholder]').forEach(el=>el.placeholder=el.dataset.originalPlaceholder);return}
  const attrEls=[...document.querySelectorAll('input[placeholder],textarea[placeholder],button[aria-label],iframe[title]')];attrEls.forEach(el=>{if(el.placeholder&&!el.dataset.originalPlaceholder)el.dataset.originalPlaceholder=el.placeholder});
  for(let i=0;i<records.length;i+=18){if(run!==translationRun)return;const batch=records.slice(i,i+18);const vals=batch.map(x=>x.source);const missing=vals.map((v,j)=>({v,j})).filter(x=>!translationCache[target+'|'+x.v]);try{if(missing.length){const translated=await translateBatch(missing.map(x=>x.v),target);missing.forEach((x,j)=>translationCache[target+'|'+x.v]=translated[j]||x.v);localStorage.setItem(cacheKey,JSON.stringify(translationCache))}batch.forEach(x=>{x.node.nodeValue=translationCache[target+'|'+x.source]||x.source})}catch(e){console.warn('No se pudo traducir este bloque',e);}}
  if(run!==translationRun)return;
  for(const el of attrEls){for(const key of ['placeholder','aria-label','title']){const source=el.dataset['original'+key.charAt(0).toUpperCase()+key.slice(1)]||el[key];if(source){const cache=translationCache[target+'|'+source];if(cache)el[key]=cache;else{try{const result=await translateBatch([source],target);el[key]=result[0]||source;translationCache[target+'|'+source]=el[key]}catch{}}}}}
 }
 languageSelect.addEventListener('change',()=>translatePage(languageSelect.value));
 let translationObserverTimer;const translationObserver=new MutationObserver(records=>{if(languageSelect.value==='es'||!records.some(r=>r.addedNodes.length))return;clearTimeout(translationObserverTimer);translationObserverTimer=setTimeout(()=>translatePage(languageSelect.value),120)});translationObserver.observe(document.body,{childList:true,subtree:true});
}
