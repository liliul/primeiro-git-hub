import jwt from "jsonwebtoken";
import { AppError } from "../errors/AppError.js";
import GenerateJwt from "../utils/generateJwt.js";
import { cookies } from "./cookies.js";
import env from "../config/env.js";
import {
    JWT_ISSUER,
    JWT_REFRESH_AUDIENCE,
    REFRESH_TOKEN_USE,
    isValidSessionId
} from "../config/jwtClaims.js";

class RefreshTokenService {
    constructor(googleOauthRepository) {
        this.googleOauthRepository = googleOauthRepository;
        this.generateJwt = new GenerateJwt()

        this.refresh = this.refresh.bind(this)
    }

    async refresh(req, res, next) {
        try {
            const refreshToken = req.cookies.refreshToken 
            
            if (!refreshToken) {
                throw new AppError(
                    "Refresh token obrigatório",
                    401
                )
            }

            const payload = jwt.verify(
                refreshToken,
                env.JWT_REFRESH_SECRET,
                {
                    issuer: JWT_ISSUER,
                    audience: JWT_REFRESH_AUDIENCE,
                    algorithms: ['HS256']
                }
            )

            if (payload.token_use !== REFRESH_TOKEN_USE) {
                throw new AppError("Refresh token inválido", 401)
            }
            if (!isValidSessionId(payload.sid) || typeof payload.sub !== "string") {
                throw new AppError("Refresh token inválido", 401)
            }

            const googleUser = await this.googleOauthRepository.bucarGoogleIdBySub(payload.sub)

            if (!googleUser) {
                throw new AppError("Usuário não encontrado", 401)
            }

            const newAccessToken = this.generateJwt.signAccessToken(googleUser, payload.sid)
            const newRefreshToken = this.generateJwt.signRefreshToken(googleUser, payload.sid)

            const expiresAt = new Date(
                Date.now() + 7 * 24 * 60 * 60 * 1000
            )

            const tokenRotacionado =
                await this.googleOauthRepository.rotacionandoRefreshToken({
                    refreshTokenAntigo: refreshToken,
                    refreshTokenNovo: newRefreshToken,
                    googleId: payload.sub,
                    sessionId: payload.sid,
                    expiresAt
                })

            if (!tokenRotacionado) {
                throw new AppError("Refresh token inválido ou reutilizado", 401)
            }

            res.cookie(
                cookies.accessToken.name,
                newAccessToken,
                cookies.accessToken.options
            )

            res.cookie(
                cookies.refreshToken.name,
                newRefreshToken,
                cookies.refreshToken.options
            )

            res.status(200).send()
        } catch (error) {
            next(error)
        }
    }
}

export default RefreshTokenService