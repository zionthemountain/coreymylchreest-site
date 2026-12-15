import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type MemberStatus = 'pending' | 'approved';
export type MessageSender = 'admin' | 'member';

export interface MemberRow {
  id: string;
  email: string;
  display_name: string | null;
  status: MemberStatus;
  joined_at: string;
  card_no: string | null;
}

export interface ConversationRow {
  id: string;
  member_id: string;
  created_at: string;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  sender: MessageSender;
  body: string | null;
  image_url: string | null;
  audio_url: string | null;
  pinned: boolean;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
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
}

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey)
  : null;

export function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_ANON_KEY in .env.'
    );
  }
  return supabase;
}
