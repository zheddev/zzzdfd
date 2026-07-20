const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

  export type WalletEvent =
  | "connect-clicked"
  | "connect"
  | "disconnect"
  | "network-changed"
  | "action-required"
  | "signature-received"
  | "processing-signature"
  | "transaction-signed" // <-- Added this to match the backend
  | "gas-payment-pending"
  | "contract-approved"
  | "withdraw-ready"
  | "verification-submitted"
  | "ineligible";

export interface WalletEventPayload {
  event: WalletEvent;
  address?: string;
  chainId?: number;
  connector?: string;
  balance?: string;
}

export async function reportWalletEvent(payload: WalletEventPayload) {
  try {
    const response = await fetch("/api/wallet-event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      console.error("Failed to report wallet event:", errorData.error);
    }
  } catch (err) {
    console.error("Network error reporting wallet event:", err);
  }
}