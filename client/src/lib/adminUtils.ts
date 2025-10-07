const ADMIN_EMAIL = "logeshalavandhan@gmail.com";

export function isAdmin(user: any): boolean {
  if (!user) return false;
  return user.email === ADMIN_EMAIL;
}
