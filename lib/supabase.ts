
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://balupejwxcvctjycpige.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJhbHVwZWp3eGN2Y3RqeWNwaWdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAzNzk0MzksImV4cCI6MjA4NTk1NTQzOX0.TvqxWg3xCj8OA20t6i0habVO7W6sRxgovSYMWLrjjBg';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
