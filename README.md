# Karaoke Party Vinaròs

Proyecto Node.js de Karaoke Party Vinaròs. Mantiene la web original y añade persistencia PostgreSQL, moderación de reseñas y panel privado.

## Variables necesarias en Render

Configura estas variables en Render → Environment:

- `DATABASE_URL`: cadena URI del **Session pooler** de Supabase, con la contraseña real. No la publiques ni la subas a GitHub.
- `DATABASE_SSL=true`
- `ADMIN_PASSWORD`: contraseña larga y exclusiva para el panel.
- `OPENAI_API_KEY`: opcional para respuestas abiertas de IA.
- `OPENAI_MODEL`: opcional; por defecto `gpt-4.1-mini`.

No pongas secretos en `.env.example`, HTML, JavaScript del navegador ni GitHub.

## Instalación

Requiere Node.js 20 o superior. Render ejecuta `npm install` y `npm start`. La dependencia `pg` se instala desde `package.json`.

## Panel

`/admin` permite iniciar sesión con `ADMIN_PASSWORD`, moderar reseñas, editar carta y precios, gestionar estados de reservas (cuando existan registros) y crear eventos.

## Base de datos

Al arrancar con `DATABASE_URL`, el servidor crea las tablas `menu_items`, `reviews`, `reservations` y `events`. La carta inicial se importa una sola vez si `menu_items` está vacía. Las reseñas nuevas quedan pendientes de aprobación. Solo las aprobadas se muestran públicamente.

## Copias de seguridad

La persistencia de PostgreSQL evita depender del disco efímero de Render, pero **no equivale a una copia de seguridad**. Antes de usar el sistema con datos reales, configura y verifica backups de Supabase y prueba una restauración. El panel no debe considerarse un sustituto de backups.

## Funciones todavía pendientes

- No existe todavía un formulario público de reservas conectado; la sección de reservas del panel permite gestionar registros si se incorporan por una integración posterior.
- No se ha implementado subida de fotografías ni estadísticas de visitas reales.
- La autenticación del panel usa sesiones en memoria; al reiniciar el servidor se cerrarán las sesiones activas.
- No se ha probado contra el proyecto Supabase real del propietario; la conexión debe verificarse en Render después de configurar `DATABASE_URL`.
