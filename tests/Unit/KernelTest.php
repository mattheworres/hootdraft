<?php

namespace HootDraft\Tests\Unit;

use HootDraft\Kernel;
use PHPUnit\Framework\TestCase;

class KernelTest extends TestCase
{
  public function testAProductionKernelWithAnEmptySecretDoesNotBoot(): void
  {
    $this->expectExceptionMessage('APP_SECRET is empty');

    $this->bootProductionWithSecret('');
  }

  public function testAProductionKernelWithNoSecretDoesNotBoot(): void
  {
    $this->expectExceptionMessage('APP_SECRET is empty');

    $this->bootProductionWithSecret(null);
  }

  private function bootProductionWithSecret(?string $value): void
  {
    $secret = $_SERVER['APP_SECRET'] ?? null;

    if ($value === null) {
      unset($_SERVER['APP_SECRET']);
    } else {
      $_SERVER['APP_SECRET'] = $value;
    }

    try {
      (new Kernel('prod', false))->boot();
    } finally {
      if ($secret === null) {
        unset($_SERVER['APP_SECRET']);
      } else {
        $_SERVER['APP_SECRET'] = $secret;
      }
    }
  }
}
