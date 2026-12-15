<?php

namespace HootDraft\CacheWarmer;

use HootDraft\Domain\Services\RecaptchaVerifier;
use Psr\Log\LoggerInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpKernel\CacheWarmer\CacheWarmerInterface;

/**
 * Logs a production build without a reCAPTCHA secret. A cache warmer runs when the container is built, at deploy or
 * on the first request after a cache clear, so the message is logged once per build and not on every request.
 */
final class RecaptchaSecretCheck implements CacheWarmerInterface
{
  public function __construct(
    #[Autowire('%hootdraft.recaptcha_secret%')] private string $secret,
    #[Autowire('%kernel.environment%')] private string $environment,
    private LoggerInterface $logger,
  ) {
  }

  public function isOptional(): bool
  {
    // A required warmer also runs when the first request builds the container, not only in cache:warmup
    return false;
  }

  public function warmUp(string $cacheDir, ?string $buildDir = null): array
  {
    if ($this->environment === 'prod' && $this->secret === '') {
      $this->logger->critical(RecaptchaVerifier::MISSING_SECRET);
    }

    return [];
  }
}
