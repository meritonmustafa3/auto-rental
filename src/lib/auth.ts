import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import {
  ADMIN_COOKIE,
  getAdminPassword,
  getSessionOptions,
  type AdminSessionData,
} from "./session";

export { ADMIN_COOKIE, getAdminPassword };

export async function getAdminSession() {
  const cookieStore = await cookies();
  return getIronSession<AdminSessionData>(cookieStore, getSessionOptions());
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const session = await getAdminSession();
  return session.isAdmin === true;
}

export async function setAdminSession(isAdmin: boolean): Promise<void> {
  const session = await getAdminSession();
  session.isAdmin = isAdmin;
  await session.save();
}

export async function destroyAdminSession(): Promise<void> {
  const session = await getAdminSession();
  session.destroy();
}
