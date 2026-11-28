import { AppError } from "../errors/AppError.js"
import { randomUUID } from "node:crypto"

class GoogleOauthService {
    constructor(googleOauthAdapter, googleOauthRepository) {
        this.googleOauthAdapter = googleOauthAdapter
        this.googleOauthRepository = googleOauthRepository
    }

    construaGoogleOauthService({ state, nonce, codeChallenge }) {
        const googleOauth2 = this.googleOauthAdapter.construindoUrlGoogleOaut2({
            state,
            nonce,
            codeChallenge
        })

        if(!googleOauth2) {
            throw new AppError("Erro na construção da url do google oauth2", 401)
        }

        return googleOauth2
    }

    async googleCallbackService(code, codeVerifier, nonce) {
       
        const { data } = await this.googleOauthAdapter.chamandoGoogleApisToken(code, codeVerifier)

        const {
            access_token,
            refresh_token,
            expires_in,
            id_token
        } = data
        
        const googleUser = await this.googleOauthAdapter.verifacandoIDToken(id_token, nonce)
       
        await this.googleOauthRepository.criarGoogleUsers({
            sub: googleUser.sub, 
            email: googleUser.email, 
            email_verified: googleUser.email_verified, 
            name: googleUser.name, 
            given_name: googleUser.given_name, 
            family_name: googleUser.family_name, 
            picture: googleUser.picture, 
            iss: googleUser.iss, 
            azp: googleUser.azp, 
            aud: googleUser.aud, 
            at_hash: googleUser.at_hash, 
            iat: googleUser.iat, 
            exp: googleUser.exp
        })
        
        const expiresAt = new Date(Date.now() + expires_in * 1000)
        await this.googleOauthRepository.googleOauthTokens({
            sub: googleUser.sub,
            email: googleUser.email,
            accessToken: access_token,
            refreshToken: refresh_token,
            expiresAt
        })

        const sessionId = randomUUID()
        const token = this.googleOauthAdapter.gerarJwtTokens(googleUser, sessionId)
        
        await this.googleOauthRepository.atualizandoRefreshToken({
            sessionId,
            refreshToken: token.refreshToken,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            googleId: googleUser.sub
        })
        
        return token
    }

    async disconnectGoogleAccount(googleId) {
        const googleTokens = await this.googleOauthRepository.encontrandoGoogleID(googleId)

        if (googleTokens) {
            const tokenToRevoke = googleTokens.refresh_token || googleTokens.access_token
            if (tokenToRevoke) {
                await this.googleOauthAdapter.revogarTokenGoogle(tokenToRevoke)
            }
        }

        await this.googleOauthRepository.desconectarGoogle(googleId)
    }
}

export default GoogleOauthService