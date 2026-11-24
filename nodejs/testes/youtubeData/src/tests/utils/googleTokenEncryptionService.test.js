import GoogleTokenEncryptionService from "../../utils/googleTokenEncryptionService.js"

const key = Buffer.alloc(32, 7).toString("base64")

describe("GoogleTokenEncryptionService", () => {
  let encryptionService

  beforeEach(() => {
    encryptionService = new GoogleTokenEncryptionService(key)
  })

  it("encrypts tokens with a fresh IV and decrypts them", () => {
    const first = encryptionService.encrypt("google-access-token", "google-sub")
    const second = encryptionService.encrypt("google-access-token", "google-sub")

    expect(first).not.toBe("google-access-token")
    expect(first).not.toBe(second)
    expect(encryptionService.decrypt(first, "google-sub")).toBe("google-access-token")
    expect(() => encryptionService.decrypt(first, "another-google-sub")).toThrow()
    expect(encryptionService.isEncrypted(first)).toBe(true)
  })

  it("rejects a token whose authenticated ciphertext was modified", () => {
    const encrypted = encryptionService.encrypt("google-refresh-token", "google-sub")
    const tampered = `${encrypted.slice(0, -1)}${encrypted.endsWith("A") ? "B" : "A"}`

    expect(() => encryptionService.decrypt(tampered, "google-sub")).toThrow()
  })

  it("preserves absent refresh tokens as null", () => {
    expect(encryptionService.encrypt(null, "google-sub")).toBeNull()
    expect(encryptionService.decrypt(null, "google-sub")).toBeNull()
  })

  it("rejects keys that are not exactly 32 bytes", () => {
    expect(() => new GoogleTokenEncryptionService(Buffer.alloc(16).toString("base64")))
      .toThrow("deve ser uma chave base64 de 32 bytes")
  })
})
