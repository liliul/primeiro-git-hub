import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto"
import env from "../config/env.js"

const ENVELOPE_PREFIX = "gcm:v1:"
const IV_LENGTH = 12
const AUTH_TAG_LENGTH = 16

class GoogleTokenEncryptionService {
    constructor(key = env.GOOGLE_TOKEN_ENCRYPTION_KEY) {
        if (!key) {
            throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY é obrigatória")
        }

        const keyBuffer = Buffer.from(key, "base64")
        if (keyBuffer.length !== 32 || keyBuffer.toString("base64") !== key) {
            throw new Error("GOOGLE_TOKEN_ENCRYPTION_KEY deve ser uma chave base64 de 32 bytes")
        }

        this.key = keyBuffer
    }

    isEncrypted(value) {
        return typeof value === "string" && value.startsWith(ENVELOPE_PREFIX)
    }

    encrypt(value, googleId) {
        if (value === null || value === undefined) {
            return null
        }
        if (typeof value !== "string" || value.length === 0) {
            throw new TypeError("Token Google deve ser uma string não vazia")
        }
        if (typeof googleId !== "string" || googleId.length === 0) {
            throw new TypeError("ID Google é obrigatório para criptografar o token")
        }

        const iv = randomBytes(IV_LENGTH)
        const cipher = createCipheriv("aes-256-gcm", this.key, iv)
        cipher.setAAD(Buffer.from(googleId, "utf8"))
        const ciphertext = Buffer.concat([
            cipher.update(value, "utf8"),
            cipher.final()
        ])

        return [
            "gcm",
            "v1",
            iv.toString("base64url"),
            cipher.getAuthTag().toString("base64url"),
            ciphertext.toString("base64url")
        ].join(":")
    }

    decrypt(envelope, googleId) {
        if (envelope === null || envelope === undefined) {
            return null
        }
        if (typeof envelope !== "string" || !this.isEncrypted(envelope)) {
            throw new Error("Token Google não está no formato criptografado esperado")
        }
        if (typeof googleId !== "string" || googleId.length === 0) {
            throw new TypeError("ID Google é obrigatório para descriptografar o token")
        }

        const [, version, encodedIv, encodedAuthTag, encodedCiphertext, ...extra] = envelope.split(":")
        if (version !== "v1" || !encodedIv || !encodedAuthTag || !encodedCiphertext || extra.length > 0) {
            throw new Error("Envelope de token Google inválido")
        }

        const iv = Buffer.from(encodedIv, "base64url")
        const authTag = Buffer.from(encodedAuthTag, "base64url")
        const ciphertext = Buffer.from(encodedCiphertext, "base64url")

        if (
            iv.length !== IV_LENGTH ||
            authTag.length !== AUTH_TAG_LENGTH ||
            iv.toString("base64url") !== encodedIv ||
            authTag.toString("base64url") !== encodedAuthTag ||
            ciphertext.length === 0 ||
            ciphertext.toString("base64url") !== encodedCiphertext
        ) {
            throw new Error("Envelope de token Google inválido")
        }

        const decipher = createDecipheriv("aes-256-gcm", this.key, iv)
        decipher.setAAD(Buffer.from(googleId, "utf8"))
        decipher.setAuthTag(authTag)

        return Buffer.concat([
            decipher.update(ciphertext),
            decipher.final()
        ]).toString("utf8")
    }
}

export default GoogleTokenEncryptionService
