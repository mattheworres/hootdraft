<?php
namespace HootDraft\Domain\Repositories;

use HootDraft\Domain\Entities\Draft;

class DraftDataRepository {
  private const DATA_FILE = __DIR__ . '/../../../resources/draft-data.php';

  /** What each way of naming a league (the Draft's sport or its general name) stands for in the data file. */
  private const LEAGUES = [
    'nhl' => 'nhl', 'hockey' => 'nhl',
    'nfl' => 'nfl', 'football' => 'nfl', 'nfle' => 'nfle',
    'mlb' => 'mlb', 'baseball' => 'mlb',
    'nba' => 'nba', 'basketball' => 'nba',
    's15' => 's15',
  ];

  private array $data;

  public function __construct() {
    $this->data = require self::DATA_FILE;
  }

  public function GetPositionColors() {
    return $this->data['position_colors'];
  }

  public function GetLeagues() {
    return $this->data['leagues'];
  }

  public function GetStyles() {
    return $this->data['styles'];
  }

  public function GetStatuses() {
    return array(
      Draft::STATUS_SETTING_UP => "Setting Up",
      Draft::STATUS_IN_PROGRESS => "In Progress",
      Draft::STATUS_COMPLETE => "Completed"
    );
  }

  public function GetTeams($pro_league) {
    return $this->data['teams'][$this->TeamsKey($pro_league)] ?? null;
  }

  public function GetHistoricalTeams($pro_league) {
    $key = $this->TeamsKey($pro_league);
    $teams = $this->data['teams'][$key] ?? null;

    return $teams === null ? null : array_merge($teams, $this->data['historical_teams'][$key] ?? []);
  }

  public function GetPositions($pro_league) {
    return $this->data['positions'][$this->LeagueKey($pro_league)] ?? null;
  }

  /** The extended NFL leagues play for the same teams as the standard one. */
  private function TeamsKey($pro_league): string {
    $key = $this->LeagueKey($pro_league);

    return $key === 'nfle' ? 'nfl' : $key;
  }

  private function LeagueKey($pro_league): string {
    return self::LEAGUES[strtolower((string) $pro_league)] ?? '';
  }
}
