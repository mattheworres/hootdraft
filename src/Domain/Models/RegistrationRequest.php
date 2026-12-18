<?php

namespace HootDraft\Domain\Models;

/** What a visitor submits to register an account. */
final readonly class RegistrationRequest {
  public function __construct(
    public string $password,
    public string $confirmPassword,
    public string $emailAddress,
    public string $name,
    public string $recaptcha,
  ) {
  }
}
