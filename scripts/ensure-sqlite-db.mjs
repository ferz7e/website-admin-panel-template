import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

loadDotEnv();

const databaseUrl = process.env.DATABASE_URL;

if (databaseUrl?.startsWith("file:")) {
  const databasePath = resolveSqlitePath(databaseUrl);

  mkdirSync(dirname(databasePath), { recursive: true });

  if (!existsSync(databasePath)) {
    writeFileSync(databasePath, "");
  }
}

function loadDotEnv() {
  try {
    const envFile = readFileSync(".env", "utf8");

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

function resolveSqlitePath(databaseUrl) {
  const cleanPath = databaseUrl.slice("file:".length).split("?")[0];

  if (cleanPath.startsWith("/")) {
    return cleanPath;
  }

  return resolve(cleanPath);
}
