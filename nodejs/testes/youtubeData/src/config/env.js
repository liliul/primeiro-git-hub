import dotenv from "dotenv"
import { z } from "zod"

dotenv.config()

const nonEmptyString = z.string().refine(
    (value) => value.trim().length > 0,
    "não pode ser vazio"
)
const urlString = z.string().trim().min(1, "não pode ser vazio").pipe(z.url())
const optionalUrl = (defaultValue) => z.preprocess(
    (value) => value === "" ? undefined : value,
    urlString.default(defaultValue)
)
const encryptionKey = z.string().trim().min(1).refine((value) => {
    const key = Buffer.from(value, "base64")
    return key.length === 32 && key.toString("base64") === value
}, "deve ser uma chave base64 válida de 32 bytes")
const jwtDuration = z.string()
    .trim()
    .regex(/^\d+(ms|s|m|h|d|w|y)$/, "deve ser uma duração JWT, por exemplo 15m ou 7d")
const redirectUrl = urlString.refine(
    (value) => value.startsWith("http://") || value.startsWith("https://"),
    "deve usar HTTP ou HTTPS"
)

export const envSchema = z.object({
    YOUTUBE_API_KEY: nonEmptyString,
    GOOGLE_CLIENT_ID: nonEmptyString,
    GOOGLE_CLIENT_SECRET: nonEmptyString,
    GOOGLE_TOKEN_ENCRYPTION_KEY: encryptionKey,
    REDIRECT_URI: redirectUrl,

    JWT_SECRET: nonEmptyString,
    JWT_REFRESH_SECRET: nonEmptyString,
    JWT_EXPIRES: jwtDuration,
    JWT_REFRESH_EXPIRES: jwtDuration,

    NODE_ENV: z.enum(["development", "test", "production", "developer", "product"])
        .default("development"),

    POSTGRES_DB: nonEmptyString,
    POSTGRES_USER: nonEmptyString,
    POSTGRES_PASSWORD: nonEmptyString,
    POSTGRES_HOST: nonEmptyString,
    POSTGRES_PORT: z.coerce.number().int().min(1).max(65535),

    ADMIN_NAME: nonEmptyString,
    ADMIN_EMAIL: z.email(),
    ADMIN_PASSWORD: nonEmptyString,
    ADMIN_ROLE: z.enum(["user", "admin"]),

    JWT_SECRET_ADMIN: nonEmptyString,
    JWT_EXPIRES_ADMIN: jwtDuration,
    JWT_SECRET_REFRESH_ADMIN: nonEmptyString,
    JWT_EXPIRES_REFRESH_ADMIN: jwtDuration,
    PASSWORD_PEPPER: nonEmptyString,

    CORS_ORIGIN: optionalUrl("http://localhost:3001"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    REDIS_URL: optionalUrl("redis://localhost:6379")
})

const parsedEnv = envSchema.safeParse(process.env)

if (!parsedEnv.success) {
    const details = parsedEnv.error.issues
        .map(({ path, message }) => `- ${path.join(".")}: ${message}`)
        .join("\n")

    throw new Error(`Configuração de ambiente inválida:\n${details}`)
}

const env = Object.freeze(parsedEnv.data)

export default env
