import type { UserId } from './ids';

export interface SessionUser {
  name: string;
  isAdmin: boolean;
}

export interface Commissioner {
  id: UserId;
  name: string;
}

export interface UserProfile {
  id: UserId;
  email: string;
  name: string;
}

/** A user as an Admin sees them. */
export interface User {
  id: UserId;
  name: string;
  email: string;
  enabled: boolean;
  emailVerified: boolean;
  roles: string[];
  creationTime: Date;
}

/** What a profile update did to the login session. */
export type ProfileUpdate = 'saved' | 'passwordChanged' | 'emailChanged';

export interface ProfileChange {
  email: string;
  name: string;
  password: string;
  /** Empty keeps the password. */
  newPassword: string;
}

/**
 * Whether `current` is a new address. The server compares addresses without regard to case. An empty value is not an
 * address: nothing is saved before the profile loads, and the viewer has cleared the field.
 */
export function isNewEmail(saved: string, current: string): boolean {
  return saved !== '' && current !== '' && saved.toLowerCase() !== current.toLowerCase();
}

export interface Credentials {
  email: string;
  password: string;
}

/** An account's email and the key of an emailed link: an Email Verification Key or a Reset Key. */
export interface EmailedKey {
  email: string;
  key: string;
}

/** The route values of an emailed link. A missing value becomes `''`. */
export function emailedKey(email: string | undefined, key: string | undefined): EmailedKey {
  return { email: email ?? '', key: key ?? '' };
}

/** What the Commissioner Registration form sends. */
export interface NewAccount {
  email: string;
  name: string;
  password: string;
  recaptcha: string;
}

export interface Invitation {
  email: string;
  name: string;
  message: string;
}
