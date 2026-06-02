# Website Admin Panel Template

Template fullstack para crear sitios institucionales con panel de administracion, estructura publica editable y formulario de contacto.

## Stack

- Backend: NestJS, TypeScript y Prisma.
- Base de datos: SQLite con Prisma Client.
- Frontend: React, Vite, React Router y Tailwind CSS.
- Estado cliente: Zustand.
- Formularios: React Hook Form.
- HTTP client: Axios.

## Estructura

- `src/`: backend NestJS.
- `client/`: frontend React/Vite.
- `prisma/`: schema, migraciones y seeds.
- `data/`: archivos locales de base de datos. Solo se versiona `data/.gitkeep`.
- `scripts/`: utilidades de desarrollo.

## Configuracion inicial

1. Instalar dependencias:

   ```bash
   npm install
   ```

2. Crear el archivo de entorno:

   ```bash
   cp .env.example .env
   ```

3. Editar `.env` y cambiar los secretos:

   ```env
   JWT_SECRET="replace-with-a-long-random-secret"
   SUPERUSER_PASSWORD="replace-with-a-strong-superuser-password"
   ```

4. Generar Prisma Client:

   ```bash
   npm run prisma:generate
   ```

5. Aplicar migraciones y cargar datos iniciales si corresponde:

   ```bash
   npx prisma migrate deploy
   npm run seed:dev
   ```

## Desarrollo

Levantar frontend y backend juntos:

```bash
npm run dev
```

URLs locales:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8787`
- Health check: `http://localhost:8787/api/health`

## Comandos utiles

```bash
npm run typecheck
npm run build
npm run test
npm run format
```

## Crear una web nueva con este template

1. Clonar o copiar este repositorio como base del nuevo proyecto.
2. Cambiar `name` en `package.json`.
3. Crear `.env` desde `.env.example` y definir secretos propios.
4. Revisar `prisma/schema.prisma` si el proyecto necesita nuevos modelos.
5. Ajustar seeds en `prisma/seed.dev.mjs` y `prisma/seed.mjs`.
6. Personalizar las paginas y secciones publicas en `client/src/pages` y `client/src/sections`.
7. Personalizar componentes compartidos en `client/src/components`.
8. Ejecutar `npm run dev` y validar frontend, backend y base de datos.

## Notas

- No versionar `.env`, bases SQLite locales, `node_modules` ni carpetas de build.
- `client/dist`, `dist` y `dist-test` son artefactos generados.
- Para produccion, usar una ruta persistente para `DATABASE_URL`, por ejemplo `file:/data/app.db`.
