<?php
namespace HootDraft\Domain\Entities;

/**
 * Rows loaded from trade_assets also carry the `player_id` column, which is the ID of the Pick: $player holds the Pick itself.
 *
 * @property int $player_id
 */
#[\AllowDynamicProperties]
class TradeAsset {
  public function __toString() {
    return (string)$this->player->player_id;
  }

  /** @var int */
  public $tradeasset_id;

  /** @var int */
  public $trade_id;

  /** @var int */
  public $oldmanager_id;

  /** @var int */
  public $newmanager_id;

  /** @var Pick */
  public $player;

  /** @var Manager */
  public $oldmanager;

  /** @var Manager */
  public $newmanager;

  /** @var bool|int */
  public $was_drafted;
}
