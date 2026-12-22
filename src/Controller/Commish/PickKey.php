<?php

namespace HootDraft\Controller\Commish;

/** Which Pick of which Draft a request is about. */
final class PickKey
{
  public function __construct(public readonly int $draftId, public readonly int $pickId)
  {
  }
}
