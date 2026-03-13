import { type Request, type Response, type NextFunction } from "express";
import type { AuthUser } from "@workspace/api-zod";
import { extractToken, verifyToken } from "../lib/auth.js";

declare global {
  namespace Express {
    interface User extends AuthUser {}
    interface Request {
      isAuthenticated(): this is AuthedRequest;
      user?: User | undefined;
    }
    export interface AuthedRequest {
      user: User;
    }
  }
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  req.isAuthenticated = function (this: Request) {
    return this.user != null;
  } as Request["isAuthenticated"];

  const token = extractToken(req);
  if (token) {
    const user = verifyToken(token);
    if (user) req.user = user;
  }

  next();
}

export function requireAuth(req: Request, res: Response, next?: NextFunction): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized. Please log in." });
    return null;
  }
  if (next) next();
  return req.user!.id;
}
