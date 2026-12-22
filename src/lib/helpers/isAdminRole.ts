/** The highest admin role. */
export const ADMIN_ROLE = "admin";

export const isAdminRole = (user?: { role_name?: string } | null) =>
  user?.role_name?.trim().toLowerCase() === ADMIN_ROLE;
