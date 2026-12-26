const requests = new Map<string, number[]>();
let warnedInMemory = false;

export interface RateLimitResult {
  limited: boolean;
  backend: "upstash" | "memory" | "unavailable";
}

export interface RateLimitOptions {
  limit?: number;
  windowSeconds?: number;
  failClosed?: boolean;
}

export function getRateLimitBackendStatus(): "upstash" | "memory" | "unconfigured" {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return "upstash";
  }
  return process.env.RATE_LIMIT_FAIL_CLOSED === "true" ? "unconfigured" : "memory";
}

export function isRateLimited(key: string, limit = 30, windowMs = 60_000): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;
  const recentRequests = (requests.get(key) ?? []).filter((timestamp) => timestamp > windowStart);

  recentRequests.push(now);
  requests.set(key, recentRequests);

  return recentRequests.length > limit;
}

export async function checkRateLimit(
  key: string,
  options: RateLimitOptions = {}
): Promise<RateLimitResult> {
  const limit = options.limit ?? 30;
  const windowSeconds = options.windowSeconds ?? 60;
  const failClosed = options.failClosed ?? false;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (url && token) {
    try {
      const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
      const redisKey = `outreachai:rl:${key}:${bucket}`;
      const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", redisKey],
          ["EXPIRE", redisKey, windowSeconds],
        ]),
        cache: "no-store",
      });

      if (!res.ok) {
        return { limited: failClosed, backend: "unavailable" };
      }

      const data = await res.json();
      const count = Number(data?.[0]?.result ?? 0);
      return { limited: count > limit, backend: "upstash" };
    } catch {
      return { limited: failClosed, backend: "unavailable" };
    }
  }

  if (failClosed && process.env.RATE_LIMIT_FAIL_CLOSED === "true") {
    return { limited: true, backend: "unavailable" };
  }

  if (process.env.VERCEL === "1" && !warnedInMemory) {
    warnedInMemory = true;
    console.warn(
      "[rate-limit] UPSTASH_REDIS_REST_URL/TOKEN not configured; falling back to process-local memory. Set RATE_LIMIT_FAIL_CLOSED=true once Upstash is configured."
    );
  }

  return {
    limited: isRateLimited(key, limit, windowSeconds * 1000),
    backend: "memory",
  };
}
