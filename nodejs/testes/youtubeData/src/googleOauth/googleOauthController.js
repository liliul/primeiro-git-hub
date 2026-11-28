import { cookies } from "./cookies.js"
import { AppError } from "../errors/AppError.js"

class GoogleOauthController {
    constructor(googleOauthService, googleOauthStateService, transactionCookie) {
        this.googleOauthService =  googleOauthService
        this.googleOauthStateService = googleOauthStateService
        this.transactionCookie = transactionCookie

        this.construindoGoogleOauth2 = this.construindoGoogleOauth2.bind(this)
        this.handleGoogleCallback = this.handleGoogleCallback.bind(this)
        this.disconnectGoogleAccount = this.disconnectGoogleAccount.bind(this)
    }

    async construindoGoogleOauth2(req, res, next) {
      try {
        const transaction = await this.googleOauthStateService.createTransaction()
        const googleAuthURL = this.googleOauthService.construaGoogleOauthService({
            state: transaction.state,
            nonce: transaction.nonce,
            codeChallenge: transaction.codeChallenge
        })
        
        if(!googleAuthURL) {
            return res.status(401).json({ error: 'Erro no google auth.' })
        }

        res.cookie(
            this.transactionCookie.name,
            transaction.transactionId,
            this.transactionCookie.options
        )
        
        return res.redirect(googleAuthURL)
      } catch (error) {
        console.error("GOOGLE ERROR: Construindo url auth.", error.response?.data || error.message)
        return next(error)
      }
    }

    async handleGoogleCallback(req, res, next) {
       try {
        const transaction = await this.googleOauthStateService.consumeTransaction(
            req.cookies?.[this.transactionCookie.name],
            req.query.state
        )
        res.clearCookie(
            this.transactionCookie.name,
            this.transactionCookie.clearOptions
        )

        if (req.query.error) {
            throw new AppError("Autorização Google não concluída", 401)
        }

        const code = req.query.code
        if (typeof code !== "string" || code.length === 0) {
            throw new AppError("Código de autorização Google inválido", 400)
        }

        const token = await this.googleOauthService.googleCallbackService(
            code,
            transaction.codeVerifier,
            transaction.nonce
        )
        
        res.cookie("accessToken", token.accessToken, cookies.accessTokenGoogleOauth)

        res.cookie("refreshToken", token.refreshToken, cookies.refreshTokenGoogleOauth)
            
        return res.redirect("/home")
       } catch (error) {
        console.error("GOOGLE ERROR:", error.response?.data || error.message)
        return next(error)
       }
    }

    async disconnectGoogleAccount(req, res, next) {
        try {
            await this.googleOauthService.disconnectGoogleAccount(req.user.sub)

            res.clearCookie("accessToken", cookies.logoutAccessToken)
            res.clearCookie("refreshToken", cookies.logoutRefreshToken)

            return res.status(204).send()
        } catch (error) {
            return next(error)
        }
    }
}

export default GoogleOauthController