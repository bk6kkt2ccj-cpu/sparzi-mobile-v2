import type { AgeBand, PrivacySettings, RegistrationPayload } from '../types/domain.ts';

export const MAX_POST_LENGTH = 500;
export const MAX_MESSAGE_LENGTH = 400;
export const MAX_BIO_LENGTH = 160;
export const MAX_NAME_LENGTH = 40;
export const MAX_HANDLE_LENGTH = 24;
export const MAX_TAGS = 4;

/**
 * Strips ASCII control characters and angle brackets for defense-in-depth plain-text rendering.
 */
export function sanitizeText(raw: string, maxLength = MAX_POST_LENGTH): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

export function normalizeHandle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, MAX_HANDLE_LENGTH);
}

export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const token of raw.split(/[\s,]+/)) {
    const clean = token.toLowerCase().replace(/^#+/, '').replace(/[^a-z0-9_]/g, '').slice(0, 18);
    if (clean.length >= 2 && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= MAX_TAGS) break;
    }
  }
  return out;
}

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function isMinorAgeBand(ageBand: AgeBand): boolean {
  return ageBand === 'under_13' || ageBand === 'teen_13_15' || ageBand === 'teen_16_17';
}

export function validateRegistration(input: RegistrationPayload): ValidationResult {
  const name = sanitizeText(input.displayName, MAX_NAME_LENGTH);
  if (name.length < 2) {
    return { valid: false, error: 'Please enter a fictional display name (at least 2 characters).' };
  }
  const handle = normalizeHandle(input.handle);
  if (handle.length < 3) {
    return { valid: false, error: 'Demo handle must be at least 3 letters, numbers, dots, or underscores.' };
  }
  if (input.ageBand === 'under_13') {
    return {
      valid: false,
      error: 'Sparzi requires accounts to be 13 or older. Under-13 registration is blocked for youth safety.',
    };
  }
  if (!input.acceptedSafetyPledge) {
    return { valid: false, error: 'Please confirm the safety and no-real-data pledge to continue.' };
  }
  return { valid: true };
}

export function validatePostBody(raw: string): ValidationResult {
  const clean = sanitizeText(raw, MAX_POST_LENGTH);
  if (clean.length < 2) {
    return { valid: false, error: 'Write at least a couple of characters before posting your spark.' };
  }
  if (raw.trim().length > MAX_POST_LENGTH) {
    return { valid: false, error: `Posts must stay within ${MAX_POST_LENGTH} characters.` };
  }
  return { valid: true };
}

export function validatePoll(question?: string, options?: string[]): ValidationResult {
  if (!question && (!options || options.length === 0)) return { valid: true };
  const cleanQ = sanitizeText(question ?? '', 120);
  const cleanOpts = (options ?? []).map((o) => sanitizeText(o, 48)).filter(Boolean);
  if (cleanQ.length < 4) {
    return { valid: false, error: 'Poll question needs at least 4 characters.' };
  }
  if (cleanOpts.length < 2) {
    return { valid: false, error: 'Add at least 2 poll options.' };
  }
  return { valid: true };
}

export function validateMessageBody(raw: string): ValidationResult {
  const clean = sanitizeText(raw, MAX_MESSAGE_LENGTH);
  if (!clean) {
    return { valid: false, error: 'Type a message before sending.' };
  }
  return { valid: true };
}

export function defaultSettingsForAgeBand(ageBand: Exclude<AgeBand, 'under_13'>): PrivacySettings {
  const minor = isMinorAgeBand(ageBand);
  return {
    privateProfile: true,
    dmPolicy: minor ? 'friends_only' : 'circles_and_friends',
    contentFilter: minor ? 'strict' : 'standard',
    restrictUnknownMentions: true,
    hideOnlineStatus: minor,
    screenTimeReminderMins: minor ? 45 : 60,
    reducedMotion: false,
    highContrastBoost: false,
    captionsAlwaysOn: true,
    youthSafetyMode: minor,
    audioMutedByDefault: true,
    autoBotReplies: true,
  };
}

