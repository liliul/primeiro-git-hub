import { envSchema } from "../../config/env.js"

const validEnvironment = {
  YOUTUBE_API_KEY: "youtube-key",
  GOOGLE_CLIENT_ID: "google-client-id",
  GOOGLE_CLIENT_SECRET: "google-client-secret",
  GOOGLE_TOKEN_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString("base64"),
  REDIRECT_URI: "http://localhost:3001/auth/google/callback",
  JWT_SECRET: "jwt-secret",
  JWT_REFRESH_SECRET: "jwt-refresh-secret",
  JWT_EXPIRES: "15m",
  JWT_REFRESH_EXPIRES: "7d",
  NODE_ENV: "test",
  POSTGRES_DB: "app",
  POSTGRES_USER: "app",
  POSTGRES_PASSWORD: "password",
  POSTGRES_HOST: "localhost",
  POSTGRES_PORT: "5432",
  ADMIN_NAME: "Admin",
  ADMIN_EMAIL: "admin@example.test",
  ADMIN_PASSWORD: "password",
  ADMIN_ROLE: "admin",
  JWT_SECRET_ADMIN: "admin-jwt-secret",
  JWT_EXPIRES_ADMIN: "15m",
  JWT_SECRET_REFRESH_ADMIN: "admin-refresh-secret",
  JWT_EXPIRES_REFRESH_ADMIN: "1d",
  PASSWORD_PEPPER: "password-pepper",
  CORS_ORIGIN: "",
  PORT: "3001",
  REDIS_URL: ""
}

describe("environment schema", () => {
  it("parses numeric ports and defaults blank optional URLs", () => {
    const result = envSchema.safeParse(validEnvironment)

    expect(result.success).toBe(true)
    if (!result.success) return

    expect(result.data.POSTGRES_PORT).toBe(5432)
    expect(result.data.PORT).toBe(3001)
    expect(result.data.CORS_ORIGIN).toBe("http://localhost:3001")
    expect(result.data.REDIS_URL).toBe("redis://localhost:6379")
  })

  it("rejects malformed encryption keys, URLs, and missing required values", () => {
    const result = envSchema.safeParse({
      ...validEnvironment,
      GOOGLE_TOKEN_ENCRYPTION_KEY: "not-a-32-byte-key",
      REDIRECT_URI: "not-a-url",
      POSTGRES_USER: ""
    })

    expect(result.success).toBe(false)
    if (result.success) return

    const issuePaths = result.error.issues.map((issue) => issue.path.join("."))
    expect(issuePaths).toEqual(expect.arrayContaining([
      "GOOGLE_TOKEN_ENCRYPTION_KEY",
      "REDIRECT_URI",
      "POSTGRES_USER"
    ]))
  })
})
