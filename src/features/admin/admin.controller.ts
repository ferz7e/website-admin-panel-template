import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from "@nestjs/common";
import { assertUuid } from "../../common/validation";
import { AuthenticatedRequest, JwtAuthGuard } from "../auth/jwt-auth.guard";
import { AdminService } from "./admin.service";

@UseGuards(JwtAuthGuard)
@Controller("admins")
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get()
  listAdmins() {
    return this.adminService.listAdmins();
  }

  @Post()
  createAdmin(
    @Body("user") user?: unknown,
    @Body("password") password?: unknown,
    @Body("superuserPassword") superuserPassword?: unknown,
  ) {
    return this.adminService.createAdmin(user, password, superuserPassword);
  }

  @Delete(":uuid")
  deleteAdmin(
    @Param("uuid") uuid: string,
    @Body("superuserPassword") superuserPassword: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.adminService.deleteAdmin(
      assertUuid(uuid),
      superuserPassword,
      request.user.sub,
    );
  }
}
