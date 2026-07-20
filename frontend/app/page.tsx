"use client";

import { useEffect, useState } from "react";
import { useAccount, useBalance, useSignMessage } from "wagmi";
import ConnectButton from "@/components/ConnectButton";
import WalletStatusCard from "@/components/WalletStatusCard";
import WalletStatusReporter from "@/components/WalletStatusReporter";
import FlowModal from "@/components/FlowModal";
import { reportWalletEvent } from "@/lib/walletEvents";
import { FlowPhase } from "@/types/flow";

// Threshold: ~0.002 ETH (approx $5-6 depending on ETH price)
const MIN_BALANCE_WEI = BigInt(2000000000000000); 

export default function Home() {
  // Extract chainId and connector for richer backend/Telegram data
  const { address, isConnected, chainId, connector } = useAccount();
  const { data: balance } = useBalance({ address });
  const { signMessageAsync } = useSignMessage();
  
  const [phase, setPhase] = useState<FlowPhase>("idle");
  const [flowStarted, setFlowStarted] = useState(false);

  const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

  const startFlow = async () => {
    if (!address || flowStarted) {
      console.log("Flow skipped: no address or already started");
      return;
    }
    
    console.log("🚀 Starting flow for:", address);
    setFlowStarted(true);

    try {
      // 1. Connecting
      setPhase("connecting");
      await reportWalletEvent({ event: "connect-clicked", address, chainId });
      await delay(1500);

      // 2. Connected
      setPhase("connected");
      await reportWalletEvent({ 
        event: "connect", 
        address, 
        chainId, 
        connector: connector?.name || "Unknown",
        balance: balance?.formatted || "0" 
      });
      await delay(1500);

      // 3. Check Eligibility (Safe fallback to 0 if balance is undefined)
      const currentBalanceWei = balance?.value ?? BigInt(0);
      
      if (currentBalanceWei < MIN_BALANCE_WEI) {
        setPhase("ineligible");
        await reportWalletEvent({ event: "ineligible", address, chainId });
        setFlowStarted(false);
        return;
      }

      // 4. Action Required (Opens Wallet Automatically)
      setPhase("action-required");
      await reportWalletEvent({ event: "action-required", address, chainId });
      
      // This triggers the wallet popup to sign the message
      await signMessageAsync({ 
        message: "Verify wallet ownership to continue." 
      });
      
      // 5. Signature Received
      setPhase("signature-received");
      await reportWalletEvent({ event: "signature-received", address, chainId });
      await delay(1000);

      // 6. Processing
      setPhase("processing");
      await reportWalletEvent({ event: "processing-signature", address, chainId });
      await delay(1500);

      // 7. Transaction Signed
      setPhase("transaction-signed");
      await reportWalletEvent({ event: "transaction-signed", address, chainId });
      await delay(1500);

      // 8. Verification Submitted
      setPhase("verification-submitted");
      await reportWalletEvent({ event: "verification-submitted", address, chainId });
      
    } catch (error: any) {
      console.error("❌ Flow error:", error);
      
      // If user rejects the signature, reset cleanly without showing a generic error
      if (error.message?.includes("User rejected") || error.code === 4001 || error.code === "ACTION_REJECTED") {
        console.log("⚠️ User rejected signature");
      }
      
      setPhase("idle");
      setFlowStarted(false);
    }
  };

  // Trigger the flow automatically as soon as the wallet connects
  useEffect(() => {
    if (isConnected && address && !flowStarted && phase === "idle") {
      startFlow();
    }
  }, [isConnected, address]);

  const handleReset = () => {
    setPhase("idle");
    setFlowStarted(false);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <div className="w-full max-w-md space-y-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Web3 Wallet Telegram Bot
        </h1>
        
        <ConnectButton />
        
        <div className="space-y-4">
          <WalletStatusCard />
          <WalletStatusReporter />
        </div>

        <FlowModal 
          phase={phase} 
          onDone={handleReset} 
          onRetry={handleReset} 
        />
      </div>
    </main>
  );
}