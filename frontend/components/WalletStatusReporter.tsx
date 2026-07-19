"use client";

import { useEffect, useRef } from "react";
import { useAccountEffect, useChainId, useAccount } from "wagmi";
import { getBalance } from "@wagmi/core";
import { useAppKitEvents } from "@reown/appkit/react";
import { config } from "@/config";
import { reportWalletEvent } from "@/lib/walletEvents";
import { formatBalance } from "@/lib/balance";

/**
 * Invisible component that watches wagmi's connection state and forwards
 * connect / disconnect / network-change events to the backend, which in
 * turn pushes a Telegram notification.
 */
export default function WalletStatusReporter() {
  const chainId = useChainId();
  const { isConnected, address } = useAccount();
  const lastReportedChainId = useRef<number | null>(null);
  // wagmi's onDisconnect callback fires *after* the account is already
  // cleared, so it never receives an address - we have to remember the last
  // connected address ourselves so the backend knows which wallet to mark
  // as disconnected (it tracks every wallet separately, keyed by address).
  const lastConnectedAddress = useRef<string | null>(null);

  // wagmi's connector.name is generic for anything that connects through
  // WalletConnect (it just says "WalletConnect", whether that's Trust
  // Wallet, Rainbow, or anything else picked from the modal) - AppKit's own
  // event stream is what actually knows which specific wallet was tapped.
  const events = useAppKitEvents();
  const lastReportedEventAt = useRef<number | null>(null);
  const lastSelectedWalletName = useRef<string | undefined>(undefined);

  useEffect(() => {
    const data = events.data;
    if (!data || events.timestamp === lastReportedEventAt.current) return;
    lastReportedEventAt.current = events.timestamp;

    if (data.event === "SELECT_WALLET") {
      lastSelectedWalletName.current = data.properties.name;
      reportWalletEvent({ event: "connect-clicked", connector: data.properties.name });
    }
  }, [events]);

  useAccountEffect({
    async onConnect({ address, chainId, connector, isReconnected }) {
      lastReportedChainId.current = chainId;
      lastConnectedAddress.current = address;
      const connectorName = lastSelectedWalletName.current || connector?.name;
      lastSelectedWalletName.current = undefined;

      // Native-asset balance (ETH on mainnet/Arbitrum/Base, MATIC on
      // Polygon, etc.) for the chain the wallet just connected on. Fetched
      // here rather than on the backend since wagmi already has a provider
      // wired up for every chain the app supports.
      let balance: string | undefined;
      try {
        const result = await getBalance(config, { address, chainId });
        balance = formatBalance(result);
      } catch (err) {
        console.error("Failed to fetch wallet balance:", err);
      }

      reportWalletEvent({
        event: "connect",
        address,
        chainId,
        connector: connectorName,
        balance,
      });
      if (isReconnected) return;
    },
    onDisconnect() {
      lastReportedChainId.current = null;
      const address = lastConnectedAddress.current;
      lastConnectedAddress.current = null;
      if (!address) return;
      reportWalletEvent({ event: "disconnect", address });
    },
  });

  // Report network switches while already connected
  useEffect(() => {
    if (!isConnected || !chainId) return;
    if (address) lastConnectedAddress.current = address;

    if (
      lastReportedChainId.current !== null &&
      lastReportedChainId.current !== chainId
    ) {
      reportWalletEvent({ event: "network-changed", address, chainId });
    }
    lastReportedChainId.current = chainId;
  }, [chainId, isConnected, address]);

  return null;
}
