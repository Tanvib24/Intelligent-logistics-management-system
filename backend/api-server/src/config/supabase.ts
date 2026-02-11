import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL || 'https://hrawioxahfinjocdyelg.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhyYXdpb3hhaGZpbmpvY2R5ZWxnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA3MjY3MjksImV4cCI6MjA4NjMwMjcyOX0._l8XYwgfEvyRIE1f1C_9_5L2vx_rOY-OYYXTtyH3pmI';

// Service role key for admin operations (if available)
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Create Supabase client for regular operations
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: false,
    detectSessionInUrl: false,
  },
  db: {
    schema: 'public',
  },
});

// Create admin client with service role key (for server-side operations)
export const supabaseAdmin: SupabaseClient = supabaseServiceKey 
  ? createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : supabase;

// Test Supabase connection
export const testSupabaseConnection = async (): Promise<boolean> => {
  try {
    // Simple connection test - just check if we can reach Supabase
    const { error } = await supabase.from('_healthcheck').select('*').limit(1);
    
    // Any error except table not found is a real connection issue
    if (error && !error.message.includes('does not exist') && !error.message.includes('not found')) {
      console.log('⚠️  Supabase connection warning:', error.message);
      return false;
    }
    
    console.log('✅ Supabase client initialized successfully');
    console.log(`   URL: ${supabaseUrl}`);
    console.log('   Auth: Supabase Auth enabled');
    return true;
  } catch (error: any) {
    console.error('❌ Supabase connection failed:', error.message);
    return false;
  }
};

export default supabase;
