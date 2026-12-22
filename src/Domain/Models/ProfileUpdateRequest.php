<?php

namespace HootDraft\Domain\Models;

/** What a signed-in user submits to change their profile; `password` is their current one. */
final class ProfileUpdateRequest {
  public function __construct(
    public readonly string $emailAddress,
    public readonly string $name,
    public readonly string $password,
    public readonly string $newPassword,
    public readonly string $newConfirmedPassword,
  ) {
  }
}
