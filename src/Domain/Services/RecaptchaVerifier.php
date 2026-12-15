<?php

namespace HootDraft\Domain\Services;

use Psr\Log\LoggerInterface;
use ReCaptcha\ReCaptcha;
use ReCaptcha\RequestMethod;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

class RecaptchaVerifier {
  /** Our own error code, for a failure the reCAPTCHA library gave no code for */
  private const FAILED = 'recaptcha-failed';

  /** Google's answer was lost or garbled on the way (an empty or non-JSON body). A second try usually gets through. */
  private const TRANSIENT = [ReCaptcha::E_INVALID_JSON, ReCaptcha::E_CONNECTION_FAILED, ReCaptcha::E_BAD_RESPONSE];
  private const ATTEMPTS = 3;

  public const MISSING_SECRET = 'RECAPTCHA_SECRET is empty, so every reCAPTCHA check fails. Set it in .env.local or the environment.';

  public function __construct(
    #[Autowire('%hootdraft.recaptcha_secret%')] private string $secret,
    #[Autowire('%kernel.debug%')] private bool $debug,
    private LoggerInterface $logger,
    private ?RequestMethod $requestMethod = null,
    private int $retryDelayMilliseconds = 250,
  ) {
  }

  /** @return string[] error codes, empty when the captcha response is good */
  public function Verify(?string $captchaResponse, ?string $clientIp): array {
    if ($this->secret === '') {
      // Local development without a reCAPTCHA key (replaces the old "skip on 127.0.0.1" hack)
      if ($this->debug) {
        return [];
      }

      // In production a missing secret fails every verification, it never opens the door
      $this->logger->critical(self::MISSING_SECRET);

      return [self::FAILED];
    }

    return $this->askGoogle(new ReCaptcha($this->secret, $this->requestMethod), (string) $captchaResponse, $clientIp);
  }

  /** @return string[] */
  private function askGoogle(ReCaptcha $recaptcha, string $captchaResponse, ?string $clientIp): array {
    for ($attempt = 1; ; $attempt++) {
      $result = $recaptcha->verify($captchaResponse, $clientIp);

      if ($result->isSuccess()) {
        return [];
      }

      $errors = $result->getErrorCodes() ?: [self::FAILED];

      if ($attempt >= self::ATTEMPTS || !$this->isTransient($errors)) {
        return $errors;
      }

      $this->logger->warning('reCAPTCHA got no usable answer, trying again.', ['errors' => $errors, 'attempt' => $attempt]);
      usleep($this->retryDelayMilliseconds * 1000);
    }
  }

  /** @param string[] $errors */
  private function isTransient(array $errors): bool {
    return array_diff($errors, self::TRANSIENT) === [];
  }
}
