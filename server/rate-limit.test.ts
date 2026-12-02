import { Hono } from "hono";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clientKey, rateLimit } from "./rate-limit";

const headers =
  (values: Record<string, string>) =>
  (name: string): string | undefined =>
    values[name];

describe("clientKey", () => {
  it("names the visitor Cloudflare names, not the Cloudflare server", () => {
    expect(
      clientKey(
        headers({
          "cf-connecting-ip": "203.0.113.7",
          "x-forwarded-for": "172.70.1.1",
        })
      )
    ).toBe("203.0.113.7");
  });

  it("falls back on X-Forwarded-For's first address off Cloudflare", () => {
    expect(
      clientKey(headers({ "x-forwarded-for": "198.51.100.2, 10.0.0.1" }))
    ).toBe("198.51.100.2");
  });
});

const appWith = (max: number) => {
  const app = new Hono();
  app.use(
    "*",
    rateLimit({ counts: (method) => method !== "GET", max, windowMs: 60_000 })
  );
  app.all("*", (c) => c.text("ok"));

  return app;
};

/** The status of one save from `ip` */
const put = async (app: Hono, ip: string) => {
  const response = await app.request("/", {
    headers: { "cf-connecting-ip": ip },
    method: "PUT",
  });

  return response.status;
};

describe("rateLimit", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("refuses one visitor past the limit, and no one else", async () => {
    const app = appWith(2);

    expect(await put(app, "203.0.113.7")).toBe(200);
    expect(await put(app, "203.0.113.7")).toBe(200);

    const refused = await app.request("/", {
      headers: { "cf-connecting-ip": "203.0.113.7" },
      method: "PUT",
    });

    expect(refused.status).toBe(429);
    expect(refused.headers.get("retry-after")).toBeTruthy();
    expect(await put(app, "203.0.113.8")).toBe(200);
  });

  it("does not count requests it is not asked to", async () => {
    const app = appWith(1);
    const statuses: number[] = [];

    for (let i = 0; i < 5; i += 1) {
      // oxlint-disable-next-line eslint/no-await-in-loop -- one after another is the point
      const response = await app.request("/");
      statuses.push(response.status);
    }

    expect(statuses).toStrictEqual([200, 200, 200, 200, 200]);
  });

  it("forgets every count when the window ends", async () => {
    vi.useFakeTimers();
    const app = appWith(1);

    expect(await put(app, "203.0.113.7")).toBe(200);
    expect(await put(app, "203.0.113.7")).toBe(429);

    vi.advanceTimersByTime(60_000);
    expect(await put(app, "203.0.113.7")).toBe(200);
  });
});
