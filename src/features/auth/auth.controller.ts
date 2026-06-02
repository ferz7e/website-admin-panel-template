import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  AUTH_COOKIE_NAME,
  CookieResponse,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from "./auth-cookie";
import { AuthService } from "./auth.service";
import { AuthenticatedRequest, JwtAuthGuard } from "./jwt-auth.guard";

@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @HttpCode(200)
  @Post("login")
  async login(
    @Body("user") user: string,
    @Body("password") password: string,
    @Res({ passthrough: true }) response: CookieResponse,
  ) {
    const loginResult = await this.authService.login(user, password);

    response.cookie(
      AUTH_COOKIE_NAME,
      loginResult.accessToken,
      getAuthCookieOptions(loginResult.expiresAt),
    );

    return this.authService.buildLoginResponse(loginResult);
  }

  @UseGuards(JwtAuthGuard)
  @HttpCode(200)
  @Post("logout")
  async logout(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: CookieResponse,
  ) {
    const logoutResult = await this.authService.logout(
      request.user.sid,
      request.user.sub,
    );

    response.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());

    return logoutResult;
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  me(@Req() request: AuthenticatedRequest) {
    return this.authService.getMeResponse(request);
  }
}
