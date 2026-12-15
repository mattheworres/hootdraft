<?php
namespace HootDraft\Domain\Validators;

/** Why a viewer may see a Draft, or why not. */
enum DraftViewAccess {
  /** The Draft has no Draft Password, or the viewer owns it or is an Admin */
  case Open;
  case RightPassword;
  case WrongPassword;
  case NoPassword;
}
