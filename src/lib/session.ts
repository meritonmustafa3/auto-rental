import type { SessionOptions } from "iron-session";

export const ADMIN_COOKIE = "admin_session";

export interface AdminSessionData {
  isAdmin?: boolean;
}

export function getSessionOptions(): SessionOptions {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be set to at least 32 characters in production");
    }
    return {
      password: "dev-only-session-secret-min-32-chars!!",
      cookieName: ADMIN_COOKIE,
      cookieOptions: {
        secure: false,
        httpOnly: true,
        sameSite: "lax" as const,
        maxAge: 60 * 60 * 24 * 7,
        path: "/",
      },
    };
  }

  return {
    password,
    cookieName: ADMIN_COOKIE,
    cookieOptions: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax" as const,
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    },
  };
}

export function getAdminPassword(): string {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("ADMIN_PASSWORD must be set in production");
    }
    return "admin123";
  }
  return password;
}
