import jwt from "jsonwebtoken"
import GenerateJwt from "../../utils/generateJwt.js"
import env from "../../config/env.js"
import {
  ACCESS_TOKEN_USE,
  JWT_ACCESS_AUDIENCE,
  JWT_ISSUER,
  JWT_REFRESH_AUDIENCE,
  REFRESH_TOKEN_USE
} from "../../config/jwtClaims.js"

describe("GenerateJwt", () => {
  const generator = new GenerateJwt()
  const user = {
    sub: "google-sub",
    email: "user@example.test",
    name: "Test User",
    picture: "https://example.test/avatar.png"
  }

  it("issues access and refresh tokens with distinct audiences and explicit types", () => {
    const accessToken = generator.signAccessToken(user)
    const refreshToken = generator.signRefreshToken(user)
    const accessPayload = jwt.verify(accessToken, env.JWT_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_ACCESS_AUDIENCE,
      algorithms: ["HS256"]
    })
    const refreshPayload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_REFRESH_AUDIENCE,
      algorithms: ["HS256"]
    })

    expect(accessPayload.token_use).toBe(ACCESS_TOKEN_USE)
    expect(refreshPayload.token_use).toBe(REFRESH_TOKEN_USE)
    expect(() => jwt.verify(refreshToken, env.JWT_REFRESH_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_ACCESS_AUDIENCE,
      algorithms: ["HS256"]
    })).toThrow()
    expect(() => jwt.verify(accessToken, env.JWT_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_REFRESH_AUDIENCE,
      algorithms: ["HS256"]
    })).toThrow()
  })
})
