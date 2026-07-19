"use client";

import { AppKitButton } from "@reown/appkit/react";

// The "connect-clicked" notification (which wallet was picked from the
// modal) is reported from WalletStatusReporter via AppKit's SELECT_WALLET
// event instead of a click handler here - that fires with the actual wallet
// name, whereas a click on this button alone only means the modal opened.
export default function ConnectButton() {
  return <AppKitButton />;
}
