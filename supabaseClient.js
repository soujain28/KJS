import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://fnleamrpjntogmmizsyz.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_na82JnSONVX4jS7nZ0DLSw_TqgtbOOS';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
