<?php

namespace HootDraft\Tests\Support;

/** The kind of exception a repository throws when the database fails: its text must never reach the client. */
final class DatabaseFailure
{
  public const MESSAGE = 'SQLSTATE[HY000]: General error';

  public static function exception(): \Exception
  {
    return new \Exception(self::MESSAGE);
  }
}
