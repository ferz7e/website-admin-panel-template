import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { PageController } from "./page.controller";
import { PublicStructureController } from "./public-structure.controller";
import { SectionController } from "./section.controller";
import { SiteStructureRepository } from "./site-structure.repository";
import { SiteStructureService } from "./site-structure.service";

@Module({
  imports: [AuthModule],
  controllers: [PublicStructureController, PageController, SectionController],
  providers: [SiteStructureService, SiteStructureRepository],
})
export class SiteStructureModule {}
