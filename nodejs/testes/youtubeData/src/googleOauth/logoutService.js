import { cookies } from "./cookies.js"
import jwt from "jsonwebtoken"
import env from "../config/env.js"
import {
    ACCESS_TOKEN_USE,
    JWT_ACCESS_AUDIENCE,
    JWT_ISSUER,
    JWT_REFRESH_AUDIENCE,
    REFRESH_TOKEN_USE,
    isValidSessionId
} from "../config/jwtClaims.js"

class LogoutService {
    constructor(googleOauthRepository) {
        this.googleOauthRepository = googleOauthRepository

        this.logout = this.logout.bind(this)
    }

    async logout(req, res, next) {
        try {
            const candidates = [
                {
                    token: req.cookies?.refreshToken,
                    secret: env.JWT_REFRESH_SECRET,
                    audience: JWT_REFRESH_AUDIENCE,
                    tokenUse: REFRESH_TOKEN_USE
                },
                {
                    token: req.cookies?.accessToken,
                    secret: env.JWT_SECRET,
                    audience: JWT_ACCESS_AUDIENCE,
                    tokenUse: ACCESS_TOKEN_USE
                }
            ]

            for (const candidate of candidates) {
                if (!candidate.token) continue

                let payload
                try {
                    payload = jwt.verify(candidate.token, candidate.secret, {
                        issuer: JWT_ISSUER,
                        audience: candidate.audience,
                        algorithms: ["HS256"]
                    })
                } catch (error) {
                    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
                        continue
                    }
                    throw error
                }

                if (
                    payload.token_use === candidate.tokenUse &&
                    isValidSessionId(payload.sid) &&
                    typeof payload.sub === "string"
                ) {
                    const deleted = await this.googleOauthRepository.deletarSessao({
                        sessionId: payload.sid,
                        googleId: payload.sub
                    })
                    if (deleted) break
                }
            }

            res.clearCookie(cookies.accessToken.name, cookies.accessToken.clearOptions)
            res.clearCookie(cookies.refreshToken.name, cookies.refreshToken.clearOptions)
            
            res.status(204).send()
        } catch (error) {
         return next(error)
        }
    }
}

export default LogoutService