import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { readFileSync } from 'node:fs';

loadDotEnv();

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: getDatabaseUrl(),
  }),
});

const adminUsername = process.env.SEED_ADMIN_USER ?? 'admin';
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin123!';

const contactPage = {
  isSystem: true,
  name: 'Contacto',
  order: 100,
  visible: true,
};

const contactFormSection = {
  codeKey: 'contact.form',
  isSystem: true,
  name: 'Formulario de contacto',
  order: 1,
  visible: true,
};

const devMessages = [
  {
    name: 'Laura Medina',
    mail: 'laura.medina@example.com',
    reason: 'Consulta por servicios',
    context: 'Hola, quisiera saber que servicios ofrecen para una web institucional con panel administrable.',
    createdAt: new Date('2026-05-26T23:43:00.000Z'),
    seen: false,
    pinned: true,
  },
  {
    name: 'Martin Ruiz',
    mail: 'martin.ruiz@example.com',
    reason: 'Presupuesto para landing',
    context: 'Necesito una landing para presentar un nuevo servicio y captar consultas desde un formulario.',
    createdAt: new Date('2026-05-26T21:10:00.000Z'),
    seen: false,
    pinned: false,
  },
  {
    name: 'Camila Torres',
    mail: 'camila.torres@example.com',
    reason: 'Soporte con mi cuenta',
    context: 'Estoy intentando ingresar al panel pero no recuerdo si mi usuario sigue activo.',
    createdAt: new Date('2026-05-25T18:35:00.000Z'),
    seen: true,
    pinned: false,
  },
  {
    name: 'Javier Castro',
    mail: 'javier.castro@example.com',
    reason: 'Nueva seccion para la web',
    context: 'Queremos agregar una seccion de preguntas frecuentes y otra de testimonios.',
    createdAt: new Date('2026-05-25T14:20:00.000Z'),
    seen: false,
    pinned: false,
  },
  {
    name: 'Sofia Herrera',
    mail: 'sofia.herrera@example.com',
    reason: 'Consulta comercial',
    context: 'Me interesa conocer tiempos estimados de entrega para una pagina institucional simple.',
    createdAt: new Date('2026-05-24T22:05:00.000Z'),
    seen: true,
    pinned: true,
  },
  {
    name: 'Diego Fernandez',
    mail: 'diego.fernandez@example.com',
    reason: 'Actualizacion de contenido',
    context: 'Necesito cambiar textos, imagenes y enlaces del sitio actual antes del viernes.',
    createdAt: new Date('2026-05-24T16:50:00.000Z'),
    seen: false,
    pinned: false,
  },
  {
    name: 'Valentina Arias',
    mail: 'valentina.arias@example.com',
    reason: 'Formulario de contacto',
    context: 'Quisiera confirmar si los mensajes del formulario llegan al panel y tambien al email.',
    createdAt: new Date('2026-05-23T20:15:00.000Z'),
    seen: true,
    pinned: false,
  },
  {
    name: 'Pablo Navarro',
    mail: 'pablo.navarro@example.com',
    reason: 'Integracion con analytics',
    context: 'Estamos evaluando medir visitas, conversiones y eventos principales del sitio.',
    createdAt: new Date('2026-05-23T13:05:00.000Z'),
    seen: false,
    pinned: false,
  },
  {
    name: 'Natalia Gomez',
    mail: 'natalia.gomez@example.com',
    reason: 'Reunion de diagnostico',
    context: 'Me gustaria coordinar una reunion para revisar objetivos y estructura de contenidos.',
    createdAt: new Date('2026-05-22T19:45:00.000Z'),
    seen: true,
    pinned: false,
  },
  {
    name: 'Andres Molina',
    mail: 'andres.molina@example.com',
    reason: 'Migracion de sitio',
    context: 'Tenemos una web vieja y queremos migrarla a una plantilla moderna con administracion.',
    createdAt: new Date('2026-05-21T17:30:00.000Z'),
    seen: false,
    pinned: true,
  },
  {
    name: 'Florencia Vega',
    mail: 'florencia.vega@example.com',
    reason: 'Diseno responsive',
    context: 'Necesitamos mejorar la experiencia mobile porque la mayor parte del trafico llega desde celular.',
    createdAt: new Date('2026-05-20T15:25:00.000Z'),
    seen: true,
    pinned: false,
  },
  {
    name: 'Lucas Romero',
    mail: 'lucas.romero@example.com',
    reason: 'Carga de recursos',
    context: 'Quiero saber si se pueden administrar documentos descargables desde el panel.',
    createdAt: new Date('2026-05-19T21:00:00.000Z'),
    seen: false,
    pinned: false,
  },
  {
    name: 'Mariana Silva',
    mail: 'mariana.silva@example.com',
    reason: 'SEO inicial',
    context: 'Busco una configuracion inicial de titulos, metadescripciones y estructura semantica.',
    createdAt: new Date('2026-05-18T18:10:00.000Z'),
    seen: true,
    pinned: false,
  },
  {
    name: 'Tomas Peralta',
    mail: 'tomas.peralta@example.com',
    reason: 'Error en formulario',
    context: 'El formulario anterior de mi sitio no estaba enviando consultas y quiero evitar ese problema.',
    createdAt: new Date('2026-05-17T16:40:00.000Z'),
    seen: false,
    pinned: false,
  },
  {
    name: 'Agustina Rojas',
    mail: 'agustina.rojas@example.com',
    reason: 'Demo del panel',
    context: 'Me interesa ver una demo del panel para entender como se editan paginas y secciones.',
    createdAt: new Date('2026-05-16T12:15:00.000Z'),
    seen: true,
    pinned: false,
  },
];

