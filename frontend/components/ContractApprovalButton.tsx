// frontend/components/ContractApprovalButton.tsx
"use client";

import { useState } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";
import { reportWalletEvent } from "@/lib/walletEvents";

const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3" as const;

const CONTRACT_ABI = [
  {
    name: "approve",
    type: "function",
    stateMutability: "payable",
    inputs: [],
    outputs: [],
  },
  {
    name: "checkApproval",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "user", type: "address" }],
    outputs: [{ type: "bool" }],
  },
] as const;

// ... rest of your component code remains the same
export default function ContractApprovalButton() {
  const { address, isConnected } = useAccount();
  const [step, setStep] = useState<"idle" | "pending" | "mining" | "done">("idle");

  const { writeContractAsync, data: hash } = useWriteContract();
  const { isSuccess: txConfirmed } = useWaitForTransactionReceipt({ hash });

  const handleApprove = async () => {
    if (!address) return;
    setStep("pending");

    try {
      // Step 1: Notify backend — "action required"
      await reportWalletEvent({ event: "action-required", address });

      // Step 2: Trigger the payable approve tx (gas fee included)
      const txHash = await writeContractAsync({
        address: CONTRACT_ADDRESS,
        abi: CONTRACT_ABI,
        functionName: "approve",
        value: parseEther("0.001"), // ← SET YOUR GAS FEE AMOUNT HERE
      });

      // Step 3: Signature received
      setStep("mining");
      await reportWalletEvent({ event: "signature-received", address });
      await reportWalletEvent({ event: "processing-signature", address });

      // Step 4: Wait for on-chain confirmation
      // (useWaitForTransactionReceipt watches this automatically)
    } catch (err) {
      console.error("Approval failed:", err);
      setStep("idle");
    }
  };

  // When tx confirms on-chain
  if (txConfirmed && step === "mining") {
    setStep("done");
    reportWalletEvent({ event: "contract-approved", address });
    reportWalletEvent({ event: "withdraw-ready", address });
  }

  if (!isConnected) return null;
  if (step === "done") return <div className="badge connected">✅ Auto-withdraw enabled</div>;

  return (
    <button
      onClick={handleApprove}
      disabled={step !== "idle"}
      className="approve-btn"
    >
      {step === "idle" && "Pay Gas Fee & Approve Contract"}
      {step === "pending" && "Opening wallet…"}
      {step === "mining" && "Confirming on-chain…"}
    </button>
  );
}