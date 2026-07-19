"use client";

import { useAccount, useChainId } from "wagmi";

const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum Mainnet",
  42161: "Arbitrum One",
  8453: "Base",
  137: "Polygon",
};

export default function WalletStatusCard() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();

  return (
    <div className="card">
      <div className="status-row">
        <span>Status</span>
        <span className={`badge ${isConnected ? "connected" : "disconnected"}`}>
          {isConnected ? "Connected" : "Disconnected"}
        </span>
      </div>
      <div className="status-row">
        <span>Address</span>
        <span>{address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "—"}</span>
      </div>
      <div className="status-row">
        <span>Network</span>
        <span>{isConnected ? CHAIN_NAMES[chainId] || `Chain ${chainId}` : "—"}</span>
      </div>
    </div>
  );
}
