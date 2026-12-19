/** An instrument as stored in MongoDB (`instruments`). One document per instrument and venue: 2,000 x 25 = 50,000 rows. */
export interface Instrument {
  /** Row id: `<isin>:<venue>`. */
  _id: string;
  isin: string;
  issuer: string;
  type: InstrumentType;
  venue: string;
  /** Mid price the simulator starts its random walk from. */
  basePrice: number;
}

export type InstrumentType = 'GOVT' | 'CORP' | 'ETF';

/** One quote update. Redis channel `ticks` carries arrays of these; the last one per ISIN is kept in `last:<isin>`. */
export interface Tick {
  isin: string;
  venue: string;
  bid: number;
  ask: number;
  last: number;
  bidSize: number;
  askSize: number;
  ts: number;
}

/** A delta frame sent on `/ws/ticks` every 50 ms: only rows that changed, the latest tick per row. */
export interface TickFrame {
  seq: number;
  ts: number;
  /** Ticks the gateway received since the previous frame (before conflation). */
  received: number;
  ticks: Tick[];
}

export type Side = 'BUY' | 'SELL';
export type OrderStatus = 'NEW' | 'FILLED';

export interface NewOrder {
  isin: string;
  side: Side;
  qty: number;
  price: number;
}

/** An order as stored in MongoDB (`orders`) and pushed on `/ws/orders`. */
export interface Order extends NewOrder {
  _id: string;
  status: OrderStatus;
  ts: number;
}

/** Message on `/ws/orders`. */
export interface OrderEvent {
  type: 'order';
  order: Order;
}

export const rowId = (t: { isin: string; venue: string }): string => `${t.isin}:${t.venue}`;

/** Runtime configuration the browser apps load from `config.json` (written by deploy.sh in the cloud). */
export interface AppConfig {
  gatewayUrl: string;
  /** Module Federation manifest (mf-manifest.json) of the order ticket, relative to the shell's base URL or absolute. */
  orderTicketEntry?: string;
}
