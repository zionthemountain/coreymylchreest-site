import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type MemberStatus = 'pending' | 'approved';
export type MessageSender = 'admin' | 'member';

export type AdminRow = {
  user_id: string;
  created_at: string;
};

export type MemberRow = {
  id: string;
  email: string;
  display_name: string | null;
  status: MemberStatus;
  joined_at: string;
  card_no: string | null;
};

export type ConversationRow = {
  id: string;
  member_id: string;
  created_at: string;
};

export type ConversationWithMemberRow = ConversationRow & {
  members: MemberRow | MemberRow[] | null;
};

export type MessageRow = {
  id: string;
  conversation_id: string;
  sender: MessageSender;
  body: string | null;
  image_url: string | null;
  audio_url: string | null;
  pinned: boolean;
  created_at: string;
};

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: AdminRow;
        Insert: {
          user_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      members: {
        Row: MemberRow;
        Insert: {
          id?: string;
          email: string;
          display_name?: string | null;
          status?: MemberStatus;
          joined_at?: string;
          card_no?: string | null;
        };
        Update: {
          email?: string;
          display_name?: string | null;
          status?: MemberStatus;
          joined_at?: string;
          card_no?: string | null;
        };
        Relationships: [];
      };
      conversations: {
        Row: ConversationRow;
        Insert: {
          id?: string;
          member_id: string;
          created_at?: string;
        };
        Update: {
          member_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'conversations_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: true;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: MessageRow;
        Insert: {
          id?: string;
          conversation_id: string;
          sender: MessageSender;
          body?: string | null;
          image_url?: string | null;
          audio_url?: string | null;
          pinned?: boolean;
          created_at?: string;
        };
        Update: {
          conversation_id?: string;
          sender?: MessageSender;
          body?: string | null;
          image_url?: string | null;
          audio_url?: string | null;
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
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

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
 * Checks whether `userId` is present in `public.admins`.
 */
export async function checkIsAdmin(userId: string): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  return !error && Boolean(data);
}

/**
 * Normalizes a `card_no` value into `CM 000000`.
 */
export function formatCardNo(cardNo: string | number | null | undefined): string {
  if (cardNo === null || cardNo === undefined || cardNo === '') {
    return 'CM 000000';
  }
  if (typeof cardNo === 'number' && Number.isFinite(cardNo)) {
    return `CM ${String(Math.max(0, Math.trunc(cardNo))).padStart(6, '0')}`;
  }
  const raw = String(cardNo).trim();
  const prefixed = raw.match(/^CM[-\s]?(\d+)$/i);
  if (prefixed) {
    return `CM ${prefixed[1].padStart(6, '0')}`;
  }
  if (/^\d+$/.test(raw)) {
    return `CM ${raw.padStart(6, '0')}`;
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
