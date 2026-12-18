<?php

namespace HootDraft\Domain\Models;

/** What a signed-in user submits to change their profile; `password` is their current one. */
final readonly class ProfileUpdateRequest {
  public function __construct(
    public string $emailAddress,
    public string $name,
    public string $password,
    public string $newPassword,
    public string $newConfirmedPassword,
  ) {
  }
}
