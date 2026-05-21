/**
 * Variáveis de ambiente do frontend (Vite).
 * Nunca coloque service_role ou secrets de servidor aqui.
 */
const meta = import.meta.env;

export const env = {
  supabaseUrl: (meta.VITE_SUPABASE_URL as string) || '',
  supabaseAnonKey: (meta.VITE_SUPABASE_ANON_KEY as string) || '',
  appUrl: (meta.VITE_APP_URL as string) || 'http://localhost:3000',
  nodeEnv: (meta.VITE_NODE_ENV as string) || 'development',
} as const;

export function assertSupabaseEnv(): void {
  if (!env.supabaseUrl || !env.supabaseAnonKey) {
    throw new Error(
      'Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY em frontend/.env (veja frontend/.env.example)'
    );
  }
}
