import jwt from "jsonwebtoken";
import env from "../config/env.js";

function authRequirida(req, res, next) {
  const token = req.cookies.accessToken;

  if (!token){
    return res.status(401).json({
      error: "Token ausente"
    })
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      issuer: "my-video-you",
      audience: "my-video-you-web",
      algorithms: ['HS256']
    });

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
