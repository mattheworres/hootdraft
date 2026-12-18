<?php

namespace HootDraft\Controller\Commish;

/** Which Pick of which Draft a request is about. */
final readonly class PickKey
{
  public function __construct(public int $draftId, public int $pickId)
  {
  }
}
