import express from "express";
import axios from "axios";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import qs from "qs";
import db from '../db/conection_db.js';
import { OAuth2Client } from "google-auth-library";
import GoogleTokenEncryptionService from "../utils/googleTokenEncryptionService.js";
import env from "../config/env.js";
import {
  ACCESS_TOKEN_USE,
  JWT_ACCESS_AUDIENCE,
  JWT_ISSUER
} from "../config/jwtClaims.js";

const routerGoogleAuth = express.Router();
const googleTokenEncryptionService = new GoogleTokenEncryptionService();

routerGoogleAuth.use(cookieParser());

const CLIENT_ID = env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = env.REDIRECT_URI;

const googleClient = new OAuth2Client(CLIENT_ID);

routerGoogleAuth.get("/google", (req, res) => {
  const googleAuthURL =
    "https://accounts.google.com/o/oauth2/v2/auth?" +
    new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      response_type: "code",
      scope: [
        "openid",
        "email",
        "profile",
        "https://www.googleapis.com/auth/youtube.readonly"
      ].join(" "),
      access_type: "offline",
      prompt: "consent"
    })

  res.redirect(googleAuthURL);
})

routerGoogleAuth.get("/google/callback", async (req, res) => {
  try {
    const code = req.query.code;
   
    const body = qs.stringify({
        code,
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code",
    })

    const { data } = await axios.post(
    "https://oauth2.googleapis.com/token",
    body,
    {
        headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        },
    }
    )

    const {
      access_token,
      refresh_token,
      expires_in,
      id_token
    } = data;

    // const googleUser = JSON.parse(
    //     Buffer.from(id_token.split(".")[1], "base64").toString()
    // );

    const ticket = await googleClient.verifyIdToken({
      idToken: id_token,
      audience: CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload.email_verified) {
      return res.status(403).send("Email não verificado");
    }

    const googleUser = {
      sub: payload.sub,
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
    };

    console.log("Usuário Google:", googleUser);

    const expiresAt = new Date(Date.now() + expires_in * 1000);

    await db.query(
      `
      INSERT INTO google_oauth_tokens
        (google_id, email, access_token, refresh_token, expires_at)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (google_id)
      DO UPDATE SET
        access_token = EXCLUDED.access_token,
        refresh_token = COALESCE(EXCLUDED.refresh_token, google_oauth_tokens.refresh_token),
        expires_at = EXCLUDED.expires_at,
        updated_at = NOW();
      `,
      [
        googleUser.sub,
        googleUser.email,
        googleTokenEncryptionService.encrypt(access_token, googleUser.sub),
        googleTokenEncryptionService.encrypt(refresh_token, googleUser.sub),
        expiresAt,
      ]
    );

    const token = jwt.sign(
        {
            email: googleUser.email,
            name: googleUser.name,
            picture: googleUser.picture,
            sub: googleUser.sub,
            token_use: ACCESS_TOKEN_USE,
        },
        env.JWT_SECRET,
        { 
            expiresIn: "1d",
            issuer: JWT_ISSUER,
            audience: JWT_ACCESS_AUDIENCE,
            algorithm: "HS256",
        }
    );

    res.cookie("token", token, {
        httpOnly: true,
        secure: false,   
        sameSite: "lax",
        path: "/"
    });


    return res.redirect("/v3/home");

  } catch (error) {
    console.error("GOOGLE ERROR:", error.response?.data || error.message);
    return res.status(400).send(error.response?.data);
  }
})

export default routerGoogleAuth;
