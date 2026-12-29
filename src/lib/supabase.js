import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

const isPlaceholder = (value) =>
  !value ||
  value.includes('your-project-id') ||
  value.includes('your-supabase-anon-key');

export const isSupabaseConfigured =
  !isPlaceholder(supabaseUrl) && !isPlaceholder(supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const TABLES = {
  USERS: 'users',
  OFFICE_SETTINGS: 'office_settings',
  DAILY_LOGS: import.meta.env.VITE_SUPABASE_ATTENDANCE_TABLE?.trim() || 'daily_logs',
};

export const BUCKETS = {
  SELFIES: 'selfies',
};

export const SESSION_STORAGE_KEY = 'tribun_banyumas_pkl_session';
