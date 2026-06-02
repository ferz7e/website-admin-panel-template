import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  UseGuards,
} from "@nestjs/common";
import { assertUuid } from "../../common/validation";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SiteStructureService } from "./site-structure.service";

@UseGuards(JwtAuthGuard)
@Controller("sections")
export class SectionController {
  constructor(private readonly siteStructureService: SiteStructureService) {}

  @Patch(":uuid")
  updateSection(
    @Param("uuid") uuid: string,
    @Body("name") name?: unknown,
    @Body("codeKey") codeKey?: unknown,
    @Body("visible") visible?: unknown,
    @Body("order") order?: unknown,
  ) {
    return this.siteStructureService.updateSection(assertUuid(uuid), {
      name,
      codeKey,
      visible,
      order,
    });
  }

  @Delete(":uuid")
  deleteSection(@Param("uuid") uuid: string) {
    return this.siteStructureService.deleteSection(assertUuid(uuid));
  }
}
