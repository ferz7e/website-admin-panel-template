# Deploy

Guia generica para publicar una web creada desde este template en servidor propio.

Nest sirve el frontend compilado desde `client/dist`, por lo tanto Vite no se levanta en produccion.

## Requisitos

- Node 22.12.0 o superior dentro de la rama 22.
- SQLite en un path persistente.
- Un gestor de proceso para produccion, por ejemplo systemd, PM2, Docker o el mecanismo del hosting.
- Un dominio apuntando al servidor.

## Caso A: Servidor Sin Docker

Este camino ejecuta la app directamente con Node/Nest.

### 1. Clonar O Actualizar El Proyecto

Primer deploy:

```bash
cd <DIRECTORIO_DE_APPS>
git clone <REPO_URL> app
cd app
nvm use
```

Deploys posteriores:

```bash
cd <DIRECTORIO_DE_APPS>/app
git pull
nvm use
```

### 2. Configurar Variables De Entorno

Crear `.env` en la raiz del repo:

```bash
cp .env.example .env
nano .env
```

Ejemplo productivo:

```txt
NODE_ENV="production"
DATABASE_URL="file:./data/app.db"
PORT=8787
HOST="0.0.0.0"
TRUST_PROXY="false"
PUBLIC_SITE_URL="https://dominio.com"
JWT_SECRET="reemplazar-por-un-secreto-largo-y-aleatorio"
SUPERUSER_PASSWORD="reemplazar-por-password-fuerte-de-superusuario"
SEED_ADMIN_USER="admin"
SEED_ADMIN_PASSWORD="reemplazar-por-password-inicial-fuerte"
MAIL_HOST="email.dominio.com"
MAIL_PORT="465"
MAIL_SECURE="true"
MAIL_FROM_NAME="Formulario Web"
MAIL_USER="contacto@dominio.com"
MAIL_PASS="reemplazar-por-password-smtp"
MAIL_TO="contacto@dominio.com"
```

Notas:

- `NODE_ENV="production"` activa la cookie de sesion segura, que solo viaja por HTTPS, y exige que `JWT_SECRET` exista. Sin HTTPS no se puede iniciar sesion.
- `PUBLIC_SITE_URL` debe ser el dominio final. Se usa para `/robots.txt` y `/sitemap.xml`.
- El sitemap del template incluye `/` y `/contact`; actualizar `src/app.controller.ts` si el proyecto derivado agrega mas rutas publicas.
- `JWT_SECRET` y `SUPERUSER_PASSWORD` deben ser largos, privados y distintos entre si.
- `SEED_ADMIN_PASSWORD` crea o actualiza el admin inicial cuando se corre `seed:prod`.
- `DATABASE_URL` debe apuntar a una ruta persistente. Con `file:./data/app.db`, la DB queda en `./data/app.db`.
- `TRUST_PROXY="true"` solo si Nest corre detras de un reverse proxy confiable que setea `x-forwarded-for`.
- `public/uploads` debe persistir si el proyecto derivado guarda archivos ahi. El template base guarda URLs/rutas en recursos, no sube archivos.
- `MAIL_TO` es opcional y usa `MAIL_USER` como fallback.
- Si SMTP no esta configurado, el formulario guarda el mensaje en el panel pero no envia email.

### 3. Crear Carpetas Persistentes

```bash
mkdir -p data
mkdir -p public/uploads
```

No versionar `.env`, DB SQLite ni uploads generados.

### 4. Instalar Dependencias

```bash
npm ci
npm run prisma:generate
```

Si aparece un error de `better-sqlite3` por version de Node:

```bash
npm rebuild better-sqlite3
```

### 5. Validar Y Compilar

```bash
npm run typecheck
npm run build
```

El build genera:

- frontend Vite en `client/dist`
- backend Nest en `dist`

### 6. Preparar Base De Datos

En el primer deploy ejecutar migraciones y seed productivo:

```bash
npm run setup:prod
```

El seed productivo del template crea o actualiza solamente:

- admin inicial
- pagina de sistema `contact`
- seccion de sistema `contact.form`

No crea paginas de cliente ni recursos administrables. Cada web debe crear su estructura y recursos propios despues de usar el template.

Luego del setup inicial, no correr `seed:prod` en cada arranque. El arranque normal debe ser:

```bash
npm run db:migrate
npm run start:prod
```

### 7. Levantar La App

El comando de arranque de la aplicacion es:

```bash
npm run start:prod
```

La app escucha en `HOST:PORT`. En produccion usar `HOST="0.0.0.0"`.

Este repo no incluye configuracion propia de PM2, systemd u otro gestor de procesos. Si el servidor usa uno, configurarlo para ejecutar:

```bash
npm run db:migrate
npm run start:prod
```

### 8. Actualizar Una Version

```bash
cd <DIRECTORIO_DE_APPS>/app
git pull
nvm use
npm ci
npm run prisma:generate
npm run typecheck
npm run build
npm run db:migrate
```

Despues de eso, reiniciar el proceso con el mecanismo que use el servidor.

Ejecutar `npm run seed:prod` solo cuando corresponda:

