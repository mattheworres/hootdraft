<?php

namespace HootDraft\Http\Check;

use HootDraft\Domain\Models\HootDraftResponse;
use HootDraft\Domain\Validators\DraftValidator;
use HootDraft\Domain\Validators\DraftViewAccess;
use HootDraft\Http\ClientAddress;
use HootDraft\Http\TooManyRequests;
use HootDraft\Security\CurrentUser;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

/**
 * The draft is public, or the viewer owns it / is an admin, or sent the right draft password header.
 * Wrong passwords are counted for each client address and Draft. Over the limit, every password for that Draft is
 * refused, the right one too, so a guess can't tell which one was right.
 */
class DraftViewableCheck extends DraftCheck
{
  public function __construct(
    private DraftValidator $validator,
    private CurrentUser $currentUser,
    private RateLimiterFactoryInterface $draftPasswordLimiter,
  ) {
  }

  public static function alias(): string
  {
    return 'draftViewable';
  }

  public function check(Request $request): ?Response
  {
    return match ($this->validator->DraftViewAccess($this->draftId($request), $request, $this->currentUser->get())) {
      DraftViewAccess::Open => null,
      DraftViewAccess::NoPassword => $this->private(),
      DraftViewAccess::RightPassword => $this->passwordAttempt($request, true),
      DraftViewAccess::WrongPassword => $this->passwordAttempt($request, false),
    };
  }

  private function passwordAttempt(Request $request, bool $right): ?Response
  {
    $limiter = $this->draftPasswordLimiter->create(ClientAddress::of($request) . '|' . $this->draftId($request));

    // Asking for nothing never refuses, but the answer says how many attempts are left
    $standing = $limiter->consume(0);

    if ($standing->getRemainingTokens() < 1) {
      return TooManyRequests::response($standing->getRetryAfter());
    }

    if ($right) {
      return null;
    }

    $limiter->consume();

    return $this->private();
  }

  private function private(): Response
  {
    return $this->failure(new HootDraftResponse(false, array("Draft marked as private.")));
  }
}
