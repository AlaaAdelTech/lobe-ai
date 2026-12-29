import type { AuthAccount, AuthErrorCode } from './types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,32}$/;

export const MIN_PASSWORD_LENGTH = 8;

export function normalizeIdentifier(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateIdentifier(raw: string): AuthErrorCode | null {
  const normalized = normalizeIdentifier(raw);
  if (!normalized) return 'email_required';
  if (normalized.includes('@')) {
    return EMAIL_PATTERN.test(normalized) ? null : 'email_invalid';
  }
  return USERNAME_PATTERN.test(normalized) ? null : 'email_invalid';
}

export function validateEmailStrict(raw: string): AuthErrorCode | null {
  const normalized = normalizeIdentifier(raw);
  if (!normalized) return 'email_required';
  return EMAIL_PATTERN.test(normalized) ? null : 'email_invalid';
}

export function validatePassword(
  password: string,
  requireMinLength = true
): AuthErrorCode | null {
  if (!password) return 'password_required';
  if (requireMinLength && password.length < MIN_PASSWORD_LENGTH) {
    return 'password_too_short';
  }
  return null;
}

export function validateSignUpInput(params: {
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}): AuthErrorCode | null {
  const emailErr = validateEmailStrict(params.email);
  if (emailErr) return emailErr;
  const passErr = validatePassword(params.password, true);
  if (passErr) return passErr;
  if (params.password !== params.confirmPassword) return 'password_mismatch';
  if (!params.acceptedTerms) return 'terms_required';
  return null;
}

export function deriveDisplayNameFromIdentifier(identifier: string): string {
  const clean = identifier.trim();
  if (!clean) return '';
  const base = clean.includes('@') ? clean.split('@')[0] : clean;
  const words = base
    .replace(/[._-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return base;
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function findAccountByIdentifier(
  accounts: readonly AuthAccount[],
  identifier: string
): AuthAccount | undefined {
  const normalized = normalizeIdentifier(identifier);
  return accounts.find((acc) => normalizeIdentifier(acc.email) === normalized);
}

export function parseAuthQueryFlag(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.get('auth') === '1';
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateSaltHex(length = 16): string {
  const buffer = new Uint8Array(length);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(buffer);
    return bytesToHex(buffer);
  }
  for (let i = 0; i < buffer.length; i += 1) {
    buffer[i] = Math.floor(Math.random() * 256);
  }
  return bytesToHex(buffer);
}

/**
 * Derives a salted SHA-256 hex digest using Web Crypto so plaintext passwords
 * are never persisted in client storage.
 */
export async function hashPassword(password: string, saltHex: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${saltHex}:${password}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export async function verifyPasswordHash(
  password: string,
  saltHex: string,
  expectedHash: string
): Promise<boolean> {
  const actual = await hashPassword(password, saltHex);
  if (actual.length !== expectedHash.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i += 1) {
    diff |= actual.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return diff === 0;
}

export function mapFirebaseAuthErrorCode(errorCode?: string): AuthErrorCode {
  switch (errorCode) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'google_popup_closed';
    case 'auth/popup-blocked':
      return 'google_popup_blocked';
    case 'auth/unauthorized-domain':
      return 'google_unauthorized_domain';
    case 'auth/operation-not-allowed':
      return 'google_provider_disabled';
    default:
      return 'google_sign_in_failed';
  }
}
