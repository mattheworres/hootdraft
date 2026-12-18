import type { PathKind, SchemaPath, SchemaPathRules } from '@angular/forms/signals';
import { email, maxLength, minLength, required, validate } from '@angular/forms/signals';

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

/** The messages of `optionalPasswordRules`. */
export const NEW_PASSWORD_MESSAGES = {
  minLength: 'New password is too short - 8 characters minimum',
  maxLength: 'New password is too long',
};

export const NEW_CONFIRM_MESSAGES = { match: 'New passwords do not match.' };

export const NAME_MESSAGES = {
  required: 'Name is missing',
  maxLength: 'Name is too long',
};

export const CONFIRM_MESSAGES = {
  required: 'You must confirm your password',
  match: 'Passwords do not match.',
};

/** The rules of an email field, with the kinds of EMAIL_MESSAGES. */
export function emailRules<TPathKind extends PathKind>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
): void {
  required(path);
  email(path);
  maxLength(path, 255);
}

/** The rules of a password field, with the kinds of PASSWORD_MESSAGES. */
export function passwordRules<TPathKind extends PathKind>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
): void {
  required(path);
  minLength(path, 8);
  maxLength(path, 255);
}

/**
 * The rules of a name field, with the kinds of NAME_MESSAGES. A name of spaces only is missing too: the form sends
 * it trimmed. required() also marks the input as required.
 */
export function nameRules<TPathKind extends PathKind>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
): void {
  required(path);
  validate(path, ({ value }) => (value().trim() ? null : { kind: 'required' }));
  maxLength(path, 255);
}

/**
 * The rules of a field that must equal the password field, with the kind `match`. An empty pair is equal. The length
 * limit only renders `maxlength`, as in the AngularJS client: a longer value can't be typed, and a mismatch shows first.
 */
export function matchRules<TPathKind extends PathKind>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
  password: SchemaPath<string, SchemaPathRules.Supported, PathKind>,
): void {
  validate(path, ({ value, valueOf }) =>
    value() === valueOf(password) ? null : { kind: 'match' },
  );
  maxLength(path, 255);
}

/** The rules of a confirm field, with the kinds of CONFIRM_MESSAGES. It must match the password field. */
export function confirmPasswordRules<TPathKind extends PathKind>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
  password: SchemaPath<string, SchemaPathRules.Supported, PathKind>,
): void {
  required(path);
  matchRules(path, password);
}

/** The rules of a password field that may stay empty, with the kinds of NEW_PASSWORD_MESSAGES. */
export function optionalPasswordRules<TPathKind extends PathKind>(
  path: SchemaPath<string, SchemaPathRules.Supported, TPathKind>,
): void {
  minLength(path, 8);
  maxLength(path, 255);
}
