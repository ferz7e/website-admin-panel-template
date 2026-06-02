import { Injectable, UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcrypt";
import { randomUUID } from "node:crypto";
import { AuthenticatedRequest } from "./jwt-auth.guard";
import { JwtTokenService } from "./jwt.service";
import { AuthRepository } from "./auth.repository";

export interface AuthUser {
  uuid: string;
  user: string;
}

export interface LoginResult {
  accessToken: string;
  expiresAt: Date;
  user: AuthUser;
}

export interface LoginResponse {
  message: string;
  expiresAt: Date;
  user: AuthUser;
}

export interface LogoutResponse {
  message: string;
}

export interface MeResponse {
  user: AuthUser;
  session: {
    uuid: string;
    createdAt: Date;
    expiresAt: Date;
    lastUsedAt: Date | null;
  };
}

const MAX_LOGIN_USER_LENGTH = 80;
const MAX_LOGIN_PASSWORD_LENGTH = 512;

@Injectable()
export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly jwtTokenService: JwtTokenService,
  ) {}

  async login(user: unknown, password: unknown): Promise<LoginResult> {
    if (typeof user !== "string" || typeof password !== "string") {
      throw new UnauthorizedException("Credenciales invalidas.");
    }

    const cleanUser = user.trim();

    if (!cleanUser || !password) {
      throw new UnauthorizedException("Credenciales invalidas.");
    }

    if (
      cleanUser.length > MAX_LOGIN_USER_LENGTH ||
      password.length > MAX_LOGIN_PASSWORD_LENGTH
    ) {
      throw new UnauthorizedException("Credenciales invalidas.");
    }

    const admin = await this.authRepository.findAdminByUser(cleanUser);

    if (!admin) {
      throw new UnauthorizedException("Credenciales invalidas.");
    }

    const isPasswordValid = await bcrypt.compare(password, admin.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException("Credenciales invalidas.");
    }

    const sessionUuid = randomUUID();
    const expiresAt = this.jwtTokenService.getExpiresAt();
    const accessToken = this.jwtTokenService.sign({
      sub: admin.uuid,
      sid: sessionUuid,
      user: admin.user,
    });

    await this.authRepository.createSession(
      sessionUuid,
      admin.uuid,
      this.jwtTokenService.hashToken(accessToken),
      expiresAt,
    );

    return {
      accessToken,
      expiresAt,
      user: {
        uuid: admin.uuid,
        user: admin.user,
      },
    };
  }

  buildLoginResponse(loginResult: LoginResult): LoginResponse {
    return {
      message: "Sesion iniciada correctamente.",
      expiresAt: loginResult.expiresAt,
      user: loginResult.user,
    };
  }

  async logout(
    sessionUuid: string,
    adminUuid: string,
  ): Promise<LogoutResponse> {
    await this.authRepository.revokeSession(sessionUuid, adminUuid);

    return {
      message: "Sesion cerrada correctamente.",
    };
  }

  getMeResponse(request: AuthenticatedRequest): MeResponse {
    return {
      user: {
        uuid: request.session.admin.uuid,
        user: request.session.admin.user,
      },
      session: {
        uuid: request.session.uuid,
        createdAt: request.session.createdAt,
        expiresAt: request.session.expiresAt,
        lastUsedAt: request.session.lastUsedAt,
      },
    };
  }
}
