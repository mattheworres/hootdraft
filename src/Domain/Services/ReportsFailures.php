<?php
namespace HootDraft\Domain\Services;

use HootDraft\Domain\Models\HootDraftResponse;
use Psr\Log\LoggerInterface;

/** For services that turn a failure into the `errors` of a response. */
trait ReportsFailures {
  private LoggerInterface $logger;

  /** @param callable(HootDraftResponse): void $fill */
  private function respondWith(string $clientFallback, callable $fill, bool $prefixUserMessage = false): HootDraftResponse {
    $response = new HootDraftResponse();

    try {
      $fill($response);
      $response->success = true;
    } catch (\Exception $e) {
      $response = $this->failedResponse($e, $clientFallback, $prefixUserMessage);
    }

    return $response;
  }

  /** A failed response that holds only the client's message. */
  private function failedResponse(\Throwable $e, string $clientFallback, bool $prefixUserMessage = false): HootDraftResponse {
    return new HootDraftResponse(false, array($this->clientMessage($e, $clientFallback, $prefixUserMessage)));
  }

  /**
   * The message of a UserFacingException, or $clientFallback when the cause is not for the client to see: that cause
   * goes to the log. With $prefixUserMessage, a user-facing message reads "<$clientFallback without its period>: <message>".
   */
  private function clientMessage(\Throwable $e, string $clientFallback, bool $prefixUserMessage = false): string {
    if ($e instanceof UserFacingException) {
      return $prefixUserMessage ? rtrim($clientFallback, '.') . ': ' . $e->getMessage() : $e->getMessage();
    }

    $this->logger->error("$clientFallback " . $e->getMessage(), ['exception' => $e]);

    return $clientFallback;
  }
}
