import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import {
  getClientAddress,
  RequestWithClientAddress,
} from "../../common/http-query";
import {
  AUTH_COOKIE_NAME,
  CookieResponse,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from "./auth-cookie";
import { AuthRateLimitService } from "./auth-rate-limit.service";
import { AuthService } from "./auth.service";
import { AuthenticatedRequest, JwtAuthGuard } from "./jwt-auth.guard";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly authRateLimitService: AuthRateLimitService,
  ) {}

  @HttpCode(200)
  @Post("login")
  async login(
    @Body("user") user: string,
    @Body("password") password: string,
    @Req() request: RequestWithClientAddress,
    @Res({ passthrough: true }) response: CookieResponse,
  ) {
    const clientAddress = getClientAddress(request);

    this.authRateLimitService.assertCanAttempt(clientAddress);

    let loginResult: Awaited<ReturnType<AuthService["login"]>>;

    try {
      loginResult = await this.authService.login(user, password);
      this.authRateLimitService.clearAttempts(clientAddress);
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        this.authRateLimitService.registerFailedAttempt(clientAddress);
      }

      throw error;
    }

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
