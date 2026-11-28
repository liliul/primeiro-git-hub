import jwt from "jsonwebtoken";
import env from "../config/env.js";
import {
  ACCESS_TOKEN_USE,
  JWT_ACCESS_AUDIENCE,
  JWT_ISSUER,
  isValidSessionId
} from "../config/jwtClaims.js";
import db from "../db/conection_db.js";

export function createAuthMiddleware(sessionStore) {
  return async function authRequirida(req, res, next) {
    const token = req.cookies?.accessToken;

    if (!token){
      return res.status(401).json({
        error: "Token ausente"
      })
    }

    let decoded
    try {
      decoded = jwt.verify(token, env.JWT_SECRET, {
        issuer: JWT_ISSUER,
        audience: JWT_ACCESS_AUDIENCE,
        algorithms: ['HS256']
      });
    } catch {
      return res.status(401).json({ error: "Token inválido" });
    }

    if (
      decoded.token_use !== ACCESS_TOKEN_USE ||
      !isValidSessionId(decoded.sid) ||
      typeof decoded.sub !== "string"
    ) {
      return res.status(401).json({ error: "Token inválido" });
    }

    try {
      const session = await sessionStore.query(
        `
        SELECT 1
        FROM refresh_tokens
        WHERE id = $1
          AND google_id = $2
          AND expires_at > NOW()
        `,
        [decoded.sid, decoded.sub]
      )
      if (session.rowCount === 0) {
        return res.status(401).json({ error: "Sessão encerrada" })
      }
    } catch (error) {
      return next(error)
    }

    req.user = {
      sub: decoded.sub,
      email: decoded.email,
      name: decoded.name,
      picture: decoded.picture,
    };

    return next();
  }
}

const authRequirida = createAuthMiddleware(db)

export default authRequirida;
