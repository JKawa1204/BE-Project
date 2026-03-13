import jwt from "jsonwebtoken";
import { type Request, type Response } from "express";
import type { AuthUser } from "@workspace/api-zod";

export const JWT_COOKIE = "token";
export const JWT_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET env var is not set");
  return secret;
}

export function signToken(user: AuthUser): string {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
    },
    getSecret(),
    { expiresIn: JWT_TTL_SECONDS },
  );
}

export function verifyToken(token: string): AuthUser | null {
  try {
    const payload = jwt.verify(token, getSecret()) as jwt.JwtPayload;
    return {
      id: payload.sub as string,
      email: payload.email ?? null,
      firstName: payload.firstName ?? null,
      lastName: payload.lastName ?? null,
      profileImageUrl: null,
    };
  } catch {
    return null;
  }
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(JWT_COOKIE, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: JWT_TTL_SECONDS * 1000,
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(JWT_COOKIE, { path: "/" });
}

export function extractToken(req: Request): string | null {
  const fromCookie = req.cookies?.[JWT_COOKIE];
  if (fromCookie) return fromCookie;
  const auth = req.headers["authorization"];
  if (auth?.startsWith("Bearer ")) return auth.slice(7);
  return null;
}
