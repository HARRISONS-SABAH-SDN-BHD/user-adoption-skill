/**
 * Express adoption + usage routes for Vite apps.
 *
 * Wire into your API registrar. Replace requireAppUser / requireAdoptionAdmin /
 * db() with the host app's auth and Supabase service-role helpers.
 *
 * Actor identity is taken from middleware — never from the request body.
 */

import type { Express, Request, Response, NextFunction } from "express";
import {
  canViewAdoption,
  cleanPeriod,
  loginEvents,
  screenEvent,
  type UsageEvent,
} from "../lib/usage/contract";
import { recordUsage, type UsageActor } from "../lib/usage/record";

type AppUser = {
  id: string;
  role: string;
  sessionId?: string | null;
};

type DbClient = {
  rpc: (
    fn: string,
    args?: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

// >>> ADAPT: import real helpers from the host app.
declare function requireAppUser(
  req: Request,
  res: Response,
  next: NextFunction,
): void;
declare function db(): DbClient;
declare function readAppUser(res: Response): AppUser;

function requireAdoptionAdmin(req: Request, res: Response, next: NextFunction) {
  requireAppUser(req, res, () => {
    const user = readAppUser(res);
    if (!canViewAdoption(user.role)) {
      res.status(403).json({ error: "Adoption report is admin-only." });
      return;
    }
    next();
  });
}

function actorFrom(user: AppUser): UsageActor {
  return {
    user_id: user.id,
    user_role: user.role,
    session_id: user.sessionId ?? null,
  };
}

function daysParam(req: Request): 7 | 14 | 30 {
  return cleanPeriod(typeof req.query.days === "string" ? req.query.days : "7");
}

/**
 * Call from login success (preferred over POST /api/usage from the browser).
 */
export async function recordLoginUsage(user: AppUser, correlationId: string) {
  await recordUsage(db(), loginEvents(correlationId), actorFrom(user));
}

export function registerAdoptionRoutes(app: Express) {
  app.post(
    "/api/usage",
    requireAppUser,
    async (req: Request, res: Response) => {
      const user = readAppUser(res);
      const events = Array.isArray(req.body?.events)
        ? (req.body.events as UsageEvent[])
        : [];
      // Only allow a small allow-listed shape; identity still comes from actorFrom.
      await recordUsage(db(), events.slice(0, 20), actorFrom(user));
      res.json({ ok: true });
    },
  );

  app.get(
    "/api/adoption/report",
    requireAdoptionAdmin,
    async (req: Request, res: Response) => {
      const user = readAppUser(res);
      const days = daysParam(req);

      await recordUsage(
        db(),
        [screenEvent("adoption_viewed", crypto.randomUUID())],
        actorFrom(user),
      );

      const [company, users, features, errors, daily] = await Promise.all([
        db().rpc("usage_company", { day_count: days }),
        db().rpc("usage_user_rows", { day_count: days }),
        db().rpc("usage_feature_rows", { day_count: days }),
        db().rpc("usage_error_rows", { day_count: days }),
        db().rpc("usage_daily_rows", { day_count: days }),
      ]);

      const failure = [company, users, features, errors, daily].find(
        (row) => row.error,
      )?.error;

      if (failure) {
        res.status(500).json({ error: failure.message });
        return;
      }

      res.json({
        days,
        company: Array.isArray(company.data) ? company.data[0] ?? null : company.data,
        users: users.data ?? [],
        features: features.data ?? [],
        errors: errors.data ?? [],
        daily: daily.data ?? [],
      });
    },
  );
}
