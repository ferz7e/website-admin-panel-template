# Website Admin Panel Template

Template base para crear webs institucionales con frontend publico dinamico y panel de administracion.

## Stack

- NestJS 11 para API, auth, contacto, recursos y servir el build del cliente.
- React 19 + Vite + Tailwind CSS para la web publica y el panel admin.
- Prisma 7 + SQLite con `@prisma/adapter-better-sqlite3`.
- Cookies HTTP-only con JWT para sesiones admin.
- Node 22, fijado en `.nvmrc`.

## Primer setup local

```bash
nvm use
npm install
cp .env.example .env
npm run prisma:generate
npm run setup:dev
npm run dev
```

Credenciales dev:

```txt
admin / Admin123!
```

Backend: `http://localhost:8787`
Frontend Vite: `http://localhost:5173`

## Variables

Copiar `.env.example` a `.env` para desarrollo local.

El formulario de contacto guarda siempre el mensaje en la base. Si `MAIL_HOST`, `MAIL_USER` y `MAIL_PASS` estan configurados, tambien envia una notificacion SMTP con Nodemailer; si SMTP falla o no esta configurado, el mensaje no se pierde.

Para SMTP, `MAIL_TO` es opcional y usa `MAIL_USER` como fallback. `MAIL_FROM_NAME` controla el nombre visible del remitente.

Si la app corre detras de un reverse proxy confiable, configurar `TRUST_PROXY="true"` para usar `x-forwarded-for` en limites por IP. Mantenerlo en `false` cuando Nest queda expuesto directo.

## Estructura del template

La unica estructura publica de sistema que trae el template es:

```txt
Page.codeKey: contact
Section.codeKey: contact.form
```

El resto de paginas y secciones se crean por cada web desde el panel admin. `Page.codeKey` es la identidad estable de una pagina; el nombre visible puede cambiar sin romper rutas, seeds o componentes.

## Recursos

Los recursos administrables no se seedearon como datos estaticos. Cada web debe crear sus propios recursos despues de usar el template, por ejemplo logos, redes sociales, datos de contacto, mapas o clientes.

El backend ya deja preparada una API generica de recursos con items visibles/ordenados para uso publico y endpoints protegidos para gestion admin.

## SEO Basico

`robots.txt` y `sitemap.xml` salen desde Nest usando `PUBLIC_SITE_URL`. El sitemap del template incluye `/` y `/contact`; si el proyecto derivado agrega rutas publicas, actualizar `src/app.controller.ts`.

## Flujo para crear una web desde el template

1. Crear los componentes React de las secciones publicas.
2. Registrarlos en `client/src/sections/public/sectionRegistry.tsx` con `Section.codeKey` estable.
3. Agregar rutas publicas en `client/src/routes/router.tsx` si la web necesita URLs nuevas ademas de `/` y `/contact`.
4. Crear paginas y secciones desde el panel admin.
5. Crear los recursos propios de la web desde el panel o via API admin.
6. Cuando la estructura este aprobada, copiar solo esa receta final al seed del proyecto derivado si hace falta reconstruirla.

Para reiniciar una base local de desarrollo:

```bash
rm -f data/app.db data/app.db-shm data/app.db-wal
npm run setup:dev
```
