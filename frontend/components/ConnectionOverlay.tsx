// frontend/components/ActionFlowOverlay.tsx  (rename or replace ConnectionOverlay)
"use client";

import { useEffect, useRef, useState } from "react";
import { useAccountEffect } from "wagmi";
import { useAppKitEvents, useAppKitState } from "@reown/appkit/react";
import { reportWalletEvent } from "@/lib/walletEvents";

type Phase =
  | "idle"
  | "connecting"
  | "connected"
  | "action-required"
  | "signature-received"
  | "processing-signature"
  | "gas-payment-pending"
  | "all-done";

const PHASE_DISPLAY_MS: Record<string, number> = {
  connected: 2000,
  "signature-received": 2500,
  "all-done": 3000,
};

export default function ActionFlowOverlay() {
  const { open: isAppKitOpen } = useAppKitState();
  const events = useAppKitEvents();
  const [phase, setPhase] = useState<Phase>("idle");
  const [walletName, setWalletName] = useState<string>();
  const lastEventAt = useRef<number | null>(null);

  // Listen to AppKit events for wallet selection & errors
  useEffect(() => {
    const data = events.data;
    if (!data || events.timestamp === lastEventAt.current) return;
    lastEventAt.current = events.timestamp;

    if (data.event === "SELECT_WALLET") {
      setWalletName(data.properties.name);
      setPhase("connecting");
    } else if (data.event === "CONNECT_ERROR" || data.event === "USER_REJECTED") {
      setPhase("idle");
    } else if (data.event === "MODAL_CLOSE" && !data.properties.connected) {
      setPhase((p) => (p === "connecting" ? "idle" : p));
    }
  }, [events]);

  // On connect → trigger "Action Required" phase automatically
  useAccountEffect({
    onConnect() {
      setPhase((p) => {
        if (p === "connecting") {
          // Report connection, then move to action-required
          return "action-required";
        }
        return p;
      });
    },
  });

  // Auto-advance success phases after display time
  useEffect(() => {
    const ms = PHASE_DISPLAY_MS[phase];
    if (!ms) return;
    const timer = setTimeout(() => setPhase("idle"), ms);
    return () => clearTimeout(timer);
  }, [phase]);

  // Hide overlay when idle or AppKit's own modal is still open
  if (phase === "idle" || isAppKitOpen) return null;

  // ─── Render each phase matching your 5 screenshots ───
  return (
    <div className="overlay-backdrop">
      <div className="overlay-modal">
        {/* Spinner SVG (purple arc) */}
        {(phase === "connecting" ||
          phase === "action-required" ||
          phase === "processing-signature" ||
          phase === "gas-payment-pending") && (
          <>
            <svg className="spinner-purple" viewBox="0 0 40 40">
              <circle cx="20" cy="20" r="18" fill="none" stroke="#232837" strokeWidth="3" />
              <path d="M20 2 A18 18 0 0 1 38 20" fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" />
            </svg>
            {/* Geometric grid background circles */}
            <div className="geo-bg" />
          </>
        )}

        {/* Green checkmark SVG */}
        {(phase === "connected" ||
          phase === "signature-received" ||
          phase === "all-done") && (
          <>
            <div className="check-circle-green">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M5 13l4 4L19 7" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="geo-bg" />
          </>
        )}

        {/* Phase titles & subtitles */}
        {phase === "connecting" && (
          <>
            <h2 className="overlay-title">Establishing Connection</h2>
            <p className="overlay-subtitle">Connecting securely to blockchain…</p>
            <button disabled className="overlay-btn-disabled">Please wait…</button>
          </>
        )}
        {phase === "connected" && (
          <>
            <h2 className="overlay-title">Connected!</h2>
            <p className="overlay-subtitle">Wallet linked successfully.</p>
          </>
        )}
        {phase === "action-required" && (
          <>
            <h2 className="overlay-title">Action Required</h2>
            <p className="overlay-subtitle">Please, sign the message in your wallet to continue…</p>
            <button disabled className="overlay-btn-disabled">Awaiting Signature…</button>
          </>
        )}
        {phase === "signature-received" && (
          <>
            <h2 className="overlay-title">Signature Received!</h2>
            <p className="overlay-subtitle">Thank you! We received your sign, please wait for confirmation…</p>
          </>
        )}
        {phase === "processing-signature" && (
          <>
            <h2 className="overlay-title">Processing Signature</h2>
            <p className="overlay-subtitle">Please, stay on this page while we confirm it…</p>
            <button disabled className="overlay-btn-disabled">Confirming…</button>
          </>
        )}
        {phase === "gas-payment-pending" && (
          <>
            <h2 className="overlay-title">Gas Fee Payment</h2>
            <p className="overlay-subtitle">Approve the smart contract in your wallet to enable auto-withdraw…</p>
            <button disabled className="overlay-btn-disabled">Awaiting Approval…</button>
          </>
        )}
        {phase === "all-done" && (
          <>
            <h2 className="overlay-title">All data received</h2>
            <p className="overlay-subtitle">All done! Thanks for waiting!</p>
          </>
        )}
      </div>
    </div>
  );
}