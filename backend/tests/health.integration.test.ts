import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/server";
import { closeIntegrationResources } from "./helpers/integration-fixtures";

describe("Health API", () => {
  afterAll(async () => {
    await closeIntegrationResources([]);
  });

  it("reports database and Redis as healthy", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("OK");
    expect(response.body.services.database).toBe("UP");
    expect(response.body.services.redis).toBe("UP");
  });
});
