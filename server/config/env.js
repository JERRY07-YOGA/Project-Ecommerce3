import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

export const env = {
  port: Number(process.env.PORT || 4000),
  rootDir,
  clientDir: path.join(rootDir, 'client'),
  supabaseUrl: process.env.SUPABASE_URL || '',
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  adminEmails: (process.env.ADMIN_EMAILS || 'admin@electromart.dev')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
};

export const isSupabaseConfigured =
  Boolean(env.supabaseUrl) &&
  Boolean(env.supabaseAnonKey) &&
  Boolean(env.supabaseServiceRoleKey);
