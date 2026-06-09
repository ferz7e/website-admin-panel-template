import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller";
import { AuthRateLimitService } from "./auth-rate-limit.service";
import { AuthRepository } from "./auth.repository";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { JwtTokenService } from "./jwt.service";

@Module({
  controllers: [AuthController],
  providers: [
    AuthRepository,
    AuthService,
    JwtTokenService,
    JwtAuthGuard,
    AuthRateLimitService,
  ],
  exports: [AuthService, JwtTokenService, JwtAuthGuard],
})
export class AuthModule {}
