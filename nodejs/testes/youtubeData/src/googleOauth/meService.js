import jwt from 'jsonwebtoken'
import { AppError } from "../errors/AppError.js"
import { redis } from '../db/redis.js'
import env from "../config/env.js"
import {
    ACCESS_TOKEN_USE,
    JWT_ACCESS_AUDIENCE,
    JWT_ISSUER,
    isValidSessionId
} from "../config/jwtClaims.js"

class MeService {
    constructor(googleOauthRepository) {
        this.googleOauthRepository = googleOauthRepository

        this.me = this.me.bind(this)
    }

    async me(req, res, next) {
       try {
        const accessToken = req.cookies.accessToken
        if (!accessToken) {
            throw new AppError('AccessToken é obrigatorio.', 401)
        }

        const payload = jwt.verify(
            accessToken,
            env.JWT_SECRET,
            {
                issuer: JWT_ISSUER,
                audience: JWT_ACCESS_AUDIENCE,
                algorithms: ['HS256']
            }
        )

        if (
            payload.token_use !== ACCESS_TOKEN_USE ||
            !isValidSessionId(payload.sid) ||
            typeof payload.sub !== "string"
        ) {
            throw new AppError("Access token inválido", 401)
        }

        const cacheKey = `youtube:meservice:googleoauth:${payload.sub}`
        const cached = await redis.get(cacheKey)
        if (cached) {
            return res.status(201).json({
                source: 'redis',
                user: JSON.parse(cached)
            })
        }

        const googleUserInfos = await this.googleOauthRepository.bucarGoogleIdBySub(payload.sub)
        if (!googleUserInfos) {
            throw new AppError('busca pelas informações falhou.', 401)
        }

        const user = {
            sub: googleUserInfos.sub,
            email: googleUserInfos.email,
            name: googleUserInfos.name,
            picture: googleUserInfos.picture
        }

        await redis.set(cacheKey, JSON.stringify(user), {
            EX: 1200
        })

        res.status(200).json({ source: 'postgres', user: user })
       } catch (error) {
        next(error)
       }
    } 
}

export default MeService