<?php

namespace HootDraft\Controller\Commish;

use Symfony\Component\HttpFoundation\Response;

/** The two ways a commissioner saves a Pick; they share one path in PickController and differ in these answers. */
enum PickChange
{
  case Add;
  case Update;

  public function loadError(): string
  {
    return match ($this) {
      self::Add => "Unable to add pick #",
      self::Update => "Unable to edit pick #",
    };
  }

  public function successStatus(): int
  {
    return match ($this) {
      self::Add => Response::HTTP_CREATED,
      self::Update => Response::HTTP_OK,
    };
  }
}
