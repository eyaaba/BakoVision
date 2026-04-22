from supabase import create_client, Client
import os


SUPABASE_KEY = os.getenv("SUPABASE_KEY")
SUPABASE_URL = os.getenv("SUPABASE_URL")


supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY) 