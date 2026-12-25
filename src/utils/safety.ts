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
  };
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
