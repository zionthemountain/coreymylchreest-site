import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type ProfileStatus = 'pending' | 'approved' | 'rejected';
export type ProfileRole = 'member' | 'admin';

export interface ProfileRow {
  id: string;
  email: string | null;
  display_name: string | null;
  colour: string | null;
  member_no: number | string | null;
  role: ProfileRole | string;
  status: ProfileStatus | string;
  created_at: string;
}

export interface ConversationRow {
  id: string;
  kind: string | null;
  title: string | null;
  member_id?: string | null;
  member_last_read_at?: string | null;
  admin_last_read_at?: string | null;
  created_at: string;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  author_id: string;
  body: string | null;
  image_url: string | null;
  voice_url: string | null;
  pinned: boolean;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          email?: string | null;
          display_name?: string | null;
          colour?: string | null;
          member_no?: number | string | null;
          role?: ProfileRole | string;
          status?: ProfileStatus | string;
          created_at?: string;
        };
        Update: {
          email?: string | null;
          display_name?: string | null;
          colour?: string | null;
          member_no?: number | string | null;
          role?: ProfileRole | string;
          status?: ProfileStatus | string;
          created_at?: string;
        };
        Relationships: [];
      };
      conversations: {
        Row: ConversationRow;
        Insert: {
          id?: string;
          kind?: string | null;
          title?: string | null;
          member_id?: string | null;
          member_last_read_at?: string | null;
          admin_last_read_at?: string | null;
          created_at?: string;
        };
        Update: {
          kind?: string | null;
          title?: string | null;
          member_id?: string | null;
          member_last_read_at?: string | null;
          admin_last_read_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: MessageRow;
        Insert: {
          id?: string;
          conversation_id: string;
          author_id: string;
          body?: string | null;
          image_url?: string | null;
          voice_url?: string | null;
          pinned?: boolean;
          created_at?: string;
        };
        Update: {
          conversation_id?: string;
          author_id?: string;
          body?: string | null;
          image_url?: string | null;
          voice_url?: string | null;
          pinned?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY in .env.'
    );
  }
  return supabase;
}

/**
 * Formats a numeric or string `member_no` into `CM-000000`.
 */
export function formatMemberNo(memberNo: number | string | null | undefined): string {
  if (memberNo === null || memberNo === undefined || memberNo === '') {
    return 'CM-000000';
  }
  if (typeof memberNo === 'number' && Number.isFinite(memberNo)) {
    return `CM-${String(Math.max(0, Math.trunc(memberNo))).padStart(6, '0')}`;
  }
  const raw = String(memberNo).trim();
  const prefixed = raw.match(/^CM[-\s]?(\d+)$/i);
  if (prefixed) {
    return `CM-${prefixed[1].padStart(6, '0')}`;
  }
  if (/^\d+$/.test(raw)) {
    return `CM-${raw.padStart(6, '0')}`;
  }
  return raw;
}

/**
 * Formats an ISO timestamp cleanly for member/admin displays.
 */
export function formatJoinDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
