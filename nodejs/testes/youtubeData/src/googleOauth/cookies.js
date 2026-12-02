import env from "../config/env.js"

const secure = new URL(env.REDIRECT_URI).protocol === "https:"

const sessionCookieOptions = Object.freeze({
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/"
})

export const cookies = Object.freeze({
    accessToken: Object.freeze({
        name: "accessToken",
        options: Object.freeze({
            ...sessionCookieOptions,
            maxAge: 15 * 60 * 1000
        }),
        clearOptions: sessionCookieOptions
    }),
    refreshToken: Object.freeze({
        name: "refreshToken",
        options: Object.freeze({
            ...sessionCookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000
        }),
        clearOptions: sessionCookieOptions
    }),
    oauthTransaction: Object.freeze({
        name: secure ? "__Host-google-oauth-tx" : "google-oauth-tx",
        options: Object.freeze({
            ...sessionCookieOptions,
            maxAge: 5 * 60 * 1000
        }),
        clearOptions: sessionCookieOptions
    })
})
