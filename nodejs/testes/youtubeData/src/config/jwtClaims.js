export const JWT_ISSUER = "my-video-you"
export const JWT_ACCESS_AUDIENCE = "my-video-you-web-access"
export const JWT_REFRESH_AUDIENCE = "my-video-you-web-refresh"
export const ACCESS_TOKEN_USE = "access"
export const REFRESH_TOKEN_USE = "refresh"
export const SESSION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isValidSessionId(value) {
    return typeof value === "string" && SESSION_ID_PATTERN.test(value)
}
