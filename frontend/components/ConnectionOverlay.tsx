"use client";

import { useEffect, useRef, useState } from "react";
import { useAccountEffect } from "wagmi";
import { useAppKitEvents, useAppKitState } from "@reown/appkit/react";

type Phase = "idle" | "connecting" | "connected";

const CONNECTED_DISPLAY_MS = 2000;

/**
 * Custom "Connecting… / Connected" overlay shown after AppKit's own modal
 * closes, so the tail end of the connect flow matches this app's dark
 * theme instead of AppKit's default branding. Hidden while AppKit's modal
 * is still open (wallet list / QR code / deep-link waiting screen) to
 * avoid two modals stacked on top of each other.
 */
export default function ConnectionOverlay() {
  const { open: isAppKitOpen } = useAppKitState();
  const events = useAppKitEvents();

  const [phase, setPhase] = useState<Phase>("idle");
  const [walletName, setWalletName] = useState<string | undefined>();
  const lastEventAt = useRef<number | null>(null);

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
      // User closed AppKit's modal without finishing - don't get stuck
      // showing "Connecting…" forever.
      setPhase((p) => (p === "connecting" ? "idle" : p));
    }
  }, [events]);

  useAccountEffect({
    onConnect() {
      // Guard on phase rather than firing unconditionally - this callback
      // also fires on silent reconnects (page reload with a previously
      // connected wallet), which shouldn't pop a "connected" overlay.
      setPhase((p) => (p === "connecting" ? "connected" : p));
    },
  });

  useEffect(() => {
    if (phase !== "connected") return;
    const timer = setTimeout(() => setPhase("idle"), CONNECTED_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  if (phase === "idle" || isAppKitOpen) return null;

  return (
    <div className="overlay-backdrop">
      <div className="overlay-modal">
        {phase === "connecting" && (
          <>
            <div className="spinner" />
            <p className="overlay-title">
              Connecting{walletName ? ` to ${walletName}` : ""}…
            </p>
            <p className="overlay-subtitle">Approve the request in your wallet</p>
          </>
        )}
        {phase === "connected" && (
          <>
            <div className="check-circle">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
                <path
                  d="M5 13l4 4L19 7"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p className="overlay-title">Wallet connected</p>
          </>
        )}
      </div>
    </div>
  );
}
