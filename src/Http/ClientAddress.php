<?php

namespace HootDraft\Http;

use Symfony\Component\HttpFoundation\Request;

/** The client's address as the rate limits count it. */
final class ClientAddress
{
  public static function of(Request $request): string
  {
    return $request->getClientIp() ?? 'unknown';
  }
}
