import { createClient } from '@supabase/supabase-js';
import { assertSupabaseEnv, env } from '../config/env';

assertSupabaseEnv();

export const supabase = createClient(env.supabaseUrl, env.supabaseAnonKey);
