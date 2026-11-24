import { jest } from "@jest/globals"
import GoogleOauthRepository from "../../googleOauth/googleOauthRepository.js"
import GoogleTokenEncryptionService from "../../utils/googleTokenEncryptionService.js"

const encryptionService = new GoogleTokenEncryptionService(Buffer.alloc(32, 8).toString("base64"))

describe("GoogleOauthRepository token encryption", () => {
  let repository
  let pool

  beforeEach(() => {
    pool = { query: jest.fn() }
    repository = new GoogleOauthRepository(pool, null, encryptionService)
  })

  it("stores Google tokens encrypted and leaves a missing refresh token null", async () => {
    await repository.googleOauthTokens({
      sub: "google-sub",
      email: "user@example.test",
      accessToken: "access-token",
      refreshToken: null,
      expiresAt: new Date("2026-01-01T00:00:00.000Z")
    })

    const values = pool.query.mock.calls[0][1]
    expect(values[2]).not.toBe("access-token")
    expect(encryptionService.decrypt(values[2], "google-sub")).toBe("access-token")
    expect(values[3]).toBeNull()
  })

  it("decrypts stored tokens when loading an account", async () => {
    pool.query.mockResolvedValue({
      rows: [{
        google_id: "google-sub",
        access_token: encryptionService.encrypt("access-token", "google-sub"),
        refresh_token: encryptionService.encrypt("refresh-token", "google-sub")
      }]
    })

    const token = await repository.encontrandoGoogleID("google-sub")

    expect(token.access_token).toBe("access-token")
    expect(token.refresh_token).toBe("refresh-token")
  })

  it("encrypts renewed access tokens before updating the database", async () => {
    await repository.atualizandoToken({
      newAccessToken: "renewed-access-token",
      expiresAt: new Date("2026-01-01T00:00:00.000Z"),
      sub: "google-sub"
    })

    const values = pool.query.mock.calls[0][1]
    expect(values[0]).not.toBe("renewed-access-token")
    expect(encryptionService.decrypt(values[0], "google-sub")).toBe("renewed-access-token")
  })
})
