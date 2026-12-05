import "dotenv/config";

const isTest = process.env.NODE_ENV === "test";

const readSecret = (key: string): string => {
  const value = process.env[key]?.trim();
  if (!value) {
    if (isTest) {
      return `taskflow-test-only-${key.toLowerCase()}-secret`;
    }
    throw new Error(`${key} must be configured`);
  }

  if (
    process.env.NODE_ENV === "production" &&
    (value.length < 32 || value.startsWith("replace_with"))
  ) {
    throw new Error(`${key} must be at least 32 characters in production`);
  }

  return value;
};

export const jwtAccessSecret = readSecret("JWT_ACCESS_SECRET");
export const jwtRefreshSecret = readSecret("JWT_REFRESH_SECRET");

if (jwtAccessSecret === jwtRefreshSecret) {
  throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different");
}
