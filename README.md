# Website Admin Panel Template

Base para crear sitios web institucionales con **panel de administración**: el cliente gestiona las páginas, los contenidos y los mensajes sin depender de un programador.

Cada sitio nuevo parte de esta base, con el acceso, el formulario de contacto y la administración ya resueltos.

![Panel de administración: mensajes recibidos](docs/panel-mensajes.png)

## Qué incluye

- **Mensajes:** guarda las consultas del formulario, con búsqueda, filtros y aviso por email. Si el email falla, el mensaje no se pierde.
- **Estructura:** crea páginas y secciones, las ordena y decide cuáles se ven.
- **Recursos:** administra datos como logos, redes sociales o clientes.
- **Administradores:** altas y bajas protegidas con una segunda contraseña.
- **SEO básico:** genera `robots.txt` y `sitemap.xml`.

![Panel de administración: páginas y secciones](docs/panel-estructura.png)

## Seguridad

- Las contraseñas se guardan como hash con bcrypt.
- La sesión usa un JWT en una cookie HTTP-only y se valida contra la base, así que se puede cerrar desde el servidor.
- El login y el formulario de contacto limitan los intentos por IP.
- Las páginas que el sistema necesita para funcionar no se pueden borrar.

## Tecnologías

| Parte | Tecnologías |
|---|---|
| Backend | TypeScript, NestJS 11, Prisma 7, SQLite, Nodemailer |
| Frontend | TypeScript, React 19, Vite, Tailwind CSS, Zustand |
| Pruebas | Node test runner y Supertest |

## Cómo correrlo

Necesitás Node.js 22.12 o superior, dentro de la versión 22.

```bash
nvm use
npm install
cp .env.example .env
npm run prisma:generate
npm run setup:dev
npm run dev
```

- **Sitio:** `http://localhost:5173`
- **Panel:** `http://localhost:5173/login`
- **API:** `http://localhost:8787/api`

El usuario de prueba es `admin` y la contraseña, `Admin123!`. Solo existen en la base de desarrollo: en producción se definen en `.env`.

### Pruebas

```bash
npm test
```

Son pruebas de integración de la API. Cubren el acceso, los permisos, los límites de intentos, los mensajes, las páginas y los recursos.

## Cómo crear un sitio

1. Crear los componentes de React de cada sección.
2. Registrarlos en [`sectionRegistry.tsx`](client/src/sections/public/sectionRegistry.tsx) con un `codeKey`, que identifica a la sección aunque cambie su nombre.
3. Agregar las rutas nuevas en [`router.tsx`](client/src/routes/router.tsx). La base trae `/` y `/contact`.
4. Sumar esas rutas al sitemap en [`app.controller.ts`](src/app.controller.ts).
5. Crear las páginas, las secciones y los recursos desde el panel.

Para publicarlo, seguí la [guía de despliegue](deploy.md).

## Autor

**Fernando Zárate** | [LinkedIn](https://www.linkedin.com/in/ferz7e/) | [GitHub](https://github.com/ferz7e)

El código se publica como muestra de trabajo. Ver la [licencia](LICENSE.md).