- primer setup productivo
- recuperacion controlada de una DB nueva
- cambios intencionales en el seed productivo del proyecto derivado

No incluir `seed:prod` dentro del comando permanente de arranque.

### 9. Verificaciones Post Deploy

Probar endpoints:

```bash
curl -I https://dominio.com
curl https://dominio.com/api/health
curl https://dominio.com/robots.txt
curl https://dominio.com/sitemap.xml
```

Probar panel:

```txt
https://dominio.com/login
```

Verificar en navegador:

- home o pagina publica principal del proyecto
- contacto
- login admin
- panel de estructura
- panel de recursos
- envio del formulario de contacto
- `/robots.txt`
- `/sitemap.xml`

### 10. Checklist Sin Docker

- `.env` configurado con dominio real y secretos fuertes.
- `DATABASE_URL` apunta a una ruta persistente.
- `./data` existe y persiste.
- `./public/uploads` existe y persiste si el proyecto derivado guarda archivos ahi.
- `npm ci` pasa.
- `npm run prisma:generate` pasa.
- `npm run typecheck` pasa.
- `npm run build` pasa.
- `npm run db:migrate` pasa.
- `npm run seed:prod` se ejecuto solo cuando correspondia.
- `npm run start:prod` levanta la app.
- `/robots.txt` y `/sitemap.xml` responden.
- Login admin probado.
- Formulario de contacto probado.

## Caso B: Servidor Con Docker

Este repo no trae `Dockerfile` ni `docker-compose.prod.yml` por defecto. Este camino aplica si el proyecto derivado agrega esos archivos.

El principio importante es separar el seed del arranque normal para no reescribir datos administrados desde el panel en cada reinicio.

### Variables Recomendadas

Ejemplo productivo con Docker:

```txt
NODE_ENV="production"
DATABASE_URL="file:/app/data/app.db"
PORT=8787
HOST="0.0.0.0"
TRUST_PROXY="false"
HOST_PORT=8787
PUBLIC_SITE_URL="https://dominio.com"
JWT_SECRET="reemplazar-por-un-secreto-largo-y-aleatorio"
SUPERUSER_PASSWORD="reemplazar-por-password-fuerte-de-superusuario"
SEED_ADMIN_USER="admin"
SEED_ADMIN_PASSWORD="reemplazar-por-password-inicial-fuerte"
MAIL_HOST="email.dominio.com"
MAIL_PORT="465"
MAIL_SECURE="true"
MAIL_FROM_NAME="Formulario Web"
MAIL_USER="contacto@dominio.com"
MAIL_PASS="reemplazar-por-password-smtp"
MAIL_TO="contacto@dominio.com"
```

Notas:

- `DATABASE_URL` debe apuntar a `/app/data/app.db` si el volumen monta `./data` en `/app/data`.
- `PORT` es el puerto interno de Nest dentro del contenedor.
- `TRUST_PROXY="true"` solo si el contenedor queda detras de un reverse proxy confiable que setea `x-forwarded-for`.
- `HOST_PORT` es opcional y depende de como defina puertos el compose.
- Montar `./data:/app/data` para persistir SQLite.
- Montar `./public/uploads:/app/public/uploads` si el proyecto derivado guarda archivos ahi.

### Flujo Docker Recomendado

Build de imagen:

```bash
docker compose -f docker-compose.prod.yml build
```

Setup inicial:

```bash
docker compose -f docker-compose.prod.yml run --rm app npm run db:migrate
docker compose -f docker-compose.prod.yml run --rm app npm run seed:prod
```

Arranque normal:

```bash
docker compose -f docker-compose.prod.yml up -d
```

El comando permanente del contenedor debe ejecutar migraciones y arrancar la app:

```bash
npm run db:migrate
npm run start:prod
```

No agregar `seed:prod` al `CMD` del `Dockerfile` ni al `command` de `docker-compose.prod.yml`.

### Actualizar Con Docker

```bash
cd <DIRECTORIO_DE_APPS>/app
git pull
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up -d
```

Si el cambio incluye ajustes intencionales en el seed productivo del proyecto derivado:

```bash
docker compose -f docker-compose.prod.yml run --rm app npm run seed:prod
docker compose -f docker-compose.prod.yml up -d
```

### Logs

```bash
docker compose -f docker-compose.prod.yml logs -f app
```

### Checklist Docker

- `Dockerfile` y `docker-compose.prod.yml` existen en el proyecto derivado.
- `.env` configurado con dominio real y secretos fuertes.
- `DATABASE_URL` usa una ruta persistente, por ejemplo `file:/app/data/app.db`.
- `./data` se monta como volumen persistente.
- `./public/uploads` se monta como volumen persistente si el proyecto derivado guarda archivos ahi.
- `docker compose -f docker-compose.prod.yml build` pasa.
- `docker compose -f docker-compose.prod.yml up -d` levanta la app.
- `seed:prod` no corre en cada reinicio.
- `/robots.txt` y `/sitemap.xml` responden.
- Login admin probado.
- Formulario de contacto probado.
