'use client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseConfig } from '@/data/site';

let client: Promise<SupabaseClient> | null = null;

/** The Supabase client, loaded only when the store's keys are set. */
export function getSupabase(): Promise<SupabaseClient> | null {
  if (!supabaseConfig) return null;
  if (!client) {
    client = import('@supabase/supabase-js').then(({ createClient }) =>
      createClient(supabaseConfig!.url, supabaseConfig!.anonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
      }),
    );
  }
  return client;
}

/** Save a form submission (newsletter, design request…) to a Supabase table.
 *  In demo mode it resolves without sending anything. */
export async function submitRow(table: string, row: Record<string, unknown>) {
  const sb = getSupabase();
  if (!sb) return { demo: true };
  const { error } = await (await sb).from(table).insert(row);
  if (error) throw error;
  return { demo: false };
}
