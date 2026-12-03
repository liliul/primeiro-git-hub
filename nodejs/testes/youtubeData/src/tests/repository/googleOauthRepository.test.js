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

  it("creates independent refresh-token rows for sessions on the same Google account", async () => {
    const hashTokenService = {
      hashRefreshToken: (token) => `hash:${token}`
    }
    const firstSessionId = "9a7e4c40-a378-4c79-8cad-e94e3d744d11"
    const secondSessionId = "a18d6a71-dcc1-4d12-9df5-4169a2c83f71"
    repository = new GoogleOauthRepository(pool, hashTokenService, encryptionService)

    await repository.atualizandoRefreshToken({
      sessionId: firstSessionId,
      refreshToken: "refresh-one",
      expiresAt: new Date("2026-01-01T00:00:00.000Z"),
      googleId: "google-sub"
    })
    await repository.atualizandoRefreshToken({
      sessionId: secondSessionId,
      refreshToken: "refresh-two",
      expiresAt: new Date("2026-01-01T00:00:00.000Z"),
      googleId: "google-sub"
    })

    expect(pool.query).toHaveBeenCalledTimes(2)
    expect(pool.query.mock.calls[0][0]).not.toMatch(/ON CONFLICT/i)
    expect(pool.query.mock.calls[0][1]).toEqual([
      firstSessionId,
      "google-sub",
      "hash:refresh-one",
      new Date("2026-01-01T00:00:00.000Z")
    ])
    expect(pool.query.mock.calls[1][1]).toEqual([
      secondSessionId,
      "google-sub",
      "hash:refresh-two",
      new Date("2026-01-01T00:00:00.000Z")
    ])
  })

  it("rotates a refresh token by session ID without affecting the account's other sessions", async () => {
    const sessionId = "9a7e4c40-a378-4c79-8cad-e94e3d744d11"
    repository = new GoogleOauthRepository(pool, {
      hashRefreshToken: (token) => `hash:${token}`
    }, encryptionService)
    pool.query.mockResolvedValue({ rows: [{ id: "session-one" }] })

    await repository.rotacionandoRefreshToken({
      sessionId,
      googleId: "google-sub",
      refreshTokenAntigo: "old-refresh",
      refreshTokenNovo: "new-refresh",
      expiresAt: new Date("2026-01-01T00:00:00.000Z")
    })

    expect(pool.query.mock.calls[0][0]).toMatch(/WHERE id = \$3\s+AND google_id = \$4/i)
    expect(pool.query.mock.calls[0][1]).toEqual([
      "hash:new-refresh",
      new Date("2026-01-01T00:00:00.000Z"),
      sessionId,
      "google-sub",
      "hash:old-refresh"
    ])
  })

  it("disconnects every browser session and removes the account's Google credentials", async () => {
    const client = {
      query: jest.fn().mockResolvedValue({ rowCount: 2 }),
      release: jest.fn()
    }
    pool.connect = jest.fn().mockResolvedValue(client)

    await repository.desconectarGoogle("google-sub")

    expect(client.query).toHaveBeenNthCalledWith(
      2,
      "DELETE FROM refresh_tokens WHERE google_id = $1",
      ["google-sub"]
    )
    expect(client.query).toHaveBeenNthCalledWith(
      3,
      "DELETE FROM google_oauth_tokens WHERE google_id = $1",
      ["google-sub"]
    )
    expect(client.query).toHaveBeenLastCalledWith("COMMIT")
    expect(client.release).toHaveBeenCalled()
  })
})
