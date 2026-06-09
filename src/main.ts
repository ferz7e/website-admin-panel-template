import { NestFactory } from "@nestjs/core";
import { readFileSync } from "node:fs";
import { AppModule } from "./app.module";

async function bootstrap() {
  loadDotEnv();

  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api", {
    exclude: ["robots.txt", "sitemap.xml"],
  });

  const port = Number(process.env.PORT ?? 8787);
  const host = process.env.HOST ?? "0.0.0.0";
  await app.listen(port, host);

  console.log(`Nest application is running on http://${host}:${port}`);
}

void bootstrap();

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

function unwrapEnvValue(value: string) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}
