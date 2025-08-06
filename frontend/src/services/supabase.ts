import { createClient } from '@supabase/supabase-js';

// Credenciais do Supabase - Projeto: Redação Enem (Atualizadas em 15/01/2025)
const supabaseUrl = 'https://ktkbqhrddoxbiufcyahi.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0a2JxaHJkZG94Yml1ZmN5YWhpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDk5NjQ0NTksImV4cCI6MjA2NTU0MDQ1OX0.vpnF5g6dFtZyHeyaQiAX_F1qJht90_T99LY8_2_tEi8';

export const supabase = createClient(supabaseUrl, supabaseAnonKey); 