<?php

namespace HootDraft\Tests\Unit\Http;

use HootDraft\Domain\Entities\Draft;
use HootDraft\Domain\Models\HootDraftResponse;
use HootDraft\Domain\Repositories\DraftRepository;
use HootDraft\Domain\Validators\DraftValidator;
use HootDraft\Domain\Validators\DraftViewAccess;
use HootDraft\Http\Check\CommishEditableDraftCheck;
use HootDraft\Http\Check\DraftInProgressCheck;
use HootDraft\Http\Check\DraftInProgressOrCompletedCheck;
use HootDraft\Http\Check\DraftInProgressOrCompletedTenMinutesCheck;
use HootDraft\Http\Check\DraftSettingUpOrInProgressCheck;
use HootDraft\Http\Check\DraftViewableCheck;
use HootDraft\Security\CurrentUser;
use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\RateLimiter\Storage\InMemoryStorage;

class DraftChecksTest extends TestCase
{
  private function request(): Request
  {
    return $this->forDraft(5);
  }

  public function testAliasesMatchTheNamesRoutesUse(): void
  {
    $this->assertSame('draftViewable', DraftViewableCheck::alias());
    $this->assertSame('draftSettingUpOrInProgress', DraftSettingUpOrInProgressCheck::alias());
    $this->assertSame('draftInProgress', DraftInProgressCheck::alias());
    $this->assertSame('draftInProgressOrCompleted', DraftInProgressOrCompletedCheck::alias());
    $this->assertSame('draftInProgressOrCompletedTenMinutes', DraftInProgressOrCompletedTenMinutesCheck::alias());
    $this->assertSame('commishEditableDraft', CommishEditableDraftCheck::alias());
  }

  public function testViewableCheck(): void
  {
    $sut = $this->viewableCheck([DraftViewAccess::Open, DraftViewAccess::NoPassword], 5);

    $this->assertNull($sut->check($this->request()));

    $response = $sut->check($this->request());
    $this->assertInstanceOf(Response::class, $response);
    $this->assertSame(400, $response->getStatusCode());
    $this->assertSame('[{"success":false,"errors":["Draft marked as private."]}]', $response->getContent());
  }

  /** @param list<DraftViewAccess> $answers What the validator answers, one per check */
  private function viewableCheck(array $answers, int $limit, ?RateLimiterFactory $limiter = null): DraftViewableCheck
  {
    $validator = $this->createStub(DraftValidator::class);
    $validator->method('DraftViewAccess')->willReturnOnConsecutiveCalls(...$answers);

    return new DraftViewableCheck($validator, $this->createStub(CurrentUser::class), $limiter ?? $this->wrongPasswordLimiter($limit));
  }

  /** @return list<int|null> The status of each of $count checks of Draft 5, null where the check passed */
  private function statuses(DraftViewableCheck $sut, int $count): array
  {
    return array_map(fn() => $sut->check($this->request())?->getStatusCode(), range(1, $count));
  }

  private function wrongPasswordLimiter(int $limit): RateLimiterFactory
  {
    return new RateLimiterFactory(['id' => 'draft_password', 'policy' => 'fixed_window', 'limit' => $limit, 'interval' => '15 minutes'], new InMemoryStorage());
  }

  private function forDraft(int $draftId): Request
  {
    return new Request([], [], ['draft_id' => (string) $draftId]);
  }

  public function testWrongPasswordsAreCountedAndTheRightOneIsRefusedOnceTheLimitIsUsed(): void
  {
    $sut = $this->viewableCheck([DraftViewAccess::WrongPassword, DraftViewAccess::WrongPassword, DraftViewAccess::RightPassword], 2);

    $this->assertSame([400, 400], $this->statuses($sut, 2));

    $limited = $sut->check($this->request());
    $this->assertInstanceOf(Response::class, $limited);
    $this->assertSame(429, $limited->getStatusCode());
    $this->assertSame('{"success":false,"errors":["Too many requests. Please wait a while and try again."]}', $limited->getContent());
    $this->assertTrue($limited->headers->has('Retry-After'));
  }

  public function testOverTheLimitOpenDraftsAndRequestsWithoutAPasswordAreNotRefused(): void
  {
    $sut = $this->viewableCheck([DraftViewAccess::WrongPassword, DraftViewAccess::Open, DraftViewAccess::NoPassword], 1);

    $this->assertSame([400, null, 400], $this->statuses($sut, 3));
  }

  public function testEachDraftHasItsOwnCount(): void
  {
    $sut = $this->viewableCheck([DraftViewAccess::WrongPassword, DraftViewAccess::RightPassword], 1);

    $this->assertSame(400, $sut->check($this->forDraft(5))->getStatusCode());

    $this->assertNull($sut->check($this->forDraft(6)));
  }

  /** @return iterable<string, array{class-string, string}> */
  public static function stateChecks(): iterable
  {
    yield 'setting up' => [DraftSettingUpOrInProgressCheck::class, 'IsDraftSettingUpOrInProgress'];
    yield 'in progress' => [DraftInProgressCheck::class, 'IsDraftInProgress'];
    yield 'in progress or completed' => [DraftInProgressOrCompletedCheck::class, 'IsDraftInProgressOrComplete'];
    yield 'ten minutes' => [DraftInProgressOrCompletedTenMinutesCheck::class, 'IsDraftInProgressOrCompletedInLessThanTen'];
  }

  #[\PHPUnit\Framework\Attributes\DataProvider('stateChecks')]
  public function testStateChecksPassOrWrapTheValidatorFailure(string $class, string $validatorMethod): void
  {
    $draft = new Draft();
    $repository = $this->createStub(DraftRepository::class);
    $repository->method('Load')->willReturn($draft);
    $validator = $this->createStub(DraftValidator::class);
    $validator->method($validatorMethod)->willReturnOnConsecutiveCalls(new HootDraftResponse(true), new HootDraftResponse(false, ['nope']));
    $sut = new $class($repository, $validator);

    $this->assertNull($sut->check($this->request()));

    $response = $sut->check($this->request());
    $this->assertSame(400, $response->getStatusCode());
    $this->assertSame('[{"success":false,"errors":["nope"]}]', $response->getContent());
  }

  public function testCommishEditableCheck(): void
  {
    $repository = $this->createStub(DraftRepository::class);
    $repository->method('Load')->willReturn(new Draft());
    $currentUser = $this->createStub(CurrentUser::class);
    $validator = $this->createStub(DraftValidator::class);
    $validator->method('IsDraftEditableForUser')->willReturnOnConsecutiveCalls(true, false);
    $sut = new CommishEditableDraftCheck($repository, $validator, $currentUser);

    $this->assertNull($sut->check($this->request()));

    $response = $sut->check($this->request());
    $this->assertInstanceOf(Response::class, $response);
    $this->assertSame(400, $response->getStatusCode());
    $this->assertSame('[{"success":false,"errors":["You do not have permission to this draft."]}]', $response->getContent());
  }
}
