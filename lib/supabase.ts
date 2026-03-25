import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://vnjhgpqzhkbhdsntsqwu.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_kPjv5lHkGu16MJDR5xUSBg_pn589QIU';

export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);