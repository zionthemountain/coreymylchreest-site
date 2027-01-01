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
  type MemberDoc,
  type MessageDoc,
} from './firebase';

const AVATAR_PALETTE = [
  '#172B21',
  '#781720',
  '#B5472E',
  '#213B2E',
  '#866637',
  '#4E1017',
  '#3A4B40',
];

export const ADMIN_DISPLAY_NAME = 'Corey Mylchreest';

export const ADMIN_AVATAR_COLOUR = {
  bg: '#D6AD66',
  fg: '#0D110F',
} as const;

export const REACTION_EMOJIS = ['❤️', '👏', '✨', '🎬', '🎭'] as const;

export interface ClubRoomMeta {
  id: string;
  label: string;
  subtitle: string;
  readOnlyForMembers: boolean;
}

export const CLUB_ROOMS: ClubRoomMeta[] = [
  {
    id: 'announcements',
    label: 'Announcements',
    subtitle: 'Official archive dispatches & pinned notes',
    readOnlyForMembers: true,
  },
  {
    id: 'salon',
    label: 'The Salon',
    subtitle: 'Open conversation for approved members',
    readOnlyForMembers: false,
  },
  {
    id: 'stage-screen',
    label: 'Stage & Screen',
    subtitle: 'Theatre, filmography & performance chat',
    readOnlyForMembers: false,
  },
];

export interface ReplyPreview {
  id: string;
  author: string;
  snippet: string;
}

export interface RoomMessageDoc extends MessageDoc {
  author_name?: string;
  author_uid?: string;
  reply_to?: ReplyPreview | null;
  reactions?: Record<string, string[]>;
}

/**
 * Local Preview Mode demo member & seeded messages (never touches Firestore).
 */
export const DEMO_MEMBER: MemberDoc = {
  uid: 'demo-member-local',
  email: 'preview@coreymylchreestofficial.com',
  display_name: 'Archive Guest',
  status: 'approved',
  joined_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 18).toISOString(),
  card_no: 'CM 482913',
};

const now = Date.now();
const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

export const DEMO_ROOM_MESSAGES: Record<string, RoomMessageDoc[]> = {
  announcements: [
    {
      id: 'demo-ann-1',
      conversation_id: 'announcements',
      sender: 'admin',
      author_name: ADMIN_DISPLAY_NAME,
      author_uid: 'admin-desk',
      body: 'Welcome to the redesigned Members’ Room and Live Salon. Your membership card number appears faintly behind each room to protect member privacy.',
      created_at: minsAgo(240),
      pinned: true,
      reactions: { '✨': ['demo-a', 'demo-b'], '❤️': ['demo-c'] },
    },
    {
      id: 'demo-ann-2',
      conversation_id: 'announcements',
      sender: 'admin',
      author_name: ADMIN_DISPLAY_NAME,
      author_uid: 'admin-desk',
      body: 'Screening note: Our weekend watch-along thread for Queen Charlotte (Episodes 1–3) is open in #Stage & Screen.',
      created_at: minsAgo(90),
      reactions: { '🎬': ['demo-a', 'demo-d'], '👏': ['demo-b'] },
    },
  ],
  salon: [
    {
      id: 'demo-sal-1',
      conversation_id: 'salon',
      sender: 'member',
      author_name: 'Clara Vance',
      author_uid: 'demo-clara',
      body: 'The velvet crimson and botanical green palette in this new salon feels like sitting inside Wyndham’s Theatre right before curtain.',
      created_at: minsAgo(75),
      reactions: { '🎭': ['demo-julian'], '❤️': ['demo-clara'] },
    },
    {
      id: 'demo-sal-2',
      conversation_id: 'salon',
      sender: 'member',
      author_name: 'Julian Mercer',
      author_uid: 'demo-julian',
      body: 'Agreed! And clicking any portrait in the Gallery lightbox makes the London daylight sittings look incredible.',
      created_at: minsAgo(48),
      reply_to: {
        id: 'demo-sal-1',
        author: 'Clara Vance',
        snippet: 'The velvet crimson and botanical green palette in this new salon...',
      },
      reactions: { '✨': ['demo-clara'] },
    },
  ],
  'stage-screen': [
    {
      id: 'demo-ss-1',
      conversation_id: 'stage-screen',
      sender: 'member',
      author_name: 'Amara Cole',
      author_uid: 'demo-amara',
      body: 'Rewatching My Oxford Year this week — the quiet pacing in the cloister scenes reminds me so much of the restraint he brought to King George III.',
      created_at: minsAgo(62),
      reactions: { '🎬': ['demo-clara', 'demo-julian'], '❤️': ['demo-amara'] },
    },
    {
      id: 'demo-ss-2',
      conversation_id: 'stage-screen',
      sender: 'admin',
      author_name: ADMIN_DISPLAY_NAME,
      author_uid: 'admin-desk',
      body: 'Pinned question for the circle: Which scene shows the sharpest contrast between his RADA stage training and screen naturalism?',
      created_at: minsAgo(25),
      pinned: true,
      reactions: { '👏': ['demo-amara'] },
    },
  ],
};

