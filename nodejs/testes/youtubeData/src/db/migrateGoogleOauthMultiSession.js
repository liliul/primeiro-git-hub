import db from "./conection_db.js"

async function migrateGoogleOauthMultiSession() {
    const client = await db.connect()

    try {
        await client.query("BEGIN")

        await client.query(
            `
            ALTER TABLE refresh_tokens
            DROP CONSTRAINT IF EXISTS refresh_tokens_google_id_key
            `
        )

        await client.query(
            `
            CREATE INDEX IF NOT EXISTS refresh_tokens_google_id_idx
            ON refresh_tokens (google_id)
            `
        )

        await client.query("COMMIT")
        console.info("Refresh tokens agora permitem várias sessões por conta Google.")
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}

migrateGoogleOauthMultiSession()
    .catch((error) => {
        console.error("Falha na migração de sessões OAuth:", error.message)
        process.exitCode = 1
    })
    .finally(() => db.end())
