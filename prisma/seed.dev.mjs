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

const adminUsername = "admin";
const adminPassword = "Admin123!";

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

const devMessages = [
  {
    name: "Laura Medina",
    mail: "laura.medina@example.com",
    reason: "Consulta por servicios",
    context:
      "Hola, quisiera saber que servicios ofrecen para una web institucional con panel administrable.",
    createdAt: new Date("2026-05-26T23:43:00.000Z"),
    seen: false,
    pinned: true,
  },
  {
    name: "Martin Ruiz",
    mail: "martin.ruiz@example.com",
    reason: "Presupuesto para landing",
    context:
      "Necesito una landing para presentar un nuevo servicio y captar consultas desde un formulario.",
    createdAt: new Date("2026-05-26T21:10:00.000Z"),
    seen: false,
    pinned: false,
  },
  {
    name: "Camila Torres",
    mail: "camila.torres@example.com",
    reason: "Soporte con mi cuenta",
    context:
      "Estoy intentando ingresar al panel pero no recuerdo si mi usuario sigue activo.",
    createdAt: new Date("2026-05-25T18:35:00.000Z"),
    seen: true,
    pinned: false,
  },
  {
    name: "Javier Castro",
    mail: "javier.castro@example.com",
    reason: "Nueva seccion para la web",
    context:
      "Queremos agregar una seccion de preguntas frecuentes y otra de testimonios.",
    createdAt: new Date("2026-05-25T14:20:00.000Z"),
    seen: false,
    pinned: false,
  },
];

async function main() {
  await upsertDevAdmin();
  await ensureSystemContactStructure();
  await clearDevResources();
  await seedMessages();
}

main()
  .catch((error) => {
    console.error("No se pudo ejecutar el seed de desarrollo.");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

async function upsertDevAdmin() {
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

  console.log(`Admin dev creado/actualizado: ${adminUsername}`);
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

async function clearDevResources() {
  await prisma.resourceItem.deleteMany();
  await prisma.resource.deleteMany();

  console.log(
    "Recursos dev limpiados: cada web debe crear sus recursos propios.",
  );
}

async function seedMessages() {
  await prisma.message.deleteMany();
  await prisma.message.createMany({
    data: devMessages,
  });

  console.log(`Mensajes ficticios creados: ${devMessages.length}`);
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
