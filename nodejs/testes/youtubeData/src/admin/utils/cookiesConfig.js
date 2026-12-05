import env from "../../config/env.js"

const isProduction = env.NODE_ENV === "production" || env.NODE_ENV === "product"

const authAccessToken = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60 * 1000
}

const authRefreshToken = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 1 * 24 * 60 * 60 * 1000
}

const clearCookieAuthAdmin = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/"
}

export const cookiesConfig = {
    authAccessToken,
    authRefreshToken,
    clearCookieAuthAdmin
}