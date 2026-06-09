import { Module } from "@nestjs/common";
import { ServeStaticModule } from "@nestjs/serve-static";
import { join } from "node:path";
import { AppController } from "./app.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { AdminModule } from "./features/admin/admin.module";
import { ContactModule } from "./features/contact/contact.module";
import { AuthModule } from "./features/auth/auth.module";
import { SiteStructureModule } from "./features/site-structure/site-structure.module";
import { ResourcesModule } from "./features/resources/resources.module";

@Module({
  imports: [
    ServeStaticModule.forRoot({
      exclude: ["/api", "/api/*path"],
      rootPath: join(process.cwd(), "public"),
      serveRoot: "/",
    }),
    ServeStaticModule.forRoot({
      exclude: ["/api", "/api/*path", "/uploads", "/uploads/*path"],
      rootPath: join(process.cwd(), "client", "dist"),
    }),
    PrismaModule,
    AuthModule,
    AdminModule,
    ContactModule,
    SiteStructureModule,
    ResourcesModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
