/**
 * Auth guards for server actions & route handlers.
 */
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/types";

export class AuthError extends Error {
  constructor(
    message: string,
    public status = 401
  ) {
    super(message);
  }
}

/** Returns the current Supabase user or null. */
export async function getCurrentUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

/** Throws unless a user is logged in. Returns the user. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("Not authenticated");
  return user;
}

/** Returns the current user's profile (server-side). */
export async function getProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();
  return (data as Profile) ?? null;
}

/**
 * Throws unless the current user is an admin.
 * Returns { user, profile } for the admin.
 */
export async function requireAdmin() {
  const user = await requireUser();
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id, username, is_admin")
    .eq("id", user.id)
    .single();

  if (!data?.is_admin) throw new AuthError("Admin access required", 403);
  return { user, profile: data as Profile };
}
