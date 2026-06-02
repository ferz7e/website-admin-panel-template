import { Injectable, UnauthorizedException } from "@nestjs/common";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { JwtPayload } from "./jwt-payload.interface";

@Injectable()
export class JwtTokenService {
  readonly accessTokenExpiresInSeconds = 60 * 60 * 24;

  private readonly secret = getJwtSecret();

  sign(
    payload: Omit<JwtPayload, "iat" | "exp">,
    expiresInSeconds = this.accessTokenExpiresInSeconds,
  ): string {
    const now = Math.floor(Date.now() / 1000);
    const fullPayload: JwtPayload = {
      ...payload,
      iat: now,
      exp: now + expiresInSeconds,
    };

    const header = this.base64UrlEncode({ alg: "HS256", typ: "JWT" });
    const body = this.base64UrlEncode(fullPayload);
    const signature = this.signData(`${header}.${body}`);

    return `${header}.${body}.${signature}`;
  }

  verify(token: string): JwtPayload {
    const [header, body, signature] = token.split(".");

    if (!header || !body || !signature) {
      throw new UnauthorizedException("Token invalido.");
    }

    this.assertSupportedHeader(header);

    const expectedSignature = this.signData(`${header}.${body}`);

    if (!this.isSafeEqual(signature, expectedSignature)) {
      throw new UnauthorizedException("Token invalido.");
    }

    const payload = this.decodePayload(body);
    const now = Math.floor(Date.now() / 1000);

    if (payload.exp <= now) {
      throw new UnauthorizedException("Token expirado.");
    }

    return payload;
  }

  hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  getExpiresAt(expiresInSeconds = this.accessTokenExpiresInSeconds): Date {
    return new Date(Date.now() + expiresInSeconds * 1000);
  }

  private signData(data: string): string {
    return createHmac("sha256", this.secret).update(data).digest("base64url");
  }

  private base64UrlEncode(value: unknown): string {
    return Buffer.from(JSON.stringify(value)).toString("base64url");
  }

  private decodePayload(body: string): JwtPayload {
    try {
      const parsed: unknown = JSON.parse(
        Buffer.from(body, "base64url").toString("utf8"),
      );

      if (!this.isJwtPayload(parsed)) {
        throw new Error("Invalid payload");
      }

      return parsed;
    } catch {
      throw new UnauthorizedException("Token invalido.");
    }
  }

  private assertSupportedHeader(header: string): void {
    try {
      const parsed: unknown = JSON.parse(
        Buffer.from(header, "base64url").toString("utf8"),
      );

      if (!parsed || typeof parsed !== "object") {
        throw new Error("Invalid header");
      }

      const jwtHeader = parsed as { alg?: unknown; typ?: unknown };

      if (jwtHeader.alg !== "HS256" || jwtHeader.typ !== "JWT") {
        throw new Error("Unsupported header");
      }
    } catch {
      throw new UnauthorizedException("Token invalido.");
    }
  }

  private isJwtPayload(value: unknown): value is JwtPayload {
    if (!value || typeof value !== "object") {
      return false;
    }

    const payload = value as Partial<JwtPayload>;

    return (
      typeof payload.sub === "string" &&
      typeof payload.sid === "string" &&
      typeof payload.user === "string" &&
      typeof payload.iat === "number" &&
      typeof payload.exp === "number"
    );
  }

  private isSafeEqual(value: string, expected: string): boolean {
    const valueBuffer = Buffer.from(value);
    const expectedBuffer = Buffer.from(expected);

    if (valueBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(valueBuffer, expectedBuffer);
  }
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET debe estar configurado en produccion.");
  }

  return secret ?? "change-this-local-development-jwt-secret";
}
