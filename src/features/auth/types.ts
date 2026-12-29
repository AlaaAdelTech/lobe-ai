export type AuthScreen =
  | 'signin-email'
  | 'signin-password'
  | 'signup'
  | 'forgot-password';

export interface AuthAccount {
  id: string;
  email: string;
  displayName: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  displayName: string;
  signedInAt: string;
  provider?: 'local' | 'google';
  photoURL?: string | null;
}

export type AuthErrorCode =
  | 'email_required'
  | 'email_invalid'
  | 'terms_required'
  | 'password_required'
  | 'password_too_short'
  | 'password_mismatch'
  | 'account_exists'
  | 'account_not_found'
  | 'wrong_credentials'
  | 'google_popup_closed'
  | 'google_popup_blocked'
  | 'google_unauthorized_domain'
  | 'google_provider_disabled'
  | 'google_sign_in_failed';
