# Karaoke Party Vinaròs — web inicial

## Incluye
- Página responsive inspirada en las capturas: negro/azul marino y dorado.
- Inicio, karaoke, carta, eventos, galería, horarios, ubicación/contacto, opiniones y Sobre nosotros.
- Carta completa con 65 productos y tarifas separadas de tarde y noche.
- Buscador de bebidas y categorías desplegables.
- Chat flotante: respuestas FAQ locales y conexión opcional a OpenAI Responses API desde el servidor.

## Ejecutar en local
Necesitas Node.js 20 o superior.

```bash
npm start
```

Abre http://localhost:3000.

## Activar respuestas de IA reales
1. Configura la variable de entorno `OPENAI_API_KEY` en el servidor (puedes usar `.env.example` como referencia).
2. En Windows PowerShell, por ejemplo: `$env:OPENAI_API_KEY="tu_clave"` y después `npm start`. En macOS/Linux: `export OPENAI_API_KEY="tu_clave"` y después `npm start`.
3. No publiques nunca la clave en `app.js` ni en el navegador.

Sin clave, el chat sigue respondiendo a preguntas frecuentes con una base local. Con clave, envía la consulta al endpoint `/api/chat`, y el servidor llama a OpenAI Responses API.

## Datos que faltan antes de publicar
- Teléfono, WhatsApp y correo electrónico.
- Fotografías oficiales del local y galería.
- Texto definitivo de «Sobre nosotros».
- Enlaces reales de redes sociales.
- Destino para recibir y moderar las opiniones.
- Confirmar que los horarios y el cambio automático de tarifas son correctos.

La página es una primera versión funcional de frontend; para publicarla hace falta contratar/configurar alojamiento web y dominio, y configurar la clave de IA en el servidor.
