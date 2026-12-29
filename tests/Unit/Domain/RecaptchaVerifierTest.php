<?php

namespace HootDraft\Tests\Unit\Domain;

use HootDraft\Domain\Services\RecaptchaVerifier;
use PHPUnit\Framework\TestCase;
use Psr\Log\NullLogger;
use ReCaptcha\RequestMethod;
use ReCaptcha\RequestParameters;

class RecaptchaVerifierTest extends TestCase
{
  public function testALostAnswerIsAskedForAgain(): void
  {
    $google = new FakeGoogle(['', 'not json', '{"success": true}']);

    $this->assertSame([], $this->verifier($google)->Verify('response', '127.0.0.1'));
    $this->assertSame(3, $google->calls);
  }

  public function testAnAnswerThatKeepsFailingReportsItsCodeAfterThreeTries(): void
  {
    $google = new FakeGoogle(['', '', '', '{"success": true}']);

    $this->assertSame(['invalid-json'], $this->verifier($google)->Verify('response', null));
    $this->assertSame(3, $google->calls);
  }

  public function testAWrongResponseIsNeverAskedAgain(): void
  {
    $google = new FakeGoogle(['{"success": false, "error-codes": ["invalid-input-response"]}', '{"success": true}']);

    $this->assertSame(['invalid-input-response'], $this->verifier($google)->Verify('response', null));
    $this->assertSame(1, $google->calls);
  }

  private function verifier(FakeGoogle $google): RecaptchaVerifier
  {
    return new RecaptchaVerifier('secret', false, new NullLogger(), $google, 0);
  }
}

/** A stand-in for Google that gives each answer in turn and counts the calls */
class FakeGoogle implements RequestMethod
{
  public int $calls = 0;

  /** @param string[] $answers */
  public function __construct(private array $answers)
  {
  }

  public function submit(RequestParameters $params): string
  {
    return $this->answers[$this->calls++];
  }
}
