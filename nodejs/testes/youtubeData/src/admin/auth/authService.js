import { AppError } from "../../errors/AppError.js";

export default class AuthService {
    constructor({authRepository, hashService, tokenService, refreshTokenService}) {
        this.authRepository = authRepository;
        this.hashService = hashService;
        this.tokenService = tokenService;
        this.refreshTokenService = refreshTokenService
    }

    async fazendoLogin(email, password) {
        const user = await this.authRepository.buscaPorEmail(email);
        if (!user) throw new AppError('Email ou senha invalidos.', 401);

        const valida = await this.hashService.compare(password, user.password);
        if (!valida) throw new AppError('Email ou senha invalidos.', 401);

        if (user.role !== 'admin') {
            throw new AppError('Email ou senha invalidos.', 401);
        }

        const jwtAccessToken = this.tokenService.sign({id: user.id, name: user.name, email: user.email, role: user.role, type: 'access'})
        const jwtRefreshToken = this.refreshTokenService.sign({id: user.id,  type: 'refresh'})

        await this.authRepository.atualizandoRefreshToken({
            refreshToken: jwtRefreshToken,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            id: user.id
        })

        return {
            jwtAccessToken,
            jwtRefreshToken
        }
    }

    async fazendoRefreshToken(token) {
        if(!token) {
            throw new AppError('Token invalido.', 401)
        }
        
        let verificandoToken
        try {
            verificandoToken = this.refreshTokenService.verify(token)
        } catch (error) {
            throw new AppError('Erro ao verificar token', 401)
        }
        
        if (verificandoToken.type !== 'refresh') {
            throw new AppError('Erro não é um refresh token valido.', 401)
        }

        const buscarUsuario = await this.authRepository.buscaUsuarioById(verificandoToken.id)
        if (!buscarUsuario) {
            throw new AppError('Usuario não existe.', 404)
        }

        if (buscarUsuario.role !== 'admin') {
            throw new AppError('Usuario não tem permissão para acessar.', 403)
        }
        
        const buscarRefreshToken = await this.authRepository.buscarRefreshTokenByToken(token)
        if (!buscarRefreshToken) {
            throw new AppError(
                "Refresh token inválido",
                401
            )
        }

        if (new Date(buscarRefreshToken.expires_at) < new Date()) {
            throw new AppError(
                "Refresh token expirado",
                401
            )
        }

        const refreshToken = this.refreshTokenService.sign({id: buscarUsuario.id, type: 'refresh'})

        const rotacionado = await this.authRepository.rotacionarRefreshToken({
            refreshTokenAntigo: token,
            refreshTokenNovo: refreshToken,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            userId: buscarUsuario.id
        })

        if (!rotacionado) {
            throw new AppError('Refresh token inválido ou já utilizado.', 401);
        }

        const accessToken = this.tokenService.sign({
            id: buscarUsuario.id, 
            name: buscarUsuario.name, 
            email: buscarUsuario.email, 
            role: buscarUsuario.role,
            type: 'access'
        })

        return {
            accessToken,
            refreshToken
        }
    }

    async fazendoLogout(refreshToken) {
        if (!refreshToken) {
            throw new AppError('Token não existe.', 401)
        }

        const buscarRefreshToken = await this.authRepository.buscarRefreshTokenByToken(refreshToken)
        
        if (buscarRefreshToken) {
            await this.authRepository.deletarRefreshTokenById(buscarRefreshToken.id)
        }

    }

    async fazendoMe(userId) {
        if (!userId) {
            throw new AppError('userId é obrigatorio.', 401)
        }

        const buscarUsuario = await this.authRepository.buscaUsuarioById(userId)
        if (!buscarUsuario) {
            throw new AppError('Erro usuario não encontrado.', 404)
        }

       return buscarUsuario
    }
}
