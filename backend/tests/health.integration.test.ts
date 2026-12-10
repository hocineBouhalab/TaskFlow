import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/server";
import { getAllowedOrigins } from "../src/lib/socket";
import { closeIntegrationResources } from "./helpers/integration-fixtures";

describe("Health API", () => {
  afterAll(async () => {
    await closeIntegrationResources([]);
  });

  it.each(getAllowedOrigins())(
    "allows preflight requests from configured origin %s",
    async (clientOrigin) => {
    const response = await request(app)
      .options("/api/v1/auth/login")
      .set("Origin", clientOrigin)
      .set("Access-Control-Request-Method", "POST");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(clientOrigin);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
    },
  );

  it("normalizes comma-separated origins and trailing slashes", () => {
    const previousClientUrl = process.env.CLIENT_URL;
    process.env.CLIENT_URL =
      "https://taskflow.example/,http://localhost:3000";

    try {
      expect(getAllowedOrigins()).toEqual([
        "https://taskflow.example",
        "http://localhost:3000",
      ]);
    } finally {
      if (previousClientUrl === undefined) {
        delete process.env.CLIENT_URL;
      } else {
        process.env.CLIENT_URL = previousClientUrl;
      }
    }
  });

  it("does not turn a disallowed origin into a server error", async () => {
    const response = await request(app)
      .options("/api/v1/auth/login")
      .set("Origin", "https://not-allowed.example")
      .set("Access-Control-Request-Method", "POST");

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    expect(response.status).not.toBe(500);
  });

  it("reports database and Redis as healthy", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("OK");
    expect(response.body.services.database).toBe("UP");
    expect(response.body.services.redis).toBe("UP");
  });
});
