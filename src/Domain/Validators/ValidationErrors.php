<?php

namespace HootDraft\Domain\Validators;

use HootDraft\Domain\Models\HootDraftResponse;

/** Collects the messages of one validation run; the run is valid while none were added. */
final class ValidationErrors {
  /** @var string[] */
  private array $messages = [];

  public function add(string $message): void {
    $this->messages[] = $message;
  }

  public function toResponse(): HootDraftResponse {
    return new HootDraftResponse($this->messages === [], $this->messages);
  }
}
