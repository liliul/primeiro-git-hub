import express from 'express';
import routerHealth from './router/health.js';
import routerAccount from './router/routerAccount.js';
import routerYoutubeAlta from './router/routerYoutubeAlta.js';
import routerYoutubeSearch from './router/routerYoutubeSearch.js';
// import routerGoogleAuth from './router/routerGoogleAuth2.js';
import routerGoogleOauth2 from './googleOauth/routes.js';
import cors from 'cors'
import path from 'node:path';
import cookieParser from 'cookie-parser';
import routerYoutubeUser from './router/routerYoutubeUserPlaylists.js';
import routerError from './router/routerError.js';
import routerUtils from './router/routerUtils.js';
import routerAtividades from './router/routerAtividades.js';
// import routerInjectDepedency from './router/loginAccount.js';
import routerAuth from './admin/auth/routes.js';
import { errorHandler } from './middleware/errorHandler.js';
// import eventsRouter from './router/events.js';
import eventsRouter from './events/routes.js';
import adminModulesRoutes from './admin/modules/routes.js';
// import './node_cron/index.js'
import expressLayouts from "express-ejs-layouts";
import env from "./config/env.js";

const __dirname = path.resolve();

const app = express()
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cors({
  origin: env.CORS_ORIGIN,
  credentials: true,
}))

app.set('trust proxy', 1);

app.use(cookieParser());
app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "views"));
app.use(express.static(path.join(__dirname, "/public")));
// app.use(expressLayouts);

// app.set("layout", "dashboard/layouts/dashboard");

app.use(routerHealth)
app.use(routerAccount)
app.use(adminModulesRoutes)
app.use('/', eventsRouter)
app.use(routerAuth)
app.use('/youtube/v1', routerYoutubeAlta)
app.use('/youtube/v2', routerYoutubeSearch)
app.use("/auth", routerGoogleOauth2)
app.use('/', routerUtils)
app.use('/', routerYoutubeUser)
app.use('/', routerAtividades)
app.use('/', routerError)

app.use(errorHandler)

app.listen(env.PORT, () => {
  console.log(`Servidor rodando na porta ${env.PORT}`);
});
