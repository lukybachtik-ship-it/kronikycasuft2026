import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://dulmfjhcmvktwdnzpnzy.supabase.co";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR1bG1mamhjbXZrdHdkbnpwbnp5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEzNjI2NTYsImV4cCI6MjA4NjkzODY1Nn0.bixKYErdU_1xln_XdCzdmMkfONxdWDbjmHIKtOSCw0w";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
