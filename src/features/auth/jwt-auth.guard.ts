import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { JwtPayload } from "./jwt-payload.interface";
import { JwtTokenService } from "./jwt.service";
import { AUTH_COOKIE_NAME } from "./auth-cookie";

interface RequestWithHeaders {
  headers: {
    authorization?: string;
    cookie?: string;
  };
}

export interface AuthenticatedSession {
  uuid: string;
  adminUuid: string;
  createdAt: Date;
  expiresAt: Date;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  admin: {
    uuid: string;
    user: string;
  };
}

export interface AuthenticatedRequest extends RequestWithHeaders {
  user: JwtPayload;
  session: AuthenticatedSession;
  accessToken: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtTokenService: JwtTokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractToken(request);
    const payload = this.jwtTokenService.verify(token);
    const tokenHash = this.jwtTokenService.hashToken(token);

    // El token solo identifica la sesion; la DB confirma que sigue viva y no fue revocada.
    const session = await this.prisma.session.findFirst({
      where: {
        uuid: payload.sid,
        adminUuid: payload.sub,
        tokenHash,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        admin: {
          select: {
            uuid: true,
            user: true,
          },
        },
      },
    });

    if (!session) {
      throw new UnauthorizedException("Sesion invalida o cerrada.");
    }

    const updatedSession = await this.prisma.session.update({
      where: {
        uuid: session.uuid,
      },
      data: {
        lastUsedAt: new Date(),
      },
      include: {
        admin: {
          select: {
            uuid: true,
            user: true,
          },
        },
      },
    });

    request.user = payload;
    request.session = updatedSession;
    request.accessToken = token;

    return true;
  }

  private extractToken(request: RequestWithHeaders): string {
    const tokenFromCookie = this.extractCookieToken(request.headers.cookie);

    if (tokenFromCookie) {
      return tokenFromCookie;
    }

    const authorization = request.headers.authorization;

    if (!authorization) {
      throw new UnauthorizedException("Sesion requerida.");
    }

    const [type, token] = authorization.split(" ");

    if (type !== "Bearer" || !token) {
      throw new UnauthorizedException("Sesion requerida.");
    }

    return token;
  }

  private extractCookieToken(
    cookieHeader: string | undefined,
  ): string | undefined {
    if (!cookieHeader) {
      return undefined;
    }

    const cookies = cookieHeader.split(";");

    for (const cookie of cookies) {
      const [rawName, ...rawValue] = cookie.trim().split("=");

      if (rawName === AUTH_COOKIE_NAME) {
        try {
          return decodeURIComponent(rawValue.join("="));
        } catch {
          throw new UnauthorizedException("Sesion requerida.");
        }
      }
    }

    return undefined;
  }
}
