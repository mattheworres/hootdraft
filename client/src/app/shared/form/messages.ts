import type { PathKind, SchemaPath, SchemaPathRules } from '@angular/forms/signals';
import { email, maxLength, required } from '@angular/forms/signals';

/** The validation messages that more than one form shows, by the kind of the error. */
export const EMAIL_MESSAGES = {
  required: 'Email is missing',
  email: 'Email is invalid',
  maxLength: 'Email is too long',
};

export const PASSWORD_MESSAGES = {
  required: 'Password is missing',
  minLength: 'Password is too short - 8 characters minimum',
  maxLength: 'Password is too long',
};

/** The rules of an email field, with the kinds of EMAIL_MESSAGES. */
export function emailRules<TPathKind extends PathKind>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
): void {
  required(path);
  email(path);
  maxLength(path, 255);
}
