import { jest } from "@jest/globals"
import jwt from "jsonwebtoken"
import LogoutService from "../../googleOauth/logoutService.js"
import GoogleOauthService from "../../googleOauth/googleOauthService.js"
import { createAuthMiddleware } from "../../middleware/autenticandoRotas.js"
import env from "../../config/env.js"
import {
  ACCESS_TOKEN_USE,
  JWT_ACCESS_AUDIENCE,
  JWT_ISSUER
} from "../../config/jwtClaims.js"

describe("Google OAuth logout", () => {
  it("rejects access tokens after their session is deleted", async () => {
    const sessionId = "a39b58c0-95dc-43ba-86e4-754438a68540"
    const accessToken = jwt.sign(
      { sub: "google-sub", sid: sessionId, token_use: ACCESS_TOKEN_USE },
      env.JWT_SECRET,
      {
        expiresIn: "1m",
        issuer: JWT_ISSUER,
        audience: JWT_ACCESS_AUDIENCE,
        algorithm: "HS256"
      }
    )
    const sessionStore = { query: jest.fn().mockResolvedValue({ rowCount: 0 }) }
    const middleware = createAuthMiddleware(sessionStore)
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    }
    const next = jest.fn()

    await middleware({ cookies: { accessToken } }, response, next)

    expect(sessionStore.query).toHaveBeenCalledWith(
      expect.stringContaining("FROM refresh_tokens"),
      [sessionId, "google-sub"]
    )
    expect(response.status).toHaveBeenCalledWith(401)
    expect(next).not.toHaveBeenCalled()
  })

  it("revokes only the app session and preserves Google credentials", async () => {
    const sessionId = "a39b58c0-95dc-43ba-86e4-754438a68540"
    const accessToken = jwt.sign(
      { sub: "google-sub", sid: sessionId, token_use: ACCESS_TOKEN_USE },
      env.JWT_SECRET,
      {
        expiresIn: "1m",
        issuer: JWT_ISSUER,
        audience: JWT_ACCESS_AUDIENCE,
        algorithm: "HS256"
      }
    )
    const repository = {
      deletarSessao: jest.fn(),
      deletarGoogleOauthTokensBySub: jest.fn()
    }
    const service = new LogoutService(repository)
    const response = {
      clearCookie: jest.fn(),
      status: jest.fn().mockReturnThis(),
      send: jest.fn()
    }

    await service.logout(
      { cookies: { accessToken } },
      response,
      jest.fn()
    )

    expect(repository.deletarSessao).toHaveBeenCalledWith({
      sessionId,
      googleId: "google-sub"
    })
    expect(repository.deletarGoogleOauthTokensBySub).not.toHaveBeenCalled()
    expect(response.status).toHaveBeenCalledWith(204)
  })

  it("disconnects Google separately by revoking and deleting Google credentials", async () => {
    const repository = {
      encontrandoGoogleID: jest.fn().mockResolvedValue({
        refresh_token: "google-refresh-token",
        access_token: "google-access-token"
      }),
      desconectarGoogle: jest.fn()
    }
    const adapter = {
      revogarTokenGoogle: jest.fn().mockResolvedValue(undefined)
    }
    const service = new GoogleOauthService(adapter, repository)

    await service.disconnectGoogleAccount("google-sub")

    expect(adapter.revogarTokenGoogle).toHaveBeenCalledWith("google-refresh-token")
    expect(repository.desconectarGoogle).toHaveBeenCalledWith("google-sub")
  })
})
