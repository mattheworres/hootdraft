<?php

namespace HootDraft\EventListener;

use HootDraft\Http\ClientAddress;
use HootDraft\Http\RateLimit;
use HootDraft\Http\TooManyRequests;
use HootDraft\Security\CurrentUser;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpKernel\Event\ControllerEvent;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;

/**
 * Counts each request to a route whose `_rate_limit` default names a RateLimit, and answers
 * 429 once the client is over it. Runs before the route checks, after the firewall, so a signed-in user is known.
 *
 *   #[Route('/register', defaults: ['_rate_limit' => RateLimit::Account->value])]
 */
#[AsEventListener(event: 'kernel.controller', priority: 10)]
class RateLimitListener
{
  public function __construct(
    private RateLimiterFactoryInterface $accountLimiter,
    private RateLimiterFactoryInterface $inviteLimiter,
    private RateLimiterFactoryInterface $depthChartLimiter,
    private CurrentUser $currentUser,
  ) {
  }

  public function __invoke(ControllerEvent $event): void
  {
    // The error page of a failed request is a sub-request that carries the same attributes: count the request once
    if (!$event->isMainRequest()) {
      return;
    }

    $request = $event->getRequest();
    $name = $request->attributes->get('_rate_limit');

    if ($name === null) {
      return;
    }

    [$factory, $key] = match (RateLimit::from($name)) {
      // Each route has its own counter: asking for a reset email must not use up the checks of a reset key
      RateLimit::Account => [$this->accountLimiter, $request->attributes->get('_route') . '|' . ClientAddress::of($request)],
      RateLimit::Invite => [$this->inviteLimiter, 'user-' . ($this->currentUser->get()?->getId() ?? ClientAddress::of($request))],
      RateLimit::DepthChart => [$this->depthChartLimiter, ClientAddress::of($request)],
    };

    $limit = $factory->create($key)->consume();

    if (!$limit->isAccepted()) {
      $response = TooManyRequests::response($limit->getRetryAfter());
      $event->setController(static fn() => $response);
      // The route checks after this would still run, and could throw
      $event->stopPropagation();
    }
  }
}
