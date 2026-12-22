export const APP_NAME = "Planner"; // TODO: name
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const hasBackend = Boolean(SUPABASE_URL && SUPABASE_KEY);
export const SITE_URL = "https://planner.example"; // TODO: the real address, once there is one
/** Search engines stay out until LAUNCH_CHECKLIST.md is done. Then set this to true. */
export const LISTED = false;
