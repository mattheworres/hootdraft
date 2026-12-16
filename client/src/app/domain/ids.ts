declare const idOf: unique symbol;

/**
 * The ID of one kind of row. Each kind is its own type, so a Manager's ID cannot go where a Draft's ID belongs.
 * At run time it is the plain number of the API.
 */
type Id<Kind extends string> = number & { readonly [idOf]: Kind };

export type DraftId = Id<'Draft'>;
export type ManagerId = Id<'Manager'>;
export type PickId = Id<'Pick'>;
export type ProPlayerId = Id<'ProPlayer'>;
export type TradeAssetId = Id<'TradeAsset'>;
export type TradeId = Id<'Trade'>;
export type UserId = Id<'User'>;
export type DepthChartPositionId = Id<'DepthChartPosition'>;

/** The ID in a route parameter, such as `:draft_id`. */
export const draftIdFrom = (value: string | number): DraftId => Number(value) as DraftId;
