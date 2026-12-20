import { expect, it } from "vitest";
import app from "../apps/worker";
it("serves public directory with pagination", async () => {
  const r = await app.fetch(
    new Request("http://localhost/api/v1/charities?limit=2"),
    {} as never,
    {} as never,
  );
  expect(r.status).toBe(200);
  expect(((await r.json()) as { items: unknown[] }).items).toHaveLength(2);
});
