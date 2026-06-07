const envConfig = {
  SUPABASE_PROJECT_ID: import.meta.env.VITE_SUPABASE_PROJECT_ID,
  SUPABASE_API_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_PROJECT_URL: import.meta.env.VITE_SUPABASE_URL,
  PROJECT_PORT: import.meta.env.PORT
} as const;

export default envConfig;
