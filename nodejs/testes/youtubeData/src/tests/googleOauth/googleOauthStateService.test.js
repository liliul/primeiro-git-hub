import { createHash } from "node:crypto"
import { jest } from "@jest/globals"
import axios from "axios"
import GoogleOauthStateService from "../../googleOauth/googleOauthStateService.js"
import GoogleOauthAdapter from "../../googleOauth/googleOauthAdapter.js"
import GoogleOauthService from "../../googleOauth/googleOauthService.js"

describe("GoogleOauthStateService", () => {
  let stateService
  let values
  let redis

  beforeEach(() => {
    values = new Map()
    redis = {
      set: jest.fn(async (key, value, options) => {
        if (options.NX && values.has(key)) return null
        values.set(key, value)
        return "OK"
      }),
      get: jest.fn(async (key) => values.get(key) ?? null),
      getDel: jest.fn(async (key) => {
        const value = values.get(key) ?? null
        values.delete(key)
        return value
      })
    }
    stateService = new GoogleOauthStateService(redis)
  })

  it("creates short-lived state and an S256 challenge", async () => {
    const transaction = await stateService.createTransaction()
    const stored = JSON.parse(values.get(
      `oauth:google:transaction:${transaction.transactionId}`
    ))
    const expectedChallenge = createHash("sha256")
      .update(stored.codeVerifier)
      .digest("base64url")

    expect(transaction.state).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(transaction.nonce).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(stored.nonce).toBe(transaction.nonce)
    expect(transaction.codeChallenge).toBe(expectedChallenge)
    expect(redis.set).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(String),
      { EX: 300, NX: true }
    )
  })

  it("rejects a mismatched state without consuming the valid transaction", async () => {
    const transaction = await stateService.createTransaction()

    await expect(
      stateService.consumeTransaction(transaction.transactionId, "A".repeat(43))
    ).rejects.toMatchObject({ statusCode: 401 })

    const consumed = await stateService.consumeTransaction(
      transaction.transactionId,
      transaction.state
    )
    expect(consumed.codeVerifier).toBeTruthy()
  })

  it("allows a transaction to be consumed only once", async () => {
    const transaction = await stateService.createTransaction()

    await stateService.consumeTransaction(transaction.transactionId, transaction.state)

    await expect(
      stateService.consumeTransaction(transaction.transactionId, transaction.state)
    ).rejects.toMatchObject({ statusCode: 401 })
  })
})

describe("Google OAuth PKCE wiring", () => {
  it("adds state and an S256 challenge to the Google authorization URL", () => {
    const adapter = new GoogleOauthAdapter({
      CLIENT_ID: "client-id",
      CLIENT_SECRET: "client-secret",
      REDIRECT_URI: "https://example.test/auth/google/callback",
      JWT_SECRET: "jwt-secret",
      JWT_EXPIRES: "15m"
    })
    const service = new GoogleOauthService(adapter, {})
    const state = "S".repeat(43)
    const nonce = "N".repeat(43)
    const codeChallenge = "C".repeat(43)
    const authorizationUrl = new URL(service.construaGoogleOauthService({
      state,
      nonce,
      codeChallenge
    }))

    expect(authorizationUrl.searchParams.get("state")).toBe(state)
    expect(authorizationUrl.searchParams.get("nonce")).toBe(nonce)
    expect(authorizationUrl.searchParams.get("code_challenge")).toBe(codeChallenge)
    expect(authorizationUrl.searchParams.get("code_challenge_method")).toBe("S256")
  })

  it("sends the PKCE verifier to Google's token endpoint", async () => {
    const adapter = new GoogleOauthAdapter({
      CLIENT_ID: "client-id",
      CLIENT_SECRET: "client-secret",
      REDIRECT_URI: "https://example.test/auth/google/callback",
      JWT_SECRET: "jwt-secret",
      JWT_EXPIRES: "15m"
    })
    const post = jest.spyOn(axios, "post").mockResolvedValue({ data: {} })

    try {
      await adapter.chamandoGoogleApisToken("authorization-code", "pkce-verifier")

      const requestBody = new URLSearchParams(post.mock.calls[0][1])
      expect(requestBody.get("code_verifier")).toBe("pkce-verifier")
    } finally {
      post.mockRestore()
    }
  })

  it("passes the verifier into the authorization-code exchange", async () => {
    const adapter = {
      chamandoGoogleApisToken: jest.fn().mockResolvedValue({
        data: {
          access_token: "google-access",
          refresh_token: null,
          expires_in: 3600,
          id_token: "google-id-token"
        }
      }),
      verifacandoIDToken: jest.fn().mockResolvedValue({
        sub: "google-sub",
        email: "user@example.test",
        email_verified: true
      }),
      gerarJwtTokens: jest.fn().mockReturnValue({
        accessToken: "app-access",
        refreshToken: "app-refresh"
      })
    }
    const repository = {
      criarGoogleUsers: jest.fn(),
      googleOauthTokens: jest.fn(),
      atualizandoRefreshToken: jest.fn()
    }
    const service = new GoogleOauthService(adapter, repository)

    await service.googleCallbackService("authorization-code", "pkce-verifier", "oidc-nonce")

    expect(adapter.chamandoGoogleApisToken)
      .toHaveBeenCalledWith("authorization-code", "pkce-verifier")
    expect(adapter.verifacandoIDToken)
      .toHaveBeenCalledWith("google-id-token", "oidc-nonce")
    const sessionId = adapter.gerarJwtTokens.mock.calls[0][1]
    expect(sessionId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    )
    expect(repository.atualizandoRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId, googleId: "google-sub" })
    )
  })

  it("accepts only an ID token carrying the expected nonce", async () => {
    const adapter = new GoogleOauthAdapter({
      CLIENT_ID: "client-id",
      CLIENT_SECRET: "client-secret",
      REDIRECT_URI: "https://example.test/auth/google/callback",
      JWT_SECRET: "jwt-secret",
      JWT_EXPIRES: "15m"
    })
    const nonce = "N".repeat(43)
    adapter.googleClient.verifyIdToken = jest.fn().mockResolvedValue({
      getPayload: () => ({
        nonce,
        email_verified: true
      })
    })

    await expect(adapter.verifacandoIDToken("id-token", nonce))
      .resolves.toMatchObject({ nonce, email_verified: true })
    await expect(adapter.verifacandoIDToken("id-token", "X".repeat(43)))
      .rejects.toMatchObject({ statusCode: 401 })
  })

  it("rejects an invalid Google ID token", async () => {
    const adapter = new GoogleOauthAdapter({
      CLIENT_ID: "client-id",
      CLIENT_SECRET: "client-secret",
      REDIRECT_URI: "https://example.test/auth/google/callback",
      JWT_SECRET: "jwt-secret",
      JWT_EXPIRES: "15m"
    })
    adapter.googleClient.verifyIdToken = jest.fn().mockRejectedValue(
      new Error("invalid ID token")
    )

    await expect(adapter.verifacandoIDToken("id-token", "nonce"))
      .rejects.toMatchObject({ statusCode: 401 })
  })
})
