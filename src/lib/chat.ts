import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  db,
  mapConversationSnap,
  mapMessageSnap,
  type ConversationDoc,
  type MessageDoc,
} from './firebase';

const AVATAR_PALETTE = [
  '#1E2A22',
  '#B08A4F',
  '#2F4035',
  '#6B6257',
  '#866637',
  '#3A4B40',
  '#564E44',
];

export const ADMIN_AVATAR_COLOUR = {
  bg: '#B08A4F',
  fg: '#14110E',
} as const;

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
 * Derives a stable palette background and accessible foreground colour from a member ID hash.
 */
export function getMemberAvatarColour(memberId: string | null | undefined): {
  bg: string;
  fg: string;
} {
  const seed = (memberId ?? '').trim() || 'member';
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const bg = AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
  const rgb = parseHexRgb(bg);
  if (!rgb) return { bg, fg: '#F4EFE6' };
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

export function formatSnippet(msg: MessageDoc | null | undefined): string {
  if (!msg) return 'No messages yet';
  const prefix = msg.sender === 'admin' ? 'Corey: ' : '';
  const body = (msg.body ?? '').replace(/\s+/g, ' ').trim();
  if (body) {
    const full = prefix + body;
    return full.length > 56 ? `${full.slice(0, 55)}…` : full;
  }
  if (msg.image_url) return `${prefix}Image`;
  if (msg.audio_url) return `${prefix}Voice note`;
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

export function countUnreadForConversation(
  convId: string,
  messages: Pick<MessageDoc, 'sender' | 'created_at'>[],
  currentUserId: string,
  isAdmin: boolean,
  remoteLastReadIso?: string | null
): number {
  const localMs = getLocalLastRead(currentUserId, convId);
  const remoteMs = remoteLastReadIso ? Date.parse(remoteLastReadIso) : NaN;
  const lastReadMs = Math.max(localMs, Number.isNaN(remoteMs) ? 0 : remoteMs);
  const incomingSender = isAdmin ? 'member' : 'admin';
  let count = 0;
  for (const m of messages) {
    if (m.sender !== incomingSender) continue;
    const msgMs = Date.parse(m.created_at);
    if (!Number.isNaN(msgMs) && msgMs > lastReadMs) {
      count++;
    }
  }
  return count;
}

/**
 * Records the read watermark in localStorage and Firestore (`member_last_read` or `admin_last_read`),
 * and notifies nav unread badges.
 */
export function markConversationRead(
  convId: string,
  currentUserId: string,
  isAdmin: boolean
): string {
  const nowIso = new Date().toISOString();
  setLocalLastRead(currentUserId, convId, nowIso);
  window.dispatchEvent(new CustomEvent('cm:chat-read-updated'));

  const field = isAdmin ? 'admin_last_read' : 'member_last_read';
  void setDoc(
    doc(db, 'conversations', convId),
    { [field]: serverTimestamp() },
    { merge: true }
  ).catch(() => {
    // Ignore if conversation doc doesn't exist yet or rules disallow update
  });

  return nowIso;
}

/**
 * Computes total unread message count across relevant conversations for the nav badge.
 */
export async function fetchTotalUnreadCount(
  userId: string,
  isAdmin: boolean
): Promise<number> {
  try {
    if (isAdmin) {
      const convSnaps = await getDocs(collection(db, 'conversations'));
      if (convSnaps.empty) return 0;

      const convs: ConversationDoc[] = convSnaps.docs.map((d) => mapConversationSnap(d));
      const counts = await Promise.all(
        convs.map(async (conv) => {
          const msgSnaps = await getDocs(collection(db, 'conversations', conv.id, 'messages'));
          const msgs = msgSnaps.docs.map((m) => mapMessageSnap(m, conv.id));
          return countUnreadForConversation(conv.id, msgs, userId, true, conv.admin_last_read);
        })
      );
      return counts.reduce((sum, n) => sum + n, 0);
    }

    // Approved member: unread admin messages in conversations/{uid}
    const convSnap = await getDoc(doc(db, 'conversations', userId));
    if (!convSnap.exists()) return 0;
    const conv = mapConversationSnap(convSnap);
    const msgSnaps = await getDocs(collection(db, 'conversations', userId, 'messages'));
    const msgs = msgSnaps.docs.map((m) => mapMessageSnap(m, userId));
    return countUnreadForConversation(conv.id, msgs, userId, false, conv.member_last_read);
  } catch {
    return 0;
  }
}