/**
 * Blocks phone numbers, email addresses, and sensitive/unsafe keywords in DMs & comments.
 * Returns a user-facing error message if blocked, or null when safe.
 */
export function checkMessageSafety(raw: string): string | null {
  const text = String(raw || '').trim();
  if (!text) return null;
  if (/(?:\+?\d[\d\s().-]{7,}\d)/.test(text)) {
    return 'Safety Shield: Please do not share phone numbers in this demo.';
  }
  if (/\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i.test(text)) {
    return 'Safety Shield: Please do not share email addresses in this demo.';
  }
  if (/\b(hurt\s+myself|kill\s+myself|suicide|end\s+my\s+life|self[\s-]?harm)\b/i.test(text)) {
    return 'Safety Shield: You matter. Please talk to a trusted adult or call/text 988 (free, 24/7 crisis support).';
  }
  if (/\b(kill\s+yourself|kys)\b/i.test(text)) {
    return 'Safety Shield: Self-harm encouragement or threats violate our Community Guidelines and are strictly blocked.';
  }
  if (/\b(i(?:'?ll|\s+will|\s+am\s+going\s+to|\s+gonna)\s+(?:kill|hurt|shoot|stab|beat\s+up|find)\s+you|beat\s+you\s+up|i\s+know\s+where\s+you\s+live|come\s+find\s+you|swat\s+you|doxx?\s+you)\b/i.test(text)) {
    return 'Safety Shield: Threats, violence, or intimidation are strictly prohibited on Sparzi and were blocked.';
  }
  if (/\b(send\s+nudes|send\s+(?:me\s+)?(?:naked|sexy|explicit|private)\s+(?:pics?|photos?|videos?)|don'?t\s+tell\s+your\s+(?:parents?|mom|dad|guardian)|keep\s+this\s+a\s+secret|meet\s+me\s+alone|sextortion|what\s+school\s+do\s+you\s+go\s+to)\b/i.test(text)) {
    return 'Safety Shield: Blocked to protect users (especially 17 & under). Never share private photos, school info, or keep secrets from trusted adults.';
  }
  if (/\b(home\s+address|school\s+address|social\s+security|credit\s+card|ssn|password|passcode)\b/i.test(text)) {
    return 'Safety Shield: That message contains private or sensitive info and violates Sparzi safety rules.';
  }
  return null;
}

/**
 * Validates image URIs before rendering (blocks javascript:, data:image/svg+xml, etc.).
 */
export function safeImageUri(uri?: string | null): string | null {
  if (!uri || typeof uri !== 'string') return null;
  const trimmed = uri.trim();
  if (!trimmed) return null;
  if (/^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(trimmed)) return trimmed;
  if (/^blob:/i.test(trimmed)) return trimmed;
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  return null;
}

/**
 * Validates video URIs before rendering.
 */
export function safeVideoUri(uri?: string | null): string | null {
  if (!uri || typeof uri !== 'string') return null;
  const trimmed = uri.trim();
  if (!trimmed) return null;
  if (/^data:video\/(?:mp4|webm|ogg|quicktime|x-m4v);base64,/i.test(trimmed)) return trimmed;
  if (/^blob:/i.test(trimmed)) return trimmed;
  if (/^https:\/\//i.test(trimmed)) return trimmed;
  return null;
}

/**
 * Enforces dmPolicy and block list before opening or sending a direct message.
 */
export function canDmUser(
  settings: Pick<PrivacySettings, 'dmPolicy'>,
  blockedUserIds: readonly string[],
  friendIds: readonly string[],
  targetUserId: string,
  targetDisplayName?: string,
): { allowed: boolean; reason?: string } {
  if (blockedUserIds.includes(targetUserId)) {
    return { allowed: false, reason: 'Unblock this account first to send a message.' };
  }
  if (settings.dmPolicy === 'off') {
    return { allowed: false, reason: 'Direct messages are turned off in Settings & Privacy.' };
  }
  if (settings.dmPolicy === 'friends_only' && !friendIds.includes(targetUserId)) {
    const label = targetDisplayName ? `Add ${targetDisplayName}` : 'Add this member';
    return {
      allowed: false,
      reason: `DM Policy is set to Friends Only. ${label} as a friend first to message them.`,
    };
  }
  return { allowed: true };
}

/**
 * Computes WCAG 2.1 contrast ratio between two hex colors (#RRGGBB).
 */
export function contrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string): number => {
    const clean = hex.replace('#', '');
    const n = parseInt(clean, 16);
    const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const l1 = lum(hexA);
  const l2 = lum(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function formatDuration(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface AgeGateInput {
  birthYear: number;
  birthMonth: number;
  birthDay: number;
  nowMs?: number;
  lockUntilMs?: number | null;
  sawUnder13Attempt?: boolean;
  parentGuardianProvided?: boolean;
  parentPinValid?: boolean;
}

export interface AgeGateResult {
  allowed: boolean;
  lockDevice: boolean;
  reason?: string;
  lockReason?: 'under_13' | 'tamper';
  ageYears?: number;
  ageBand?: AgeBand;
  requireParentMonitoring?: boolean;
}

/**
 * Fail-closed 13+ age gate evaluator. Blocks under-13 signups, detects <13 -> 13+ tampering,
 * respects active cooldown locks, and enforces Parent/Guardian Monitoring for age 13.
 */
export function evaluateAgeGateFailSafe(input: AgeGateInput): AgeGateResult {
  const nowMs = Number.isFinite(input.nowMs) ? Number(input.nowMs) : Date.now();
  if (input.lockUntilMs && Number.isFinite(input.lockUntilMs) && input.lockUntilMs > nowMs) {
    return {
      allowed: false,
      lockDevice: false,
      reason: 'New account creation on this device is temporarily paused for youth safety (13+ fail-safe).',
    };
  }
  const yi = Number(input.birthYear);
  const mi = Number(input.birthMonth);
  const di = Number(input.birthDay);
  const now = new Date(nowMs);
  const curY = now.getFullYear();
  if (
    !Number.isInteger(yi) ||
    !Number.isInteger(mi) ||
    !Number.isInteger(di) ||
    yi < 1900 ||
    yi > curY ||
    mi < 1 ||
    mi > 12 ||
    di < 1 ||
    di > 31
  ) {
    return { allowed: false, lockDevice: false, reason: 'Enter a valid full birthday (Month, Day, and Year).' };
  }
  const dt = new Date(yi, mi - 1, di);
  if (dt.getFullYear() !== yi || dt.getMonth() !== mi - 1 || dt.getDate() !== di || dt.getTime() > nowMs) {
    return { allowed: false, lockDevice: false, reason: 'Enter a valid calendar birthday not in the future.' };
  }
  let ageYears = curY - yi;
  const mDiff = now.getMonth() + 1 - mi;
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < di)) ageYears -= 1;
  if (ageYears < 13) {
    return {
      allowed: false,
      lockDevice: true,
      lockReason: 'under_13',
      ageYears,
      reason: 'Sparzi requires accounts to be 13+. Account creation on this device is paused for 24 hours.',
    };
  }
  if (input.sawUnder13Attempt) {
    return {
      allowed: false,
      lockDevice: true,
      lockReason: 'tamper',
      ageYears,
      reason: 'Age verification fail-safe triggered after an earlier under-13 entry. Signup is paused for 24 hours.',
    };
  }
  const ageBand: AgeBand = ageYears <= 15 ? 'teen_13_15' : ageYears <= 17 ? 'teen_16_17' : 'adult_18_plus';
  const requireParentMonitoring = ageYears === 13;
  if (requireParentMonitoring && (!input.parentGuardianProvided || !input.parentPinValid)) {
    return {
      allowed: false,
      lockDevice: false,
      ageYears,
      ageBand,
      requireParentMonitoring: true,
      reason: 'Age 13 accounts require Parent / Guardian name/email and a 4-digit Parent Monitor PIN.',
    };
  }
  return { allowed: true, lockDevice: false, ageYears, ageBand, requireParentMonitoring };
}
