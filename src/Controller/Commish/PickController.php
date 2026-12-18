<?php

namespace HootDraft\Controller\Commish;

use HootDraft\Domain\Entities\Draft;
use HootDraft\Domain\Entities\Pick;
use HootDraft\Domain\Models\HootDraftResponse;
use HootDraft\Domain\Repositories\DraftRepository;
use HootDraft\Domain\Repositories\PickRepository;
use HootDraft\Domain\Services\PickService;
use HootDraft\Domain\Validators\PickValidator;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

/** Role (ROLE_COMMISH) comes from security.yaml; ownership of the draft from the commishEditableDraft check. */
class PickController
{
  private const EDIT = ['commishEditableDraft', 'draftInProgress'];

  public function __construct(
    private DraftRepository $drafts,
    private PickRepository $picks,
    private PickService $service,
    private PickValidator $validator,
  ) {
  }

  #[Route('/commish/draft/{draft_id}/pick/current', name: 'commish_pick_get_current', methods: ['GET'], defaults: ['_checks' => self::EDIT])]
  public function getCurrent(string $draft_id): JsonResponse
  {
    $draft = $this->drafts->Load((int) $draft_id);

    $response = $this->service->GetCurrentPick($draft);

    return new JsonResponse($response, $response->responseType());
  }

  #[Route('/commish/draft/{draft_id}/pick/{pick_id}', name: 'commish_pick_add', methods: ['POST'], defaults: ['_checks' => self::EDIT])]
  public function add(Request $request, string $draft_id, string $pick_id): JsonResponse
  {
    return $this->savePick($request, new PickKey((int) $draft_id, (int) $pick_id), PickChange::Add);
  }

  /** Kept from 4.5: an update also saves through PickRepository::AddPick (PHP8Rewrite.md, "Kept 1:1"). */
  #[Route('/commish/draft/{draft_id}/pick/{pick_id}', name: 'commish_pick_update', methods: ['PUT'], defaults: ['_checks' => self::EDIT])]
  public function update(Request $request, string $draft_id, string $pick_id): JsonResponse
  {
    return $this->savePick($request, new PickKey((int) $draft_id, (int) $pick_id), PickChange::Update);
  }

  #[Route('/commish/draft/{draft_id}/picks/alreadyDrafted', name: 'commish_picks_already_drafted', methods: ['GET'], defaults: ['_checks' => self::EDIT])]
  public function alreadyDrafted(Request $request, string $draft_id): JsonResponse
  {
    $first_name = (string) $request->query->get('first_name');
    $last_name = (string) $request->query->get('last_name');

    $response = $this->service->AlreadyDrafted((int) $draft_id, $first_name, $last_name);

    return new JsonResponse($response, $response->responseType());
  }

  //This will also be used as the "Create" method to populate a list of valid rounds for the view to use
  #[Route('/commish/draft/{draft_id}/picks/lastFive', name: 'commish_picks_last_five', methods: ['GET'], defaults: ['_checks' => self::EDIT])]
  public function getLast5(string $draft_id): JsonResponse
  {
    $response = new HootDraftResponse();

    try {
      $draft = $this->drafts->Load((int) $draft_id);

      $response->draft_rounds = $draft->draft_rounds;
      $response->last_5_picks = $this->picks->LoadLastPicks((int) $draft_id, 5);
      $response->success = true;
    } catch (\Exception $e) {
      $response->success = false;
      $response->errors[] = "Unable to load last 5 picks.";
    }

    return new JsonResponse($response, $response->responseType());
  }

  #[Route('/commish/draft/{draft_id}/round/{draft_round}/picks', name: 'commish_picks_by_round', methods: ['GET'], defaults: ['_checks' => self::EDIT])]
  public function getByRound(string $draft_id, string $draft_round): JsonResponse
  {
    $draft = $this->drafts->Load((int) $draft_id);
    $round = (int) $draft_round;
    $response = new HootDraftResponse();

    try {
      $response->round = $round;
      $response->round_picks = $this->picks->LoadRoundPicks($draft, $round, false, true);
      $response->success = true;
    } catch (\Exception $e) {
      $response->success = false;
      $response->errors[] = "Unable to load round #$round's picks";
    }

    return new JsonResponse($response, $response->responseType());
  }

  /** The path add and update share: load the pick, put the commissioner's entry on it, validate it, then save it. */
  private function savePick(Request $request, PickKey $key, PickChange $change): JsonResponse
  {
    $draft = $this->drafts->Load($key->draftId);

    try {
      $pick = $this->picks->Load($key->pickId);

      $this->fillPick($request, $pick);
    } catch (\Exception $e) {
      $response = new HootDraftResponse(false, array());
      $response->errors[] = $change->loadError() . $key->pickId;

      return new JsonResponse($response, $response->responseType());
    }

    $validity = $this->validate($change, $draft, $pick);

    if (!$validity->success) {
      return new JsonResponse($validity, $validity->responseType());
    }

    $response = $this->store($change, $draft, $pick);

    return new JsonResponse($response, $response->responseType($change->successStatus()));
  }

  private function validate(PickChange $change, Draft $draft, Pick $pick): HootDraftResponse
  {
    return match ($change) {
      PickChange::Add => $this->validator->IsPickValidForAdd($draft, $pick),
      PickChange::Update => $this->validator->IsPickValidForUpdate($draft, $pick),
    };
  }

  private function store(PickChange $change, Draft $draft, Pick $pick): HootDraftResponse
  {
    return match ($change) {
      PickChange::Add => $this->service->AddPick($draft, $pick),
      PickChange::Update => $this->service->UpdatePick($draft, $pick),
    };
  }

  /** The player the commissioner entered goes onto the pick before it is validated. */
  private function fillPick(Request $request, Pick $pick): void
  {
    $pick->first_name = $request->request->get('first_name');
    $pick->last_name = $request->request->get('last_name');
    $pick->team = $request->request->get('team');
    $pick->position = $request->request->get('position');
  }
}
