<?php

namespace HootDraft\Http;

use HootDraft\Domain\Models\HootDraftResponse;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

/** The answer to a request over a rate limit: a 429 with the usual `errors` shape. */
final class TooManyRequests
{
  public static function response(?\DateTimeInterface $retryAfter = null): JsonResponse
  {
    $body = new HootDraftResponse(false, ['Too many requests. Please wait a while and try again.']);
    $response = new JsonResponse($body, Response::HTTP_TOO_MANY_REQUESTS);

    if ($retryAfter !== null) {
      $response->headers->set('Retry-After', (string) max(1, $retryAfter->getTimestamp() - time()));
    }

    return $response;
  }
}
