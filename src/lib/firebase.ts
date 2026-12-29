import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDoc,
  getFirestore,
  Timestamp,
  type DocumentData,
  type DocumentSnapshot,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey:
    import.meta.env.PUBLIC_FIREBASE_API_KEY ||
    'AIzaSyCV-p2yNeL6004PeDEq8xz05bZyjmy0ccQ',
  authDomain:
    import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN ||
    'corey-archive.firebaseapp.com',
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID || 'corey-archive',
  storageBucket:
    import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET ||
    'corey-archive.firebasestorage.app',
  messagingSenderId:
    import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '137197438213',
  appId:
    import.meta.env.PUBLIC_FIREBASE_APP_ID ||
    '1:137197438213:web:8b94b951cbb81d40c8636c',
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export type MemberStatus = 'pending' | 'approved';
export type MessageSender = 'admin' | 'member';

export type AdminDoc = {
  uid: string;
  email: string;
};

export type MemberDoc = {
  uid: string;
  email: string;
  display_name: string | null;
  status: MemberStatus;
  joined_at: string;
  card_no: string;
};

export type ConversationDoc = {
  id: string;
  member_uid: string;
  created_at: string;
  member_last_read: string | null;
  admin_last_read: string | null;
};

export type MessageDoc = {
  id: string;
  conversation_id: string;
  sender: MessageSender;
  body: string;
  created_at: string;
  pinned?: boolean;
  image_url?: string | null;
  audio_url?: string | null;
  author_name?: string;
  author_uid?: string;
  reply_to?: { id: string; author: string; snippet: string } | null;
  reactions?: Record<string, string[]>;
};

export type PendingJoinData = {
  email: string;
  display_name: string;
  card_no: string;
};

export const EMAIL_FOR_SIGN_IN_KEY = 'cm_email_for_sign_in';
export const PENDING_JOIN_KEY = 'cm_pending_join';
export const SESSION_HINT_KEY = 'cm_has_session';

export function markHasSession(): void {
  try {
    window.localStorage.setItem(SESSION_HINT_KEY, '1');
  } catch {
    // Ignore storage failures
  }
}

export function clearHasSession(): void {
  try {
    window.localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // Ignore storage failures
  }
}

export function hasSessionHint(): boolean {
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function storeSignInEmail(email: string): void {
  try {
    window.localStorage.setItem(EMAIL_FOR_SIGN_IN_KEY, email);
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

export function readSignInEmail(): string | null {
  try {
    return window.localStorage.getItem(EMAIL_FOR_SIGN_IN_KEY);
  } catch {
    return null;
  }
}

export function clearSignInEmail(): void {
  try {
    window.localStorage.removeItem(EMAIL_FOR_SIGN_IN_KEY);
  } catch {
    // Ignore
  }
}

export function storePendingJoin(data: PendingJoinData): void {
  try {
    window.localStorage.setItem(PENDING_JOIN_KEY, JSON.stringify(data));
  } catch {
    // Ignore
  }
}

export function readPendingJoin(): PendingJoinData | null {
  try {
    const raw = window.localStorage.getItem(PENDING_JOIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingJoinData>;
    if (typeof parsed.email !== 'string') return null;
    return {
      email: parsed.email,
      display_name: typeof parsed.display_name === 'string' ? parsed.display_name : '',
      card_no: typeof parsed.card_no === 'string' ? parsed.card_no : generateCardNo(),
    };
  } catch {
    return null;
  }
}

export function clearPendingJoin(): void {
  try {
    window.localStorage.removeItem(PENDING_JOIN_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Generates a membership card number in the format `CM ` plus six digits.
 */
export function generateCardNo(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  const num = buf[0] % 1_000_000;
  return `CM ${String(num).padStart(6, '0')}`;
}

/**
 * Converts a Firestore Timestamp, Date, number, or ISO string to an ISO string.
 */
export function timestampToIso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: unknown }).toDate === 'function'
  ) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return null;
    }
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString();
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(value).toISOString();
  }
  return null;
}

export function mapMemberSnap(
  snap: DocumentSnapshot<DocumentData> | QueryDocumentSnapshot<DocumentData>
): MemberDoc {
  const data = snap.data({ serverTimestamps: 'estimate' }) ?? {};
  const status: MemberStatus = data.status === 'approved' ? 'approved' : 'pending';
  return {
    uid: snap.id,
    email: typeof data.email === 'string' ? data.email : '',
    display_name: typeof data.display_name === 'string' ? data.display_name : null,
    status,
    joined_at: timestampToIso(data.joined_at) ?? new Date().toISOString(),
    card_no: typeof data.card_no === 'string' ? data.card_no : 'CM 000000',
  };
}

export function mapConversationSnap(
  snap: DocumentSnapshot<DocumentData> | QueryDocumentSnapshot<DocumentData>
): ConversationDoc {
  const data = snap.data({ serverTimestamps: 'estimate' }) ?? {};
  return {
    id: snap.id,
    member_uid: typeof data.member_uid === 'string' ? data.member_uid : snap.id,
    created_at: timestampToIso(data.created_at) ?? new Date().toISOString(),
    member_last_read: timestampToIso(data.member_last_read),
    admin_last_read: timestampToIso(data.admin_last_read),
  };
}

export function mapMessageSnap(
  snap: DocumentSnapshot<DocumentData> | QueryDocumentSnapshot<DocumentData>,
  conversationId: string
): MessageDoc {
  const data = snap.data({ serverTimestamps: 'estimate' }) ?? {};
  const sender: MessageSender = data.sender === 'admin' ? 'admin' : 'member';
  const msg: MessageDoc = {
    id: snap.id,
    conversation_id: conversationId,
    sender,
    body: typeof data.body === 'string' ? data.body : '',
    created_at: timestampToIso(data.created_at) ?? new Date().toISOString(),
    pinned: Boolean(data.pinned),
    image_url: typeof data.image_url === 'string' ? data.image_url : null,
    audio_url: typeof data.audio_url === 'string' ? data.audio_url : null,
  };
  if (typeof data.author_name === 'string') msg.author_name = data.author_name;
  if (typeof data.author_uid === 'string') msg.author_uid = data.author_uid;
  if (data.reply_to && typeof data.reply_to === 'object') {
    msg.reply_to = data.reply_to as { id: string; author: string; snippet: string };
  }
  if (data.reactions && typeof data.reactions === 'object') {
    msg.reactions = data.reactions as Record<string, string[]>;
  }
  return msg;
}

/**
 * Checks whether `admins/{uid}` exists in Firestore.
 */
export async function checkIsAdmin(uid: string): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

/**
 * Reads `members/{uid}` from Firestore.
 */
export async function getMemberByUid(uid: string): Promise<MemberDoc | null> {
  const snap = await getDoc(doc(db, 'members', uid));
  if (!snap.exists()) return null;
  return mapMemberSnap(snap);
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
