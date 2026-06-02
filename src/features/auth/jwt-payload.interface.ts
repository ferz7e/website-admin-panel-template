export interface JwtPayload {
  sub: string;
  sid: string;
  user: string;
  iat: number;
  exp: number;
}
