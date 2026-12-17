export type TenantId = string;

export type CurrencyCode = "USD" | "EUR";

/** Monetary amount stored in integer minor units (cents) to avoid floating-point drift. */
export type MoneyCents = number;

export type IsoDateString = string;

export interface DateRange {
  start: IsoDateString;
  end: IsoDateString;
}

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
