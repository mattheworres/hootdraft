<?php

namespace HootDraft\Tests\Functional;

use PHPUnit\Framework\Attributes\Group;

/**
 * The limits are small here. The counters live in the rate limiter cache, which is empty when each test starts.
 */
#[Group('database')]
class RateLimitTest extends CommishDraftTestCase
{
  private const LIMITS = [
    'RATE_LIMIT_LOGIN' => '2',
    'RATE_LIMIT_ACCOUNT' => '2',
    'RATE_LIMIT_INVITE' => '2',
    'RATE_LIMIT_DRAFT_PASSWORD' => '2',
    'RATE_LIMIT_DEPTH_CHART' => '2',
  ];

  private array $saved = [];

  protected static function domain(): string
  {
    return 'rate-limit-test.example';
  }

  protected function setUp(): void
  {
    foreach (self::LIMITS as $name => $limit) {
      $this->saved[$name] = $_SERVER[$name];
      $_SERVER[$name] = $_ENV[$name] = $limit;
      putenv("$name=$limit");
    }

    $this->keepKernelBetweenCalls = true;
    parent::setUp();
    static::getContainer()->get('cache.rate_limiter')->clear();
  }

  protected function tearDown(): void
  {
    static::getContainer()->get('cache.rate_limiter')->clear();
    parent::tearDown();

    foreach ($this->saved as $name => $value) {
      $_SERVER[$name] = $_ENV[$name] = $value;
      putenv("$name=$value");
    }
  }

  private function assertLimited($response): void
  {
    $this->assertSame(429, $response->getStatusCode(), $response->getContent());
    $this->assertSame(['success' => false, 'errors' => ['Too many requests. Please wait a while and try again.']], $this->json($response));
    $this->assertNotNull($response->headers->get('Retry-After'));
  }

  public function testWrongPasswordsAtLoginAreLimitedEvenForTheRightPasswordAfterwards(): void
  {
    $this->createUser('Alice');

    $this->assertSame(400, $this->logIn('Alice', 'wrong-one')->getStatusCode());
    $this->assertSame(400, $this->logIn('Alice', 'wrong-two')->getStatusCode());

    $this->assertLimited($this->logIn('Alice', 'wrong-three'));
    $this->assertLimited($this->logIn('Alice'));
  }

  public function testEachAccountRouteHasItsOwnLimit(): void
  {
    foreach ([1, 2] as $ignored) {
      $this->assertNotSame(429, $this->call('POST', '/lostPassword', ['_email' => 'nobody@' . static::domain()])->getStatusCode());
    }

    $this->assertLimited($this->call('POST', '/lostPassword', ['_email' => 'nobody@' . static::domain()]));
    $this->assertNotSame(429, $this->call('POST', '/resetPassword', [])->getStatusCode());
    $this->assertNotSame(429, $this->call('GET', '/checkResetKey?key=nope')->getStatusCode());
  }

  public function testInvitationsAreLimitedPerCommissioner(): void
  {
    $this->createUser('Alice');
    $this->createUser('Bob');
    $this->logInSuccessfully('Alice');

    $invite = ['email' => 'not-an-email', 'name' => 'Carol'];
    $statuses = array_map(fn () => $this->call('POST', '/commish/user/invite', $invite)->getStatusCode(), [1, 2]);
    $this->assertSame([400, 400], $statuses);
    $this->assertLimited($this->call('POST', '/commish/user/invite', $invite));

    $this->logInSuccessfully('Bob');
    $bobsFirst = $this->call('POST', '/commish/user/invite', $invite);
    $this->assertSame(400, $bobsFirst->getStatusCode());
  }

  public function testWrongDraftPasswordsAreLimited(): void
  {
    $alice = $this->createUser('Alice');
    $draft = $this->createDraft($alice, 'undrafted', 'secret');
    $this->createManager($draft, 'First', 1);
    $wrong = fn (string $password) => $this->call('GET', "/draft/$draft/managers", null, ['HTTP_X_PHPDRAFT_DRAFTPASSWORD' => $password]);

    $this->assertSame(400, $wrong('one')->getStatusCode());
    $this->assertSame(400, $wrong('two')->getStatusCode());

    $this->assertLimited($wrong('secret'));
    // Over the limit, a request without a password, another Draft, and the owner are not refused
    $this->assertSame(400, $this->call('GET', "/draft/$draft/managers")->getStatusCode());
    $other = $this->createDraft($alice, 'undrafted', 'other');
    $this->assertSame(400, $this->call('GET', "/draft/$other/managers", null, ['HTTP_X_PHPDRAFT_DRAFTPASSWORD' => 'one'])->getStatusCode());
    $this->logInSuccessfully('Alice');
    $this->assertSame(200, $wrong('one')->getStatusCode());
  }

  public function testDepthChartWritesAreLimited(): void
  {
    $this->assertNotSame(429, $this->call('PUT', '/draft/1/pick/1/depth_chart/1', [])->getStatusCode());
    $this->assertNotSame(429, $this->call('PUT', '/draft/1/pick/1/depth_chart/1', [])->getStatusCode());
    $this->assertLimited($this->call('PUT', '/draft/1/pick/1/depth_chart/1', []));
  }
}
