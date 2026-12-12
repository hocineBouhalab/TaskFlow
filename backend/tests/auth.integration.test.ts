import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/server";
import { closeIntegrationResources, registerTestUser } from "./helpers/integration-fixtures";

const password = "TestPassword123!";
const updatedPassword = "NewTestPassword123!";
const emails: string[] = [];

describe("Authentication API", () => {
  afterAll(async () => {
    await closeIntegrationResources(emails);
  });

  it("registers users and rejects duplicate email addresses", async () => {
    const user = await registerTestUser("Auth User");
    emails.push(user.email);

    const duplicateResponse = await request(app)
      .post("/api/v1/auth/register")
      .send({
        name: "Duplicate User",
        email: user.email,
        password,
      });

    expect(duplicateResponse.status).toBe(400);
  });

  it("supports profile updates, refresh rotation, password changes, and logout", async () => {
    const user = await registerTestUser("Auth Lifecycle User");
    emails.push(user.email);

    const unauthenticatedResponse = await request(app).get("/api/v1/auth/me");
    expect(unauthenticatedResponse.status).toBe(401);
    expect(unauthenticatedResponse.body.stack).toBeUndefined();

    const profileResponse = await request(app)
      .patch("/api/v1/auth/me")
      .set("Cookie", user.cookies)
      .send({ name: "Updated Auth User" });
    expect(profileResponse.status).toBe(200);
    expect(profileResponse.body.data.user.name).toBe("Updated Auth User");

    const refreshResponse = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", user.cookies);
    expect(refreshResponse.status).toBe(200);
    const refreshedCookies = refreshResponse.headers["set-cookie"] as unknown as string[];

    const replayResponse = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", user.cookies);
    expect(replayResponse.status).toBe(401);

    const passwordResponse = await request(app)
      .patch("/api/v1/auth/password")
      .set("Cookie", refreshedCookies)
      .send({ currentPassword: "WrongPassword123!", newPassword: updatedPassword });
    expect(passwordResponse.status).toBe(401);

    const successfulPasswordResponse = await request(app)
      .patch("/api/v1/auth/password")
      .set("Cookie", refreshedCookies)
      .send({ currentPassword: password, newPassword: updatedPassword });
    expect(successfulPasswordResponse.status).toBe(200);
    const passwordChangedCookies = successfulPasswordResponse.headers["set-cookie"] as unknown as string[];

    const staleTokenResponse = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", refreshedCookies);
    expect(staleTokenResponse.status).toBe(401);

    const logoutResponse = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", passwordChangedCookies);
    expect(logoutResponse.status).toBe(200);

    const blacklistedResponse = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", passwordChangedCookies);
    expect(blacklistedResponse.status).toBe(401);

    const missingUserLoginResponse = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: `missing.${user.email}`, password });
    expect(missingUserLoginResponse.status).toBe(404);

    const wrongPasswordLoginResponse = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: user.email, password });
    expect(wrongPasswordLoginResponse.status).toBe(401);

    const loginResponse = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: user.email,
        password: updatedPassword,
      });
    expect(loginResponse.status).toBe(200);
  });
});
