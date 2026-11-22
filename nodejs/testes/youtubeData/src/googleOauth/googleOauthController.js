import { cookies } from "./cookies.js"

class GoogleOauthController {
    constructor(googleOauthService) {
        this.googleOauthService =  googleOauthService

        this.construindoGoogleOauth2 = this.construindoGoogleOauth2.bind(this)
        this.handleGoogleCallback = this.handleGoogleCallback.bind(this)
    }

    construindoGoogleOauth2(req, res, next) {
      try {
        const googleAuthURL = this.googleOauthService.construaGoogleOauthService()
        
        if(!googleAuthURL) {
            return res.status(401).json({ error: 'Erro no google auth.' })
        }
        
        return res.redirect(googleAuthURL)
      } catch (error) {
        console.error("GOOGLE ERROR: Construindo url auth.", error.response?.data || error.message)
        next(error)
      }
    }

    async handleGoogleCallback(req, res, next) {
       try {
        const code = req.query.code

        const token = await this.googleOauthService.googleCallbackService(code)
        
        res.cookie("accessToken", token.accessToken, cookies.accessTokenGoogleOauth)

        res.cookie("refreshToken", token.refreshToken, cookies.refreshTokenGoogleOauth)
            
        return res.redirect("/home")
       } catch (error) {
        console.error("GOOGLE ERROR:", error.response?.data || error.message)
        next(error)
       }
    }
}

export default GoogleOauthController