import express from "express"
import cookieParser from "cookie-parser"
import db from "../db/conection_db.js"
import authRequirida from "../middleware/autenticandoRotas.js"

import GoogleOauthController from "./googleOauthController.js"
import GoogleOauthService from "./googleOauthService.js"
import GoogleOauthRepository from "./googleOauthRepository.js"
import RefreshTokenService from "./refreshTokenService.js"
import LogoutService from "./logoutService.js"
import MeService from "./meService.js"
import HashTokenService from "../utils/hashTokenService.js"
import GoogleTokenEncryptionService from "../utils/googleTokenEncryptionService.js"
import GoogleOauthStateService from "./googleOauthStateService.js"
import { redis } from "../db/redis.js"
import env from "../config/env.js"
import GoogleOauthAdapter from "./googleOauthAdapter.js"

const routerGoogleOauth2 = express.Router()

routerGoogleOauth2.use(cookieParser())

const transactionCookieSecure = new URL(env.REDIRECT_URI).protocol === "https:"
const transactionCookie = {
    name: transactionCookieSecure ? "__Host-google-oauth-tx" : "google-oauth-tx",
    options: {
        httpOnly: true,
        secure: transactionCookieSecure,
        sameSite: "lax",
        path: "/",
        maxAge: 5 * 60 * 1000
    },
    clearOptions: {
        httpOnly: true,
        secure: transactionCookieSecure,
        sameSite: "lax",
        path: "/"
    }
}

const hashTokenService = new HashTokenService()
const googleTokenEncryptionService = new GoogleTokenEncryptionService()
const googleOauthStateService = new GoogleOauthStateService(redis)
const googleOauthAdapter = new GoogleOauthAdapter({
    CLIENT_ID: env.GOOGLE_CLIENT_ID,
    CLIENT_SECRET: env.GOOGLE_CLIENT_SECRET,
    REDIRECT_URI: env.REDIRECT_URI
})
const googleOauthRepository = new GoogleOauthRepository(db, hashTokenService, googleTokenEncryptionService)
const googleOauthService = new GoogleOauthService(googleOauthAdapter, googleOauthRepository)
const googleOauthController = new GoogleOauthController(
    googleOauthService,
    googleOauthStateService,
    transactionCookie
)
const refreshTokenService = new RefreshTokenService(googleOauthRepository)
const logoutService = new LogoutService(googleOauthRepository)
const meService = new MeService(googleOauthRepository)

routerGoogleOauth2.get('/google', googleOauthController.construindoGoogleOauth2)
routerGoogleOauth2.get('/google/callback', googleOauthController.handleGoogleCallback)
routerGoogleOauth2.post('/refresh', refreshTokenService.refresh)
routerGoogleOauth2.post('/gglogout', logoutService.logout)
routerGoogleOauth2.post('/google/disconnect', authRequirida, googleOauthController.disconnectGoogleAccount)
routerGoogleOauth2.get('/ggme', authRequirida, meService.me)

export default routerGoogleOauth2