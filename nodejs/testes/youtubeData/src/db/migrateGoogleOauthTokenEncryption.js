import dotenv from "dotenv"
import db from "./conection_db.js"
import GoogleTokenEncryptionService from "../utils/googleTokenEncryptionService.js"

dotenv.config()

async function migrateGoogleOauthTokens() {
    const encryptionService = new GoogleTokenEncryptionService()
    const client = await db.connect()

    try {
        await client.query("BEGIN")

        const { rows } = await client.query(
            `
            SELECT google_id, access_token, refresh_token
            FROM google_oauth_tokens
            FOR UPDATE
            `
        )

        let updatedRows = 0

        for (const row of rows) {
            const accessTokenIsEncrypted = encryptionService.isEncrypted(row.access_token)
            const refreshTokenIsEncrypted = encryptionService.isEncrypted(row.refresh_token)

            if (accessTokenIsEncrypted) {
                encryptionService.decrypt(row.access_token, row.google_id)
            }
            if (refreshTokenIsEncrypted) {
                encryptionService.decrypt(row.refresh_token, row.google_id)
            }

            if (accessTokenIsEncrypted && (refreshTokenIsEncrypted || row.refresh_token === null)) {
                continue
            }

            await client.query(
                `
                UPDATE google_oauth_tokens
                SET access_token = $1,
                    refresh_token = $2,
                    updated_at = NOW()
                WHERE google_id = $3
                `,
                [
                    accessTokenIsEncrypted
                        ? row.access_token
                        : encryptionService.encrypt(row.access_token, row.google_id),
                    refreshTokenIsEncrypted
                        ? row.refresh_token
                        : encryptionService.encrypt(row.refresh_token, row.google_id),
                    row.google_id
                ]
            )
            updatedRows += 1
        }

        await client.query("COMMIT")
        console.info(`Tokens Google criptografados para ${updatedRows} conta(s).`)
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}

migrateGoogleOauthTokens()
    .catch((error) => {
        console.error("Falha na migração dos tokens OAuth do Google:", error.message)
        process.exitCode = 1
    })
    .finally(() => db.end())
