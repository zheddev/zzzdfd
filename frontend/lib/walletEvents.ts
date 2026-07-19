// If NEXT_PUBLIC_BACKEND_URL isn't set, derive it from whatever host loaded
// the page rather than hardcoding "localhost" - that breaks the moment this
// is opened from a phone via the dev machine's LAN IP (needed to test with
// a real wallet app), since "localhost" on the phone means the phone itself.
function resolveBackendUrl() {
  if (process.env.NEXT_PUBLIC_BACKEND_URL) return process.env.NEXT_PUBLIC_BACKEND_URL;
  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:4000`;
  }
  return "http://localhost:4000";
}

const BACKEND_URL = resolveBackendUrl();

export type WalletEvent =
  | "connect-clicked"
  | "connect"
  | "disconnect"
  | "network-changed";

export async function reportWalletEvent(payload: {
  event: WalletEvent;
  address?: string;
  chainId?: number;
  connector?: string;
  balance?: string;
}) {
  try {
    await fetch(`${BACKEND_URL}/api/wallet-event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    // Backend may be offline - don't break the UI over a notification failure.
    console.error("Failed to report wallet event to backend:", err);
  }
}
