
// Supabase connection
const SUPABASE_URL = "https://eoiuvthfihwwimfhcfbf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_XTraCDdMw2-AD48hYX04TQ_jTtCYN1D";

// Create Supabase client
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

console.log("Supabase connection initialized!");
