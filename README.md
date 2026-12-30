# Karaoke Party Vinaròs — actualización de asistente

Este paquete parte de los archivos que enviaste. Conserva el diseño, la carta, el chat y las funciones de voz existentes.

## Mejora incluida en esta actualización
- El servidor entrega al asistente la carta completa con los precios de tarde y noche.
- Puede contestar preguntas concretas sobre precios y comparar bebidas sin remitir genéricamente al usuario a la carta.
- Se han añadido instrucciones para no inventar información y pedir aclaración cuando no se especifica la tarifa.

## Ejecutar
Requiere Node.js 20 o superior:

```bash
npm install
npm start
```

## Configuración de IA en Render
En el servicio web, abre Environment y configura:
- `OPENAI_API_KEY`: tu clave privada de API de OpenAI.
- `OPENAI_MODEL`: opcional; por defecto `gpt-4.1-mini`.

No pongas la clave en `app.js`, `index.html` ni en GitHub.

## Importante: funciones que todavía requieren implementación
Este paquete NO afirma tener ya implementados los módulos completos de reseñas con moderación, panel privado, estadísticas reales, avisos administrables, reservas ni base de datos persistente. El formulario de opinión del proyecto original aún muestra un mensaje provisional. Esos módulos requieren endpoints, autenticación de administrador y almacenamiento persistente, y deben añadirse y probarse antes de anunciarlos como disponibles.

## Datos de negocio aún pendientes
Teléfono, WhatsApp, correo, enlaces sociales, fotos oficiales y detalles de reservas/eventos deben confirmarse antes de publicarse.
