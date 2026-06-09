import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { parseOptionalBooleanQuery } from "../../common/http-query";
import { assertUuid } from "../../common/validation";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SiteStructureService } from "./site-structure.service";

@UseGuards(JwtAuthGuard)
@Controller("pages")
export class PageController {
  constructor(private readonly siteStructureService: SiteStructureService) {}

  @Get()
  getPages(@Query("visible") visible?: string) {
    return this.siteStructureService.getPages(
      parseOptionalBooleanQuery(visible, "visible"),
    );
  }

  @Post()
  createPage(
    @Body("codeKey") codeKey?: unknown,
    @Body("name") name?: unknown,
    @Body("visible") visible?: unknown,
    @Body("order") order?: unknown,
  ) {
    return this.siteStructureService.createPage({
      codeKey,
      name,
      visible,
      order,
    });
  }

  @Patch(":uuid")
  updatePage(
    @Param("uuid") uuid: string,
    @Body("codeKey") codeKey?: unknown,
    @Body("name") name?: unknown,
    @Body("visible") visible?: unknown,
    @Body("order") order?: unknown,
  ) {
    return this.siteStructureService.updatePage(assertUuid(uuid), {
      codeKey,
      name,
      visible,
      order,
    });
  }

  @Delete(":uuid")
  deletePage(@Param("uuid") uuid: string) {
    return this.siteStructureService.deletePage(assertUuid(uuid));
  }

  @Get(":pageUuid/sections")
  getSections(
    @Param("pageUuid") pageUuid: string,
    @Query("visible") visible?: string,
  ) {
    return this.siteStructureService.getSections(
      assertUuid(pageUuid, "pageUuid"),
      parseOptionalBooleanQuery(visible, "visible"),
    );
  }

  @Post(":pageUuid/sections")
  createSection(
    @Param("pageUuid") pageUuid: string,
    @Body("name") name?: unknown,
    @Body("codeKey") codeKey?: unknown,
    @Body("visible") visible?: unknown,
    @Body("order") order?: unknown,
  ) {
    return this.siteStructureService.createSection(
      assertUuid(pageUuid, "pageUuid"),
      {
        name,
        codeKey,
        visible,
        order,
      },
    );
  }
}
