import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { charities } from "../../packages/charity-matcher";
import { addMonths, generate, type Rule } from "../../packages/grant-engine";
const base = process.env.TEST_WORKER_URL;
describe.skipIf(!base)("local Worker integration", () => {
  it("isolates accounts and reconciles a plan", async () => {
    const cookies: string[] = [];
    async function signup() {
      const response = await fetch(base + "/api/auth/sign-up/email", {
        method: "POST",
        headers: { Origin: base!, "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Integration test",
          email: randomUUID() + "@example.test",
          password: randomUUID() + randomUUID(),
        }),
      });
      expect(response.status).toBe(200);
      return response.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; ");
    }
    async function call(
      cookie: string,
      path: string,
      method = "GET",
      body?: unknown,
    ) {
      return fetch(base + path, {
        method,
        headers: {
          Cookie: cookie,
          Origin: base!,
          "Content-Type": "application/json",
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    }
    try {
      cookies.push(await signup(), await signup());
      const start = new Date().toISOString().slice(0, 10);
      const rules: Rule[] = [
        {
          id: randomUUID(),
          ein: charities[0].ein,
          cents: 10000,
          start,
          end: addMonths(start, 11),
          frequency: "monthly",
        },
      ];
      const state = {
        balance: 1000000,
        asOf: start,
        reserve: 100000,
        goal: 120000,
        sponsor: "Fidelity Charitable",
        interests: [],
        selected: [charities[0].ein],
        rules,
        grants: generate(rules),
        saved: [],
        theme: "light",
        offset: 0,
        notifications: {},
        onboarded: true,
      };
      expect(
        (await call(cookies[0], "/api/v1/workspace?revision=0", "PUT", state))
          .status,
      ).toBe(200);
      expect(
        (await call(cookies[0], "/api/v1/workspace?revision=0", "PUT", state))
          .status,
      ).toBe(409);
      const other = (await (
        await call(cookies[1], "/api/v1/workspace")
      ).json()) as { state: unknown };
      expect(other.state).toBeNull();
      expect(
        (
          await call(
            cookies[1],
            "/api/v1/grants/" +
              encodeURIComponent(state.grants[0].id) +
              "/events",
            "POST",
            { status: "approved" },
          )
        ).status,
      ).toBe(404);
      expect(
        (
          await call(cookies[0], "/api/v1/accounts/primary/balances", "POST", {
            balance: 900000,
            asOf: start,
          })
        ).status,
      ).toBe(200);
      expect(
        (await call(cookies[0], "/api/v1/plans/primary/activate", "POST", {}))
          .status,
      ).toBe(200);
      if (process.env.TEST_SCHEDULED === "1") {
        const run = () => fetch(base + "/cdn-cgi/local/scheduled?format=json");
        expect((await run()).status).toBe(200);
        const first = (await (
          await call(cookies[0], "/api/v1/notifications")
        ).json()) as unknown[];
        expect(first.length).toBeGreaterThan(0);
        expect((await run()).status).toBe(200);
        const second = (await (
          await call(cookies[0], "/api/v1/notifications")
        ).json()) as unknown[];
        expect(second.length).toBe(first.length);
      }
      expect(
        (
          await call(
            cookies[0],
            "/api/v1/grants/" +
              encodeURIComponent(state.grants[0].id) +
              "/events",
            "POST",
            { status: "recommended" },
          )
        ).status,
      ).toBe(200);
    } finally {
      for (const cookie of cookies)
        await call(cookie, "/api/v1/account", "DELETE");
    }
  });
});
