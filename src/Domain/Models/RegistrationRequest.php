<?php

namespace HootDraft\Domain\Models;

/** What a visitor submits to register an account. */
final class RegistrationRequest {
  public function __construct(
    public readonly string $password,
    public readonly string $confirmPassword,
    public readonly string $emailAddress,
    public readonly string $name,
    public readonly string $recaptcha,
  ) {
  }
}
