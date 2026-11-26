import jwt from "jsonwebtoken";
import env from "../config/env.js";
import {
  ACCESS_TOKEN_USE,
  JWT_ACCESS_AUDIENCE,
  JWT_ISSUER
} from "../config/jwtClaims.js";

function authRequirida(req, res, next) {
  const token = req.cookies.accessToken;

  if (!token){
    return res.status(401).json({
      error: "Token ausente"
    })
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_ACCESS_AUDIENCE,
      algorithms: ['HS256']
    });

    if (decoded.token_use !== ACCESS_TOKEN_USE) {
      return res.status(401).json({ error: "Token inválido" });
    }

    req.user = {
      sub: decoded.sub,
      email: decoded.email,
      name: decoded.name,
      picture: decoded.picture,
    };

    next();
  } catch (err) {
    return res.status(401).json({ error: "Token inválido" });
  }
}

export default authRequirida;
