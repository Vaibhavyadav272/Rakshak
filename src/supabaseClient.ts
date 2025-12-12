
import { createClient } from '@supabase/supabase-js';

// ------------------------------------------------------------------
// SUPABASE CONFIGURATION
// Project: pyxdnjptsiantrkchcle
// ------------------------------------------------------------------
const SUPABASE_URL = 'https://pyxdnjptsiantrkchcle.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB5eGRuanB0c2lhbnRya2NoY2xlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU1NDgzNzYsImV4cCI6MjA4MTEyNDM3Nn0.3l9PBQl-jpGMoW0JUNWXeID-Y22fBO2IfyJ2PkA4GHA';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
