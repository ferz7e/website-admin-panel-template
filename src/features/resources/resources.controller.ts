import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { assertUuid } from "../../common/validation";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ResourceItemPayload, ResourcesService } from "./resources.service";

@Controller()
export class ResourcesController {
  constructor(private readonly resourcesService: ResourcesService) {}

  @Get("public/resources")
  getPublicResources() {
    return this.resourcesService.getPublicResources();
  }

  @Get("public/resources/:key")
  getPublicResource(@Param("key") key: string) {
    return this.resourcesService.getPublicResources(key);
  }

  @Get("public/resources/:key/items")
  getPublicItems(@Param("key") key: string) {
    return this.resourcesService.getPublicItems(key);
  }

  @UseGuards(JwtAuthGuard)
  @Get("resources")
  getAdminResources() {
    return this.resourcesService.getAdminResources();
  }

  @UseGuards(JwtAuthGuard)
  @Get("resources/:key/items")
  getAdminItems(@Param("key") key: string) {
    return this.resourcesService.getAdminItems(key);
  }

  @UseGuards(JwtAuthGuard)
  @Post("resources/:key/items")
  createItem(@Param("key") key: string, @Body() payload: ResourceItemPayload) {
    return this.resourcesService.createItem(key, payload);
  }

  @UseGuards(JwtAuthGuard)
  @Patch("resources/items/:uuid")
  updateItem(
    @Param("uuid") uuid: string,
    @Body() payload: ResourceItemPayload,
  ) {
    return this.resourcesService.updateItem(assertUuid(uuid), payload);
  }

  @UseGuards(JwtAuthGuard)
  @Delete("resources/items/:uuid")
  deleteItem(@Param("uuid") uuid: string) {
    return this.resourcesService.deleteItem(assertUuid(uuid));
  }
}