export const DEMO_DM_MESSAGES: RoomMessageDoc[] = [
  {
    id: 'demo-dm-1',
    conversation_id: DEMO_MEMBER.uid,
    sender: 'admin',
    author_name: ADMIN_DISPLAY_NAME,
    author_uid: 'admin-desk',
    body: 'Welcome to your private Direct Line with the archive moderation team. Note that this demo stays purely in your browser and never sends messages to a live database.',
    created_at: minsAgo(35),
    pinned: true,
  },
];

/**
 * Basic client-side safety filter for group rooms (protects member privacy).
 */
export function checkMessageSafety(text: string): { ok: boolean; reason?: string } {
  const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
  if (emailPattern.test(text)) {
    return {
      ok: false,
      reason: 'For privacy, please do not post email addresses in group chat rooms.',
    };
  }
  const phonePattern = /(?:\+?\d[\s\-().]*){8,}/;
  if (phonePattern.test(text)) {
    return {
      ok: false,
      reason: 'For privacy, please do not share phone numbers in group chat rooms.',
    };
  }
  const scamPattern = /\b(telegram|whatsapp|dm me on|crypto|bitcoin|wire money|gift ?card)\b/i;
  if (scamPattern.test(text)) {
    return {
      ok: false,
      reason: 'This message was held by the safety filter. Off-platform solicitation is not allowed.',
    };
  }
  return { ok: true };
}

/**
 * Generates a subtle SVG data-URL tile containing the member's card number watermark.
 */
export function buildWatermarkDataUrl(cardNo: string): string {
  const safe = (cardNo || 'CM 000000').replace(/[^A-Za-z0-9 \-]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="140"><text x="20" y="80" transform="rotate(-22 120 70)" fill="#D6AD66" font-family="sans-serif" font-size="14" letter-spacing="3">${safe}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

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
  if (!rgb) return { bg, fg: '#F5EFE4' };
  const luma = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return {
    bg,
    fg: luma > 0.54 ? '#0D110F' : '#F5EFE4',
  };
}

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

export function formatMessageTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const nowDate = new Date();
  const sameDay =
    d.getFullYear() === nowDate.getFullYear() &&
    d.getMonth() === nowDate.getMonth() &&
    d.getDate() === nowDate.getDate();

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
  const prefix = msg.sender === 'admin' ? `${ADMIN_DISPLAY_NAME}: ` : '';
  const body = (msg.body ?? '').replace(/\s+/g, ' ').trim();
  if (body) {
    const full = prefix + body;
    return full.length > 56 ? `${full.slice(0, 55)}…` : full;
  }
  if (msg.image_data || msg.image_url) return `${prefix}Image`;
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
    // Ignore storage failures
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
    // Ignore if conversation doc doesn't exist yet
  });

  return nowIso;
}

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
