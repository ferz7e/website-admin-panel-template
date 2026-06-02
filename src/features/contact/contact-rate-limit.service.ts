import { HttpException, HttpStatus, Injectable } from "@nestjs/common";

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_MESSAGES = 5;

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

@Injectable()
export class ContactRateLimitService {
  private readonly entries = new Map<string, RateLimitEntry>();

  assertCanSend(clientKey: string): void {
    const now = Date.now();
    this.pruneExpiredEntries(now);

    const entry = this.entries.get(clientKey);

    if (!entry || entry.resetAt <= now) {
      this.entries.set(clientKey, {
        count: 1,
        resetAt: now + RATE_LIMIT_WINDOW_MS,
      });
      return;
    }

    if (entry.count >= RATE_LIMIT_MAX_MESSAGES) {
      throw new HttpException(
        "Demasiados mensajes enviados. Intentalo nuevamente mas tarde.",
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    entry.count += 1;
  }

  private pruneExpiredEntries(now: number): void {
    for (const [clientKey, entry] of this.entries.entries()) {
      if (entry.resetAt <= now) {
        this.entries.delete(clientKey);
      }
    }
  }
}
