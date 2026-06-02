import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { readFileSync } from 'node:fs';

loadDotEnv();

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: getDatabaseUrl(),
  }),
});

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

async function main() {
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

main()
  .catch((error) => {
    console.error('No se pudo ejecutar el seed productivo.');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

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
