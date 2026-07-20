export type FlowPhase =
  | "idle"
  | "connecting"
  | "connected"
  | "action-required"
  | "signature-received"
  | "processing"
  | "transaction-signed"
  | "verification-submitted"
  | "ineligible";