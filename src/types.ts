export type RequestStatus = "Open" | "Paid" | "Cancelled" | "Expired";

export interface PaymentRequest {
  id: number;
  contract: string;
  payee: string;
  asset: string;
  amount: string;
  memo: string;
  status: RequestStatus;
  createdAt: number;
  expiresAt: number;
  lastLedger: number;
}

export type RequestEvent =
  | { type: "request:created"; requestId: number }
  | { type: "request:paid"; requestId: number; payer: string }
  | { type: "request:cancelled"; requestId: number };
