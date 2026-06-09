import { BadRequestException, Controller, Get, Query } from "@nestjs/common";
import { assertOptionalUuid } from "../../common/validation";
import { SiteStructureService } from "./site-structure.service";

@Controller("public")
export class PublicStructureController {
  constructor(private readonly siteStructureService: SiteStructureService) {}

  @Get("structure")
  getStructure(
    @Query("uuid") uuid?: string,
    @Query("codeKey") codeKey?: string,
    @Query("pageUuid") pageUuid?: string,
  ) {
    const cleanCodeKey = cleanOptionalCodeKey(codeKey);

    return this.siteStructureService.getPublicStructure({
      pageCodeKey: cleanCodeKey,
      pageUuid: assertOptionalUuid(uuid ?? pageUuid, uuid ? "uuid" : "pageUuid"),
    });
  }
}

function cleanOptionalCodeKey(value?: string) {
  if (value === undefined) {
    return undefined;
  }

  const cleanValue = value.trim();

  if (!cleanValue) {
    return undefined;
  }

  if (cleanValue.length > 120) {
    throw new BadRequestException(
      "El campo codeKey no puede superar 120 caracteres.",
    );
  }

  return cleanValue;
}
