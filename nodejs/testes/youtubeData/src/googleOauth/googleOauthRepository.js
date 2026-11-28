class GoogleOauthRepository {
    constructor(pool, hashTokenService, googleTokenEncryptionService) {
        this.pool = pool
        this.hashTokenService = hashTokenService
        this.googleTokenEncryptionService = googleTokenEncryptionService
    }

    async googleOauthTokens({ sub, email, accessToken, refreshToken, expiresAt }) { 
        const encryptedAccessToken = this.googleTokenEncryptionService.encrypt(accessToken, sub)
        const encryptedRefreshToken = this.googleTokenEncryptionService.encrypt(refreshToken, sub)

        await this.pool.query(
            `
            INSERT INTO google_oauth_tokens
                (google_id, email, access_token, refresh_token, expires_at)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (google_id)
            DO UPDATE SET
                access_token = EXCLUDED.access_token,
                refresh_token = COALESCE(EXCLUDED.refresh_token, google_oauth_tokens.refresh_token),
                expires_at = EXCLUDED.expires_at,
                updated_at = NOW();
            `,
            [
                sub,
                email,
                encryptedAccessToken,
                encryptedRefreshToken,
                expiresAt,
            ]
            );
    }

    async encontrandoGoogleID(sub) {
        const result = await this.pool.query(
            `
            SELECT * FROM google_oauth_tokens WHERE google_id = $1
            `, [sub]
        )

        const token = result.rows[0]
        if (!token) {
            return null
        }

        return {
            ...token,
            access_token: this.googleTokenEncryptionService.decrypt(token.access_token, token.google_id),
            refresh_token: this.googleTokenEncryptionService.decrypt(token.refresh_token, token.google_id)
        }
    }

    async atualizandoToken({newAccessToken, expiresAt, sub}) {
        const encryptedAccessToken = this.googleTokenEncryptionService.encrypt(newAccessToken, sub)

        await this.pool.query(
            `
            UPDATE google_oauth_tokens
            SET access_token = $1,
                expires_at = $2,
                updated_at = NOW()
            WHERE google_id = $3
            `,
            [encryptedAccessToken, expiresAt, sub]
        );
    }

     async bucarGoogleIdBySub(sub) {
        const result = await this.pool.query(
            `
            SELECT * FROM google_users WHERE sub = $1
            `, [sub]
        )

        return result.rows[0] || null;
    }

    async atualizandoRefreshToken({sessionId, refreshToken, expiresAt, googleId}) {
        const hashRefreshToken = this.hashTokenService.hashRefreshToken(refreshToken)

        await this.pool.query(
            `
            INSERT INTO refresh_tokens (
                id,
                google_id,
                token,
                expires_at
            )
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (google_id)
            DO UPDATE SET
                id = EXCLUDED.id,
                token = EXCLUDED.token,
                expires_at = EXCLUDED.expires_at;
            `,
            [sessionId, googleId, hashRefreshToken, expiresAt]
        );
    }

    async deletarSessao({sessionId, googleId}) {
        const result = await this.pool.query(
            `DELETE FROM refresh_tokens WHERE id = $1 AND google_id = $2`,
            [sessionId, googleId]
        )
        return result.rowCount > 0
    }

    async desconectarGoogle(googleId) {
        const client = await this.pool.connect()

        try {
            await client.query("BEGIN")
            await client.query(
                `DELETE FROM refresh_tokens WHERE google_id = $1`,
                [googleId]
            )
            await client.query(
                `DELETE FROM google_oauth_tokens WHERE google_id = $1`,
                [googleId]
            )
            await client.query("COMMIT")
        } catch (error) {
            await client.query("ROLLBACK")
            throw error
        } finally {
            client.release()
        }
    }

    async buscandoRefreshTokenByToken(refreshToken) {
        const hashRefreshToken = this.hashTokenService.hashRefreshToken(refreshToken)

        const result = await this.pool.query(
            `
            SELECT * FROM refresh_tokens WHERE token = $1
            `,
            [hashRefreshToken]
        );

        return result.rows[0] || null;
    }

    async criarGoogleUsers({sub, email, email_verified, name, given_name, family_name, picture, iss, azp, aud, at_hash, iat, exp}) {
        const result = await this.pool.query(
            `
            INSERT INTO google_users (
                sub,
                email,
                email_verified,
                name,
                given_name,
                family_name,
                picture,
                iss,
                azp,
                aud,
                at_hash,
                iat,
                exp
            )
            VALUES (
                $1, $2, $3, $4, $5, $6,
                $7, $8, $9, $10, $11, $12, $13
            )
            ON CONFLICT (sub)
            DO UPDATE SET
                email = EXCLUDED.email,
                email_verified = EXCLUDED.email_verified,
                name = EXCLUDED.name,
                given_name = EXCLUDED.given_name,
                family_name = EXCLUDED.family_name,
                picture = EXCLUDED.picture,
                iss = EXCLUDED.iss,
                azp = EXCLUDED.azp,
                aud = EXCLUDED.aud,
                at_hash = EXCLUDED.at_hash,
                iat = EXCLUDED.iat,
                exp = EXCLUDED.exp
            RETURNING *;
            `,
            [sub, email, email_verified, name, given_name, family_name, picture, iss, azp, aud, at_hash, iat, exp]
        )

        return result.rows[0] || null;
    }

    async deletarRefreshTokenById(id) {
		await this.pool.query(`DELETE FROM refresh_tokens WHERE id = $1`, [id]);
	}

    async deletarGoogleOauthTokensBySub(sub) {
        await this.pool.query(`DELETE FROM google_oauth_tokens WHERE google_id = $1`, [sub]);
    }

    async rotacionandoRefreshToken({
        refreshTokenAntigo,
        refreshTokenNovo,
        googleId,
        sessionId,
        expiresAt
    }) {
        const hashAntigo = this.hashTokenService.hashRefreshToken(refreshTokenAntigo)
        const hashNovo = this.hashTokenService.hashRefreshToken(refreshTokenNovo)

        const result = await this.pool.query(
            `
            UPDATE refresh_tokens
            SET token = $1,
                expires_at = $2
            WHERE id = $3
            AND google_id = $4
            AND token = $5
            AND expires_at > NOW()
            RETURNING id, google_id
            `,
            [hashNovo, expiresAt, sessionId, googleId, hashAntigo]
        )

        return result.rows[0] || null
    }
}

export default GoogleOauthRepository