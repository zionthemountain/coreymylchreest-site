import { supabase, type ConversationRow, type MessageRow } from './supabase';

const FALLBACK_PALETTE = [
  '#1E2A22',
  '#B08A4F',
  '#2F4035',
  '#6B6257',
  '#866637',
  '#3A4B40',
  '#564E44',
];

/**
 * Extracts 1–2 uppercase initials from a display name or email.
 */
export function getInitials(nameOrEmail: string | null | undefined): string {
  const raw = (nameOrEmail ?? '').trim();
  if (!raw) return 'M';
  const base = raw.includes('@') ? raw.split('@')[0] : raw;
  const parts = base
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return base.slice(0, 2).toUpperCase();
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

/**
 * Resolves a safe profile colour with an accessible dark/light foreground colour.
 */
export function resolveAvatarColour(
  colour: string | null | undefined,
  seed = 'member'
): { bg: string; fg: string } {
  let bg = '';
  const trimmed = (colour ?? '').trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) {
    bg = trimmed;
  } else {
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    bg = FALLBACK_PALETTE[hash % FALLBACK_PALETTE.length];
  }

  const rgb = parseHexRgb(bg);
  if (!rgb) return { bg, fg: '#14110E' };
  const luma = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return {
    bg,
    fg: luma > 0.54 ? '#14110E' : '#F4EFE6',
  };
}

/**
 * Compact relative time for thread list rows (`now`, `4m`, `3h`, `Yesterday`, `12 Dec`).
 */
export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

/**
 * Timestamp inside an open message thread (`16:25` today, `14 Dec, 16:25` older).
 */
export function formatMessageTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  const timePart = d.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (sameDay) return timePart;
  const datePart = d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
  return `${datePart}, ${timePart}`;
}

export function formatSnippet(msg: MessageRow | null | undefined, fromAdmin = false): string {
  if (!msg) return 'No messages yet';
  const prefix = fromAdmin ? 'Corey: ' : '';
  const body = (msg.body ?? '').replace(/\s+/g, ' ').trim();
  if (body) {
    const full = prefix + body;
    return full.length > 56 ? `${full.slice(0, 55)}…` : full;
  }
  if (msg.image_url) return `${prefix}Image`;
  if (msg.voice_url) return `${prefix}Voice note`;
  return `${prefix}Message`;
}

function localReadKey(userId: string, convId: string): string {
  return `cm_read_${userId}_${convId}`;
}

export function getLocalLastRead(userId: string, convId: string): number {
  try {
    const raw = window.localStorage.getItem(localReadKey(userId, convId));
    const ts = raw ? Date.parse(raw) : NaN;
    return Number.isNaN(ts) ? 0 : ts;
  } catch {
    return 0;
  }
}

export function setLocalLastRead(userId: string, convId: string, iso: string): void {
  try {
    window.localStorage.setItem(localReadKey(userId, convId), iso);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function getEffectiveLastReadMs(
  conv: ConversationRow,
  userId: string,
  isAdmin: boolean
): number {
  const dbIso = isAdmin ? conv.admin_last_read_at : conv.member_last_read_at;
  const dbMs = dbIso ? Date.parse(dbIso) : NaN;
  const validDbMs = Number.isNaN(dbMs) ? 0 : dbMs;
  const localMs = getLocalLastRead(userId, conv.id);
  return Math.max(validDbMs, localMs);
}

export function countUnreadForConversation(
  conv: ConversationRow,
  messages: MessageRow[],
  currentUserId: string,
  isAdmin: boolean
): number {
  const lastReadMs = getEffectiveLastReadMs(conv, currentUserId, isAdmin);
  let count = 0;
  for (const m of messages) {
    if (m.author_id === currentUserId) continue;
    const msgMs = Date.parse(m.created_at);
    if (!Number.isNaN(msgMs) && msgMs > lastReadMs) {
      count++;
    }
  }
  return count;
}

/**
 * Sets `admin_last_read_at` (for admins) or `member_last_read_at` (for members) to `now`
 * on the conversation row, updates local read fallback, and notifies nav unread badges.
 */
export async function markConversationRead(
  conv: ConversationRow,
  currentUserId: string,
  isAdmin: boolean
): Promise<string> {
  const nowIso = new Date().toISOString();
  setLocalLastRead(currentUserId, conv.id, nowIso);
  if (isAdmin) {
    conv.admin_last_read_at = nowIso;
  } else {
    conv.member_last_read_at = nowIso;
  }

  window.dispatchEvent(new CustomEvent('cm:chat-read-updated'));

  if (supabase) {
    const patch = isAdmin
      ? { admin_last_read_at: nowIso }
      : { member_last_read_at: nowIso };
    await supabase.from('conversations').update(patch).eq('id', conv.id);
  }

  return nowIso;
}

/**
 * Computes total unread message count across relevant conversations for the nav badge.
 */
export async function fetchTotalUnreadCount(
  userId: string,
  isAdmin: boolean
): Promise<number> {
  if (!supabase) return 0;

  if (isAdmin) {
    const { data: convs, error: convErr } = await supabase
      .from('conversations')
      .select('*')
      .in('kind', ['dm', 'room']);

    if (convErr || !convs || convs.length === 0) return 0;

    const convIds = convs.map((c) => c.id);
    const { data: msgs, error: msgErr } = await supabase
      .from('messages')
      .select('id, conversation_id, author_id, created_at')
      .in('conversation_id', convIds)
      .neq('author_id', userId);

    if (msgErr || !msgs) return 0;

    const byConv = new Map<string, MessageRow[]>();
    for (const m of msgs as MessageRow[]) {
      const arr = byConv.get(m.conversation_id) ?? [];
      arr.push(m);
      byConv.set(m.conversation_id, arr);
    }

    let total = 0;
    for (const c of convs) {
      total += countUnreadForConversation(c, byConv.get(c.id) ?? [], userId, true);
    }
    return total;
  }

  // Approved member: unread messages in their own 'dm' thread
  const { data: convs, error: convErr } = await supabase
    .from('conversations')
    .select('*')
    .eq('kind', 'dm')
    .eq('member_id', userId)
    .limit(1);

  if (convErr || !convs || convs.length === 0) return 0;

  const dm = convs[0];
  const { data: msgs, error: msgErr } = await supabase
    .from('messages')
    .select('id, conversation_id, author_id, created_at')
    .eq('conversation_id', dm.id)
    .neq('author_id', userId);

  if (msgErr || !msgs) return 0;
  return countUnreadForConversation(dm, msgs as MessageRow[], userId, false);
}
