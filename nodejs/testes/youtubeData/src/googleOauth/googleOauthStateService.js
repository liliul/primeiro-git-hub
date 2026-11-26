import { createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { AppError } from "../errors/AppError.js"

const TRANSACTION_TTL_SECONDS = 300
const NONCE_PATTERN = /^[A-Za-z0-9_-]{43}$/

function isValidNonce(value) {
    return typeof value === "string" && NONCE_PATTERN.test(value)
}

function matchesState(expectedState, receivedState) {
    if (!isValidNonce(receivedState)) {
        return false
    }

    const expected = Buffer.from(expectedState, "utf8")
    const received = Buffer.from(receivedState, "utf8")

    return expected.length === received.length && timingSafeEqual(expected, received)
}

class GoogleOauthStateService {
    constructor(redis) {
        this.redis = redis
    }

    async createTransaction() {
        const transactionId = randomBytes(32).toString("base64url")
        const state = randomBytes(32).toString("base64url")
        const nonce = randomBytes(32).toString("base64url")
        const codeVerifier = randomBytes(32).toString("base64url")
        const codeChallenge = createHash("sha256")
            .update(codeVerifier)
            .digest("base64url")

        const result = await this.redis.set(
            `oauth:google:transaction:${transactionId}`,
            JSON.stringify({ state, nonce, codeVerifier }),
            { EX: TRANSACTION_TTL_SECONDS, NX: true }
        )

        if (result !== "OK") {
            throw new Error("Não foi possível criar a transação OAuth do Google")
        }

        return { transactionId, state, nonce, codeChallenge }
    }

    async consumeTransaction(transactionId, receivedState) {
        if (!isValidNonce(transactionId)) {
            throw new AppError("Transação OAuth inválida ou expirada", 401)
        }

        const key = `oauth:google:transaction:${transactionId}`
        const serializedTransaction = await this.redis.get(key)
        if (!serializedTransaction) {
            throw new AppError("Transação OAuth inválida ou expirada", 401)
        }

        let transaction
        try {
            transaction = JSON.parse(serializedTransaction)
        } catch {
            throw new AppError("Transação OAuth inválida ou expirada", 401)
        }

        if (
            !isValidNonce(transaction?.state) ||
            !isValidNonce(transaction?.nonce) ||
            !isValidNonce(transaction?.codeVerifier) ||
            !matchesState(transaction.state, receivedState)
        ) {
            throw new AppError("Transação OAuth inválida ou expirada", 401)
        }

        const consumedTransaction = await this.redis.getDel(key)
        if (consumedTransaction !== serializedTransaction) {
            throw new AppError("Transação OAuth inválida ou já utilizada", 401)
        }

        return {
            codeVerifier: transaction.codeVerifier,
            nonce: transaction.nonce
        }
    }
}

export default GoogleOauthStateService
