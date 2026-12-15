<?php

namespace HootDraft\Tests\Functional;

use HootDraft\Kernel;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;

/** A request that a TLS-ending proxy forwarded: the proxy's address is only believed when TRUSTED_PROXIES lists it */
class TrustedProxiesTest extends TestCase
{
  private ?string $saved = null;

  protected function setUp(): void
  {
    $this->saved = $_SERVER['TRUSTED_PROXIES'] ?? null;
  }

  protected function tearDown(): void
  {
    $_SERVER['TRUSTED_PROXIES'] = $_ENV['TRUSTED_PROXIES'] = $this->saved ?? '';
    // The proxy list is static: leave it as no test expects to find it
    Request::setTrustedProxies([], Request::HEADER_X_FORWARDED_FOR);
  }

  private function forwardedRequest(string $trustedProxies): Request
  {
    $_SERVER['TRUSTED_PROXIES'] = $_ENV['TRUSTED_PROXIES'] = $trustedProxies;
    $kernel = new Kernel('test', false);
    $kernel->boot();

    $request = Request::create('/', 'GET', [], [], [], [
      'REMOTE_ADDR' => '10.0.0.5',
      'HTTP_X_FORWARDED_FOR' => '203.0.113.9',
      'HTTP_X_FORWARDED_PROTO' => 'https',
    ]);
    $kernel->handle($request);
    $kernel->shutdown();

    return $request;
  }

  public function testAListedProxyShowsTheClientAndTheScheme(): void
  {
    $request = $this->forwardedRequest('10.0.0.5');

    $this->assertTrue($request->isSecure());
    $this->assertSame('203.0.113.9', $request->getClientIp());
  }

  public function testNoProxyIsTrustedByDefault(): void
  {
    $request = $this->forwardedRequest('');

    $this->assertFalse($request->isSecure());
    $this->assertSame('10.0.0.5', $request->getClientIp());
  }
}
