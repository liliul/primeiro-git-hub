import { cookies } from "../../googleOauth/cookies.js"
import env from "../../config/env.js"

describe("Google OAuth cookie configuration", () => {
  it("uses consistent secure, HttpOnly and SameSite options for token cookies", () => {
    const shouldBeSecure = new URL(env.REDIRECT_URI).protocol === "https:"

    for (const cookie of [cookies.accessToken, cookies.refreshToken]) {
      expect(cookie.options).toMatchObject({
        httpOnly: true,
        secure: shouldBeSecure,
        sameSite: "lax",
        path: "/"
      })
      expect(cookie.clearOptions).toMatchObject({
        httpOnly: true,
        secure: shouldBeSecure,
        sameSite: "lax",
        path: "/"
      })
    }

    expect(cookies.accessToken.name).toBe("accessToken")
    expect(cookies.refreshToken.name).toBe("refreshToken")
  })

  it("uses the __Host transaction cookie only with HTTPS", () => {
    expect(cookies.oauthTransaction.name).toBe(
      new URL(env.REDIRECT_URI).protocol === "https:"
        ? "__Host-google-oauth-tx"
        : "google-oauth-tx"
    )
    expect(cookies.oauthTransaction.options.maxAge).toBe(5 * 60 * 1000)
  })
})
