import jwt from 'jsonwebtoken'
import env from '../config/env.js'
import {
    ACCESS_TOKEN_USE,
    JWT_ACCESS_AUDIENCE,
    JWT_ISSUER,
    JWT_REFRESH_AUDIENCE,
    REFRESH_TOKEN_USE,
    isValidSessionId
} from '../config/jwtClaims.js'

class GenerateJwt {
    signAccessToken(googleUser, sessionId) {
        if (!isValidSessionId(sessionId)) {
            throw new TypeError("ID de sessão inválido para access token")
        }

        return jwt.sign(
            {
                email: googleUser.email,
                name: googleUser.name,
                picture: googleUser.picture,
                sub: googleUser.sub,
                token_use: ACCESS_TOKEN_USE,
                sid: sessionId,
            },
            env.JWT_SECRET,
            { 
                expiresIn: env.JWT_EXPIRES,
                issuer: JWT_ISSUER,
                audience: JWT_ACCESS_AUDIENCE,
                algorithm: 'HS256'
            }
        )
    }

    signRefreshToken(googleUser, sessionId) {
        if (!isValidSessionId(sessionId)) {
            throw new TypeError("ID de sessão inválido para refresh token")
        }

        return jwt.sign(
            {
                sub: googleUser.sub,
                token_use: REFRESH_TOKEN_USE,
                sid: sessionId,
            },
            env.JWT_REFRESH_SECRET,
            { 
                expiresIn: env.JWT_REFRESH_EXPIRES,
                issuer: JWT_ISSUER,
                audience: JWT_REFRESH_AUDIENCE,
                algorithm: 'HS256' 
            }
        )
    }
}

export default GenerateJwt