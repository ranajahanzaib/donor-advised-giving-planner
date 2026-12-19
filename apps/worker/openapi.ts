import { z } from "zod";
import { workspaceSchema, planSchema } from "../../packages/validation";
const paths: Record<string, Record<string, unknown>> = {};
const endpoints: [string, string, boolean][] = [
  ["get", "/charities", false],
  ["get", "/charities/{ein}", false],
  ["get", "/charities/{ein}/evidence", false],
  ["get", "/sponsors", false],
  ["get", "/data-sources", false],
  ["get", "/accounts", true],
  ["post", "/accounts", true],
  ["post", "/accounts/{id}/balances", true],
  ["get", "/plans", true],
  ["post", "/plans", true],
  ["post", "/plans/preview", true],
  ["patch", "/plans/{id}", true],
  ["post", "/plans/{id}/activate", true],
  ["get", "/grants", true],
  ["patch", "/grants/{id}", true],
  ["post", "/grants/{id}/events", true],
  ["get", "/calendar", true],
  ["get", "/dashboard", true],
  ["get", "/notifications", true],
  ["patch", "/notifications/{id}", true],
  ["get", "/exports/grants", true],
  ["get", "/workspace", true],
  ["put", "/workspace", true],
  ["delete", "/account", true],
];
for (const [method, path, privateRoute] of endpoints) {
  const full = "/api/v1" + path;
  const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({
    name: m[1],
    in: "path",
    required: true,
    schema: { type: "string" },
  }));
  const schema =
    path === "/workspace" && method === "put"
      ? z.toJSONSchema(workspaceSchema)
      : path === "/plans/preview"
        ? z.toJSONSchema(planSchema)
        : undefined;
  (paths[full] ??= {})[method] = {
    summary: method.toUpperCase() + " " + path,
    parameters: params,
    security: privateRoute ? [{ session: [] }] : [],
    responses: {
      "200": { description: "Success" },
      "400": { description: "Invalid request" },
      "401": { description: "Authentication required" },
      "409": { description: "Conflict" },
      "429": { description: "Rate limited" },
    },
    ...(schema
      ? {
          requestBody: {
            required: true,
            content: { "application/json": { schema } },
          },
        }
      : {}),
  };
}
export const openapi = {
  openapi: "3.1.0",
  info: { title: "Grant-Out Club API", version: "1.0.0" },
  paths,
  components: {
    securitySchemes: {
      session: {
        type: "apiKey",
        in: "cookie",
        name: "better-auth.session_token",
      },
    },
  },
};
