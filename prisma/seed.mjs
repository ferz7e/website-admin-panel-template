import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { readFileSync } from "node:fs";

loadDotEnv();

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: getDatabaseUrl(),
  }),
});

const contactPage = {
  codeKey: "contact",
  isSystem: true,
  name: "Contacto",
  order: 100,
  visible: true,
};

const contactFormSection = {
  codeKey: "contact.form",
  isSystem: true,
  name: "Formulario de contacto",
  order: 10,
  visible: true,
};

async function main() {
  await ensureProductionAdmin();
  await ensureSystemContactStructure();
}

main()
  .catch((error) => {
    console.error("No se pudo ejecutar el seed productivo.");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

async function ensureProductionAdmin() {
  const adminUsername = process.env.SEED_ADMIN_USER ?? "admin";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminPassword) {
    throw new Error("SEED_ADMIN_PASSWORD is required for the production seed.");
  }

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.admin.upsert({
    create: {
      passwordHash,
      user: adminUsername,
    },
    update: {
      passwordHash,
    },
    where: {
      user: adminUsername,
    },
  });

  console.log(`Admin productivo creado/actualizado: ${adminUsername}`);
}

async function ensureSystemContactStructure() {
  const page = await prisma.page.upsert({
    create: contactPage,
    update: contactPage,
    where: {
      codeKey: contactPage.codeKey,
    },
  });

  const existingSection = await prisma.section.findFirst({
    where: {
      codeKey: contactFormSection.codeKey,
    },
  });

  if (existingSection) {
    await prisma.section.update({
      data: {
        ...contactFormSection,
        pageUuid: page.uuid,
      },
      where: {
        uuid: existingSection.uuid,
      },
    });
  } else {
    await prisma.section.create({
      data: {
        ...contactFormSection,
        pageUuid: page.uuid,
      },
    });
  }

  console.log(
    "Estructura de sistema creada/actualizada: contact/contact.form.",
  );
}

function loadDotEnv() {
  const envFileUrl = new URL("../.env", import.meta.url);

  try {
    const envFile = readFileSync(envFileUrl, "utf8");

    for (const line of envFile.split(/\r?\n/)) {
      const cleanLine = line.trim();

      if (!cleanLine || cleanLine.startsWith("#")) {
        continue;
      }

      const separatorIndex = cleanLine.indexOf("=");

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
    throw new Error("DATABASE_URL is required to initialize Prisma.");
  }

  return databaseUrl;
}
