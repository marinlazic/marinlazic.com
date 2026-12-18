import "dotenv/config";
import express, { type Express } from "express";
import type { Server } from "node:http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerAuthRoutes } from "./oauth";
import { registerAppPlanRoutes } from "../appPlanRouter";
import { stripeWebhookRouter } from "../stripeWebhook";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { registerJobRoutes } from "../jobs";
import { registerDiagnosticsRoute } from "../diagnostics";
import { registerManusImportRoute } from "../manusImport";
import { registerGmailRoutes } from "../gmail";
import { registerShortLinks } from "../shortLinks";
import { registerAiCrawlerLog } from "../aiCrawlers";
import { registerMemberRoutes } from "../members";
import { registerGiftRoutes } from "../gifts";
import { registerNextStepRoutes } from "../nextStep";
import { registerProgramRoutes } from "../memberPrograms";

/**
 * Builds the Express app. Used by the local server (index.ts) and by the
 * Vercel function (api/index.ts). Nothing here listens on a port.
 */
export async function createApp(options: { httpServer?: Server } = {}): Promise<Express> {
  const app = express();
  app.set("trust proxy", true);

  // Stripe webhook must be registered BEFORE body parsers (needs raw body)
  app.use(stripeWebhookRouter);
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Admin password login at /api/auth/login
  registerAuthRoutes(app);

  // Scheduled job endpoint and report PDF download
  registerJobRoutes(app);

  // Service checks at /api/diagnostics (CRON_SECRET bearer), used by the smoke test
  registerDiagnosticsRoute(app);

  // One off Manus data import at /api/admin/import-manus (CRON_SECRET bearer)
  registerManusImportRoute(app);

  // Gmail connection for the Follow up section (admin session, Google OAuth)
  registerGmailRoutes(app);

  // Member sign in link, program PDF downloads and the admin PDF upload
  registerMemberRoutes(app);
  registerGiftRoutes(app);
  registerNextStepRoutes(app);
  registerAppPlanRoutes(app);
  registerProgramRoutes(app);

  // Tagged short links: /ig, /yt/a and the like redirect with UTM tags attached
  registerShortLinks(app);

  // Record page requests from AI crawlers, which the browser tracking never sees
  registerAiCrawlerLog(app);

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // development mode uses Vite, production mode uses the built files
  if (process.env.NODE_ENV === "development" && options.httpServer) {
    await setupVite(app, options.httpServer);
  } else {
    serveStatic(app);
  }

  return app;
}
