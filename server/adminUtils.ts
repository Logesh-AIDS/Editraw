import { type User } from "@shared/schema";

const ADMIN_EMAIL = "logeshalavandhan@gmail.com";

export function isAdmin(user: User | undefined): boolean {
  if (!user) return false;
  return user.email === ADMIN_EMAIL;
}

export function checkAdminEmail(email: string): boolean {
  return email === ADMIN_EMAIL;
}
