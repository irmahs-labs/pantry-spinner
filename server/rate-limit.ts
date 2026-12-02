import type { MiddlewareHandler } from "hono";

/**
 * Who is asking, for the rate limits. Requests come through Cloudflare, then
 * the proxy's Caddy, which trusts no proxy and so sets X-Forwarded-For to the
 * Cloudflare server that relayed the request: shared by many visitors, and one
 * visitor spreads over many. Cloudflare names the visitor in CF-Connecting-IP.
 * X-Forwarded-For stays for requests that skip Cloudflare (local runs). The
 * address is only held in memory, for one window, and never stored or logged.
 */
export const clientKey = (header: (name: string) => string | undefined) =>
  header("cf-connecting-ip")?.trim() ||
  header("x-forwarded-for")?.split(",")[0]?.trim() ||
  "unknown";

interface Limit {
  /** How many requests one visitor may make in a window */
  max: number;
  windowMs: number;
  /** Which requests count; the rest pass untouched */
  counts?: (method: string) => boolean;
}

/**
 * At most `max` requests per visitor per window. The windows are fixed and
 * shared: every count is forgotten when one ends, so the memory it holds is
 * bounded by the visitors of a single window.
 */
export const rateLimit = ({
  max,
  windowMs,
  counts = () => true,
}: Limit): MiddlewareHandler => {
  let windowStart = 0;
  let seen = new Map<string, number>();

  return async (c, next) => {
    if (!counts(c.req.method)) {
      return await next();
    }

    const now = Date.now();

    if (now - windowStart >= windowMs) {
      windowStart = now;
      seen = new Map();
    }

    const key = clientKey((name) => c.req.header(name));
    const used = (seen.get(key) ?? 0) + 1;
    seen.set(key, used);

    if (used > max) {
      const wait = Math.ceil((windowStart + windowMs - now) / 1000);
      c.header("retry-after", String(Math.max(wait, 1)));

      return c.json({ error: "Too many requests; try again shortly." }, 429);
    }

    return await next();
  };
};