async function main() {
  const passwordHash = await bcrypt.hash(adminPassword, 10);
  const existingAdmin = await prisma.admin.findFirst({
    where: {
      user: adminUsername,
    },
  });

  if (existingAdmin) {
    await prisma.admin.update({
      where: {
        uuid: existingAdmin.uuid,
      },
      data: {
        passwordHash,
      },
    });

    console.log(`Admin actualizado: ${adminUsername}`);
  } else {
    await prisma.admin.create({
      data: {
        user: adminUsername,
        passwordHash,
      },
    });

    console.log(`Admin creado: ${adminUsername}`);
  }

  await ensureTemplateStructure();

  await prisma.message.deleteMany();
  await prisma.message.createMany({
    data: devMessages,
  });

  console.log(`Mensajes ficticios creados: ${devMessages.length}`);
}

main()
  .catch((error) => {
    console.error('No se pudo ejecutar el seed de desarrollo.');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

async function ensureTemplateStructure() {
  const existingContactSection = await prisma.section.findFirst({
    where: {
      codeKey: contactFormSection.codeKey,
    },
    include: {
      page: true,
    },
  });

  if (existingContactSection) {
    if (!existingContactSection.page.isSystem) {
      await prisma.page.update({
        where: {
          uuid: existingContactSection.pageUuid,
        },
        data: {
          isSystem: true,
        },
      });
    }

    if (!existingContactSection.isSystem) {
      await prisma.section.update({
        where: {
          uuid: existingContactSection.uuid,
        },
        data: {
          isSystem: true,
        },
      });
    }

    console.log(
      `Seccion de contacto existente: ${existingContactSection.name} en pagina ${existingContactSection.page.name}`,
    );
    return;
  }

  let page = await prisma.page.findFirst({
    where: {
      name: contactPage.name,
    },
    orderBy: {
      order: 'asc',
    },
  });

  if (!page) {
    page = await prisma.page.create({
      data: contactPage,
    });

    console.log(`Pagina creada: ${page.name}`);
  } else {
    console.log(`Pagina existente: ${page.name}`);
  }

  const section = await prisma.section.create({
    data: {
      ...contactFormSection,
      pageUuid: page.uuid,
    },
  });

  console.log(`Seccion creada: ${section.name} (${section.codeKey})`);
}

function loadDotEnv() {
  const envFileUrl = new URL('../.env', import.meta.url);

  try {
    const envFile = readFileSync(envFileUrl, 'utf8');

    for (const line of envFile.split(/\r?\n/)) {
      const cleanLine = line.trim();

      if (!cleanLine || cleanLine.startsWith('#')) {
        continue;
      }

      const separatorIndex = cleanLine.indexOf('=');

      if (separatorIndex === -1) {
        continue;
      }

      const key = cleanLine.slice(0, separatorIndex).trim();
      const value = cleanLine.slice(separatorIndex + 1).trim();

      if (!process.env[key]) {
        process.env[key] = unwrapEnvValue(value);
      }
    }
  } catch {
    // El entorno puede proveer las variables sin archivo .env.
  }
}

function unwrapEnvValue(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}

function getDatabaseUrl() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to initialize Prisma.');
  }

  return databaseUrl;
}
