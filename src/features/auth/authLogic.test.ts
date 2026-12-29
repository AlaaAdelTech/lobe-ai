import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveDisplayNameFromIdentifier,
  findAccountByIdentifier,
  generateSaltHex,
  hashPassword,
  mapFirebaseAuthErrorCode,
  normalizeIdentifier,
  parseAuthQueryFlag,
  validateEmailStrict,
  validateIdentifier,
  validatePassword,
  validateSignUpInput,
  verifyPasswordHash,
} from './authLogic';
import type { AuthAccount } from './types';

test('identifier validation accepts valid emails and usernames and rejects bad input', () => {
  assert.equal(normalizeIdentifier('  Alaa@Axoz.Local '), 'alaa@axoz.local');
  assert.equal(validateIdentifier(''), 'email_required');
  assert.equal(validateIdentifier('not-valid email'), 'email_invalid');
  assert.equal(validateIdentifier('alaa@axoz.local'), null);
  assert.equal(validateIdentifier('alaa_adel'), null);
  assert.equal(validateIdentifier('ab'), 'email_invalid');
  assert.equal(validateEmailStrict('alaa_adel'), 'email_invalid');
  assert.equal(validateEmailStrict('alaa@axoz.local'), null);
});

test('password and signup validation enforce length, matching, and terms acceptance', () => {
  assert.equal(validatePassword(''), 'password_required');
  assert.equal(validatePassword('short'), 'password_too_short');
  assert.equal(validatePassword('short', false), null);
  assert.equal(validatePassword('strongpass1'), null);

  assert.equal(
    validateSignUpInput({
      email: 'alaa@axoz.local',
      password: 'password123',
      confirmPassword: 'password124',
      acceptedTerms: true,
    }),
    'password_mismatch'
  );
  assert.equal(
    validateSignUpInput({
      email: 'alaa@axoz.local',
      password: 'password123',
      confirmPassword: 'password123',
      acceptedTerms: false,
    }),
    'terms_required'
  );
  assert.equal(
    validateSignUpInput({
      email: 'alaa@axoz.local',
      password: 'password123',
      confirmPassword: 'password123',
      acceptedTerms: true,
    }),
    null
  );
});

test('deriveDisplayNameFromIdentifier converts emails cleanly into readable names', () => {
  assert.equal(deriveDisplayNameFromIdentifier('alaa.adel@axoz.local'), 'Alaa Adel');
  assert.equal(deriveDisplayNameFromIdentifier('studio_lead'), 'Studio Lead');
});

test('salted SHA-256 hashing verifies correct passwords and rejects wrong ones', async () => {
  const saltA = generateSaltHex(16);
  const saltB = generateSaltHex(16);
  assert.notEqual(saltA, saltB);

  const hash = await hashPassword('MySecretPass99', saltA);
  assert.equal(await verifyPasswordHash('MySecretPass99', saltA, hash), true);
  assert.equal(await verifyPasswordHash('WrongPassword', saltA, hash), false);
  assert.equal(await verifyPasswordHash('MySecretPass99', saltB, hash), false);
});

test('findAccountByIdentifier performs case-insensitive lookup and parseAuthQueryFlag works', () => {
  const accounts: AuthAccount[] = [
    {
      id: 'acct-1',
      email: 'alaa@axoz.local',
      displayName: 'Alaa',
      passwordSalt: 'abc',
      passwordHash: 'def',
      createdAt: '2026-12-29T00:00:00.000Z',
    },
  ];
  assert.equal(findAccountByIdentifier(accounts, ' ALAA@AXOZ.LOCAL ')?.id, 'acct-1');
  assert.equal(findAccountByIdentifier(accounts, 'other@axoz.local'), undefined);
  assert.equal(parseAuthQueryFlag('?auth=1'), true);
  assert.equal(parseAuthQueryFlag('?onboarding=1'), false);
});

test('mapFirebaseAuthErrorCode maps known Google Sign-In errors and falls back safely', () => {
  assert.equal(mapFirebaseAuthErrorCode('auth/popup-closed-by-user'), 'google_popup_closed');
  assert.equal(mapFirebaseAuthErrorCode('auth/cancelled-popup-request'), 'google_popup_closed');
  assert.equal(mapFirebaseAuthErrorCode('auth/popup-blocked'), 'google_popup_blocked');
  assert.equal(mapFirebaseAuthErrorCode('auth/unauthorized-domain'), 'google_unauthorized_domain');
  assert.equal(mapFirebaseAuthErrorCode('auth/operation-not-allowed'), 'google_provider_disabled');
  assert.equal(mapFirebaseAuthErrorCode('auth/network-request-failed'), 'google_sign_in_failed');
  assert.equal(mapFirebaseAuthErrorCode(undefined), 'google_sign_in_failed');
});
