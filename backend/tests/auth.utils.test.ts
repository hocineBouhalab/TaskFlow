import { describe, it, expect } from "vitest";
import {
  hashPassword,
  comparePasswords,
  generateTokens,
  verifyAccessToken,
  verifyRefreshToken,
} from "../src/utils/auth";
import { signupSchema, loginSchema } from "../src/modules/auth/auth.schema";
import { createTaskSchema } from "../src/modules/tasks/task.schema";
import { validate } from "../src/middlewares/validate";

describe("Auth Utilities", () => {
  it("hashes and verifies passwords correctly", async () => {
    const plain = "StrongPass123!";
    const hashed = await hashPassword(plain);

    expect(hashed).not.toBe(plain);
    expect(await comparePasswords(plain, hashed)).toBe(true);
    expect(await comparePasswords("WrongPass123!", hashed)).toBe(false);
  });

  it("generates and verifies access and refresh JWT tokens", () => {
    const { accessToken, refreshToken } = generateTokens(
      "user-123",
      "USER",
      "demo@taskflow.local",
    );

    const decodedAccess = verifyAccessToken(accessToken) as {
      userId: string;
      role: string;
      email: string;
    };
    const decodedRefresh = verifyRefreshToken(refreshToken) as {
      userId: string;
      role: string;
      email: string;
    };

    expect(decodedAccess.userId).toBe("user-123");
    expect(decodedAccess.role).toBe("USER");
    expect(decodedAccess.email).toBe("demo@taskflow.local");
    expect(decodedRefresh.userId).toBe("user-123");

    const secondPair = generateTokens(
      "user-123",
      "USER",
      "demo@taskflow.local",
    );
    expect(secondPair.accessToken).not.toBe(accessToken);
    expect(secondPair.refreshToken).not.toBe(refreshToken);
  });
});

describe("Validation Schemas", () => {
  it("rejects weak password and invalid email on signup", () => {
    const result = signupSchema.safeParse({
      body: {
        name: "Ab",
        email: "not-an-email",
        password: "123",
      },
    });

    expect(result.success).toBe(false);
  });

  it("accepts valid login payload", () => {
    const result = loginSchema.safeParse({
      body: {
        email: "demo@taskflow.local",
        password: "Password123!",
      },
    });

    expect(result.success).toBe(true);
  });

  it("validates task creation payload", () => {
    const valid = createTaskSchema.safeParse({
      body: {
        title: "Implement CI pipeline",
        description: "Add Vitest and Docker checks",
        priority: "HIGH",
        status: "TODO",
        projectId: "550e8400-e29b-41d4-a716-446655440000",
      },
    });

    const invalid = createTaskSchema.safeParse({
      body: {
        title: "Hi",
        description: "Short",
        priority: "INVALID",
        status: "TODO",
        projectId: "not-a-uuid",
      },
    });

    expect(valid.success).toBe(true);
    expect(invalid.success).toBe(false);
  });

  it("accepts review status and urgent priority for task creation", () => {
    const result = createTaskSchema.safeParse({
      body: {
        title: "Review release candidate",
        description: "Confirm the release is ready",
        priority: "URGENT",
        status: "IN_REVIEW",
        projectId: "550e8400-e29b-41d4-a716-446655440000",
      },
    });

    expect(result.success).toBe(true);
  });

  it("forwards the first specific Zod issue message from validate middleware", async () => {
    const middleware = validate(loginSchema);
    let forwardedError: { message?: string; statusCode?: number } | undefined;

    await middleware(
      { body: { email: "invalid-email", password: "123" }, params: {}, query: {} } as never,
      {} as never,
      ((err?: unknown) => {
        forwardedError = err as { message?: string; statusCode?: number };
      }) as never,
    );

    expect(forwardedError?.statusCode).toBe(400);
    expect(forwardedError?.message).toBe("Invalid email");
  });
});
