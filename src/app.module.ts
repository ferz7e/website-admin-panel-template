import { Module } from "@nestjs/common";
import { ServeStaticModule } from "@nestjs/serve-static";
import { join } from "node:path";
import { AppController } from "./app.controller";
import { PrismaModule } from "./prisma/prisma.module";
import { AdminModule } from "./features/admin/admin.module";
import { ContactModule } from "./features/contact/contact.module";
import { AuthModule } from "./features/auth/auth.module";
import { SiteStructureModule } from "./features/site-structure/site-structure.module";

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), "client", "dist"),
      exclude: ["/api", "/api/*path"],
    }),
    PrismaModule,
    AuthModule,
    AdminModule,
    ContactModule,
    SiteStructureModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
