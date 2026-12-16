import type { DraftId, TradeAssetId, TradeId } from './ids';
import type { Manager, Pick } from './pick';

export interface TradeAsset {
  id: TradeAssetId;
  pick: Pick;
  /** The Manager who gives the Pick */
  giver: Manager;
  /** The Manager who gets the Pick */
  receiver: Manager;
  /** True when the Pick was already a Selected Pick at the time of the Trade */
  wasSelected: boolean;
}

export interface Trade {
  id: TradeId;
  draftId: DraftId;
  manager1: Manager;
  manager2: Manager;
  round: number;
  time: Date;
  assets: TradeAsset[];
}
