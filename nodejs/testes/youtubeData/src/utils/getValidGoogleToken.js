import axios from "axios";
import qs from "qs";
import db from "../db/conection_db.js";
import dotenv from "dotenv";
import GoogleTokenEncryptionService from "./googleTokenEncryptionService.js";

dotenv.config();

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const googleTokenEncryptionService = new GoogleTokenEncryptionService();

export async function getValidGoogleToken(googleId) {
  const { rows } = await db.query(
    "SELECT * FROM google_oauth_tokens WHERE google_id = $1",
    [googleId]
  );

  const token = rows[0];
  if (!token) throw new Error("Token não encontrado");

  const accessToken = googleTokenEncryptionService.decrypt(token.access_token, googleId);
  const refreshToken = googleTokenEncryptionService.decrypt(token.refresh_token, googleId);

  if (new Date(token.expires_at) > new Date()) {
    return accessToken;
  }

  if (!refreshToken) throw new Error("Refresh token Google não encontrado");

  const refreshResponse = await axios.post(
    "https://oauth2.googleapis.com/token",
    qs.stringify({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
    {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    }
  );

  const newAccessToken = refreshResponse.data.access_token;
  if (!newAccessToken) throw new Error("Google não retornou um access token");
  const expiresAt = new Date(
    Date.now() + refreshResponse.data.expires_in * 1000
  );

  await db.query(
    `
    UPDATE google_oauth_tokens
    SET access_token = $1,
        expires_at = $2,
        updated_at = NOW()
    WHERE google_id = $3
    `,
    [googleTokenEncryptionService.encrypt(newAccessToken, googleId), expiresAt, googleId]
  );

  return newAccessToken;
}
