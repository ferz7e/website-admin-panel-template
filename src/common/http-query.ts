import { BadRequestException } from "@nestjs/common";

export interface RequestWithClientAddress {
  headers: {
    "x-forwarded-for"?: string | string[];
  };
  ip?: string;
  socket?: {
    remoteAddress?: string;
  };
}

export function getClientAddress(request: RequestWithClientAddress): string {
  const forwardedFor = request.headers["x-forwarded-for"];
  const forwardedForValue = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor;
  const forwardedClient = forwardedForValue?.split(",")[0]?.trim();

  if (shouldTrustProxy() && forwardedClient) {
    return forwardedClient;
  }

  return (
    request.ip || request.socket?.remoteAddress || forwardedClient || "unknown"
  );
}

export function shouldTrustProxy(): boolean {
  return process.env.TRUST_PROXY?.trim().toLowerCase() === "true";
}

export function parseOptionalBooleanQuery(
  value: string | undefined,
  queryName: string,
): boolean | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  throw new BadRequestException(`El query ${queryName} debe ser true o false.`);
}

export function parseOptionalDateQuery(
  value: string | undefined,
  queryName: string,
): Date | undefined {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new BadRequestException(
      `El query ${queryName} debe ser una fecha valida.`,
    );
  }

  return date;
}
