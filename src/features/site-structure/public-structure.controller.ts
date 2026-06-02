import { Controller, Get, Query } from "@nestjs/common";
import { assertOptionalUuid } from "../../common/validation";
import { SiteStructureService } from "./site-structure.service";

@Controller("public")
export class PublicStructureController {
  constructor(private readonly siteStructureService: SiteStructureService) {}

  @Get("structure")
  getStructure(
    @Query("uuid") uuid?: string,
    @Query("pageUuid") pageUuid?: string,
  ) {
    return this.siteStructureService.getPublicStructure(
      assertOptionalUuid(uuid ?? pageUuid, uuid ? "uuid" : "pageUuid"),
    );
  }
}
