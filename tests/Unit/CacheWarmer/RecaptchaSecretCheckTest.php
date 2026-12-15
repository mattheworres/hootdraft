<?php

namespace HootDraft\Tests\Unit\CacheWarmer;

use HootDraft\CacheWarmer\RecaptchaSecretCheck;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

class RecaptchaSecretCheckTest extends TestCase
{
  /** @return iterable<string, array{string, string, int}> */
  public static function builds(): iterable
  {
    yield 'prod without a secret' => ['', 'prod', 1];
    yield 'prod with a secret' => ['key', 'prod', 0];
    yield 'dev without a secret' => ['', 'dev', 0];
  }

  #[DataProvider('builds')]
  public function testOnlyAProductionBuildWithoutASecretIsLoggedAsCritical(string $secret, string $environment, int $logged): void
  {
    $logger = $this->createMock(LoggerInterface::class);
    $logger->expects($this->exactly($logged))->method('critical')->with($this->stringContains('RECAPTCHA_SECRET'));

    $this->assertSame([], (new RecaptchaSecretCheck($secret, $environment, $logger))->warmUp('/tmp'));
  }

  public function testItRunsWhenTheFirstRequestBuildsTheContainer(): void
  {
    $this->assertFalse((new RecaptchaSecretCheck('', 'prod', $this->createStub(LoggerInterface::class)))->isOptional());
  }
}
