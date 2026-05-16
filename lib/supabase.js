import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Graceful degradation — app works even without Supabase keys configured
let supabase = null;

if (supabaseUrl && supabaseKey &&
    supabaseUrl !== 'YOUR_SUPABASE_URL_HERE' &&
    supabaseKey !== 'YOUR_SUPABASE_ANON_KEY_HERE') {
  supabase = createClient(supabaseUrl, supabaseKey);
}

export { supabase };

// SQL to run in your Supabase SQL Editor:
// ─────────────────────────────────────────────────────────────
// create table if not exists ip_lookups (
//   id uuid default gen_random_uuid() primary key,
//   ip text not null,
//   city text,
//   country text,
//   isp text,
//   lat float,
//   lng float,
//   looked_up_at timestamptz default now()
// );
// alter publication supabase_realtime add table ip_lookups;
// ─────────────────────────────────────────────────────────────
