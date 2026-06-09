import { HttpException, HttpStatus, Injectable } from "@nestjs/common";

const LOGIN_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_RATE_LIMIT_MAX_FAILED_ATTEMPTS = 10;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

@Injectable()
export class AuthRateLimitService {
  private readonly entries = new Map<string, RateLimitEntry>();

  assertCanAttempt(clientKey: string): void {
    const now = Date.now();
    this.pruneExpiredEntries(now);

    const entry = this.entries.get(clientKey);

    if (!entry || entry.resetAt <= now) {
      return;
    }

    if (entry.count >= LOGIN_RATE_LIMIT_MAX_FAILED_ATTEMPTS) {
      throw new HttpException(
        "Demasiados intentos de login. Intentalo nuevamente mas tarde.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  registerFailedAttempt(clientKey: string): void {
    const now = Date.now();
    this.pruneExpiredEntries(now);

    const entry = this.entries.get(clientKey);

    if (!entry || entry.resetAt <= now) {
      this.entries.set(clientKey, {
        count: 1,
        resetAt: now + LOGIN_RATE_LIMIT_WINDOW_MS,
      });
      return;
    }

    entry.count += 1;
  }

  clearAttempts(clientKey: string): void {
    this.entries.delete(clientKey);
  }

  private pruneExpiredEntries(now: number): void {
    for (const [clientKey, entry] of this.entries.entries()) {
      if (entry.resetAt <= now) {
        this.entries.delete(clientKey);
      }
    }
  }
}
