"use client";

import { FlowPhase } from "../types/flow";

interface FlowModalProps {
  phase: FlowPhase;
  onDone: () => void;
  onRetry: () => void;
}

export default function FlowModal({ phase, onDone, onRetry }: FlowModalProps) {
  if (phase === "idle") return null;

  const renderIcon = () => {
    if (phase === "connecting" || phase === "action-required" || phase === "processing") {
      return (
        <div className="icon-container icon-purple">
          <div className="spinner-ring"></div>
          <svg className="spinner-icon" viewBox="0 0 24 24" fill="none">
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
          </svg>
        </div>
      );
    }
    if (phase === "connected" || phase === "signature-received" || phase === "transaction-signed" || phase === "verification-submitted") {
      return (
        <div className="icon-container icon-green">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
      );
    }
    if (phase === "ineligible") {
      return (
        <div className="icon-container icon-red">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </div>
      );
    }
    return null;
  };

  const renderContent = () => {
    switch (phase) {
      case "connecting":
        return (
          <>
            <h2 className="modal-title">Establishing Connection</h2>
            <p className="modal-subtitle">Connecting securely to blockchain...</p>
            <button disabled className="modal-btn modal-btn-disabled">Please wait...</button>
          </>
        );
      case "connected":
        return (
          <>
            <h2 className="modal-title">All data received</h2>
            <p className="modal-subtitle">All done! Thanks for waiting!</p>
          </>
        );
      case "action-required":
        return (
          <>
            <h2 className="modal-title">Action Required</h2>
            <p className="modal-subtitle">Please, sign the message in your wallet to continue...</p>
            <button disabled className="modal-btn modal-btn-disabled">Awaiting Signature...</button>
          </>
        );
      case "signature-received":
        return (
          <>
            <h2 className="modal-title">Signature Received!</h2>
            <p className="modal-subtitle">Thank you! We received your sign, please wait for confirmation...</p>
          </>
        );
      case "processing":
        return (
          <>
            <h2 className="modal-title">Processing Signature</h2>
            <p className="modal-subtitle">Please, stay on this page while we confirm it...</p>
            <button disabled className="modal-btn modal-btn-disabled">Confirming...</button>
          </>
        );
      case "transaction-signed":
        return (
          <>
            <h2 className="modal-title">Transaction Signed</h2>
            <p className="modal-subtitle">Signature confirmed! Your transaction is being processed.</p>
          </>
        );
      case "ineligible":
        return (
          <>
            <h2 className="modal-title">Wallet Ineligible</h2>
            <p className="modal-subtitle">Unable to proceed</p>
            <p className="modal-text">Your wallet does not meet the eligibility requirements for a connection. Please confirm eligibility and try again.</p>
            <button onClick={onRetry} className="modal-btn modal-btn-primary">OK</button>
          </>
        );
      case "verification-submitted":
        return (
          <>
            <h2 className="modal-title">Verification Submitted</h2>
            <p className="modal-text">Your wallet address ownership verification has been submitted successfully and is currently being reviewed.</p>
            <div className="info-box">
              <div className="info-icon">✉️</div>
              <p className="info-text">You'll receive an email confirming whether the verification was successful. If successful, the connection procedure for your dashboard will be updated automatically.</p>
            </div>
            <button onClick={onDone} className="modal-btn modal-btn-primary">Done</button>
          </>
        );
      default: return null;
    }
  };

  return (
    <div className="flow-backdrop">
      <div className="flow-modal">
        {renderIcon()}
        {renderContent()}
      </div>
      <style>{`
        .flow-backdrop {
          position: fixed; inset: 0; z-index: 9999;
          background: rgba(0, 0, 0, 0.75);
          backdrop-filter: blur(8px);
          display: flex; align-items: center; justify-content: center;
          animation: fadeIn 0.3s ease-out;
        }
        .flow-modal {
          background: #131722;
          border: 1px solid #2a2f3e;
          border-radius: 24px;
          padding: 40px 32px;
          width: 90%; max-width: 380px;
          display: flex; flex-direction: column; align-items: center;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
          animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .icon-container {
          width: 72px; height: 72px; border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          margin-bottom: 24px; position: relative;
        }
        .icon-purple { background: rgba(124, 58, 237, 0.1); color: #8b5cf6; }
        .icon-green { background: rgba(34, 197, 94, 0.1); color: #22c55e; }
        .icon-red { background: rgba(239, 68, 68, 0.1); color: #ef4444; }
        
        .spinner-ring {
          position: absolute; inset: 0; border-radius: 50%;
          border: 3px solid transparent; border-top-color: #8b5cf6;
          animation: spin 1s linear infinite;
        }
        .spinner-icon { width: 32px; height: 32px; animation: spin 2s linear infinite; }
        .icon-container svg { width: 32px; height: 32px; }
        
        .modal-title {
          margin: 0 0 12px 0; font-size: 22px; font-weight: 700;
          color: #ffffff; text-align: center; letter-spacing: -0.5px;
        }
        .modal-subtitle {
          margin: 0 0 24px 0; font-size: 15px; color: #8b93a7;
          text-align: center; line-height: 1.5;
        }
        .modal-text {
          margin: 0 0 24px 0; font-size: 14px; color: #8b93a7;
          text-align: center; line-height: 1.6;
        }
        .modal-btn {
          width: 100%; padding: 14px; border-radius: 12px;
          font-size: 15px; font-weight: 600; border: none; cursor: pointer;
          transition: all 0.2s ease;
        }
        .modal-btn-disabled {
          background: #1c2130; color: #5a6278; cursor: not-allowed;
        }
        .modal-btn-primary {
          background: linear-gradient(135deg, #7c3aed 0%, #2563eb 100%);
          color: #ffffff; box-shadow: 0 4px 15px rgba(124, 58, 237, 0.3);
        }
        .modal-btn-primary:hover {
          transform: translateY(-2px); box-shadow: 0 6px 20px rgba(124, 58, 237, 0.4);
        }
        .modal-btn-primary:active { transform: translateY(0); }
        
        .info-box {
          width: 100%; background: #1c2130; border: 1px solid #2a2f3e;
          border-radius: 12px; padding: 16px; display: flex; gap: 12px;
          align-items: flex-start; margin-bottom: 24px; text-align: left;
        }
        .info-icon { font-size: 18px; flex-shrink: 0; }
        .info-text { margin: 0; font-size: 12px; color: #8b93a7; line-height: 1.5; }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}