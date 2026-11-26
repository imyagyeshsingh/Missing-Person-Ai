import React, { useState } from "react";
import { verifyInvestigatorKey } from "../../api";
import "../../index.css";

export default function InvestigatorKeyModal({ isOpen, onClose, onSuccess }) {
  const [secretKey, setSecretKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!secretKey.trim()) {
      setErrorMsg("Please enter the Investigator Secret Key.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const res = await verifyInvestigatorKey(secretKey.trim());
      if (res?.success) {
        onSuccess(secretKey.trim());
        setSecretKey("");
        onClose();
      } else {
        setErrorMsg("Clearance verification failed. Please check the secret key.");
      }
    } catch (err) {
      console.error("Investigator key verification error:", err);
      setErrorMsg(err.message || "Invalid Investigator Secret Key. Clearance Denied.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(0, 0, 0, 0.75)",
      backdropFilter: "blur(8px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 9999,
      padding: "20px"
    }}>
      <div style={{
        background: "#173d2a",
        border: "1px solid rgba(212, 247, 114, 0.4)",
        borderRadius: "16px",
        padding: "36px 32px",
        maxWidth: "480px",
        width: "100%",
        boxShadow: "0 24px 60px rgba(0, 0, 0, 0.6)",
        textAlign: "center",
        color: "#ffffff",
        position: "relative"
      }}>
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          style={{
            position: "absolute",
            top: "16px",
            right: "16px",
            background: "transparent",
            border: "none",
            color: "#a0b8a9",
            fontSize: "18px",
            cursor: "pointer"
          }}
        >
          ✕
        </button>

        {/* Shield Icon */}
        <div style={{
          width: "60px",
          height: "60px",
          borderRadius: "50%",
          background: "rgba(212, 247, 114, 0.15)",
          border: "2px solid rgba(212, 247, 114, 0.4)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "26px",
          margin: "0 auto 16px"
        }}>
          🛡️
        </div>

        <div style={{
          color: "#d4f772",
          fontSize: "11px",
          fontWeight: "800",
          letterSpacing: "1.5px",
          textTransform: "uppercase",
          marginBottom: "6px"
        }}>
          RESTRICTED CLEARANCE GATE
        </div>

        <h2 style={{
          fontSize: "22px",
          margin: "0 0 10px",
          fontFamily: "Lora, serif"
        }}>
          Investigator Secret Key
        </h2>

        <p style={{
          color: "#a0b8a9",
          fontSize: "13px",
          lineHeight: "1.6",
          marginBottom: "24px"
        }}>
          AI CCTV facial biometric analysis, match tracking, and forensic intelligence dossiers are restricted to authorized personnel. Enter your official key to authenticate.
        </p>

        {errorMsg && (
          <div style={{
            background: "rgba(239, 68, 68, 0.15)",
            border: "1px solid rgba(239, 68, 68, 0.4)",
            borderRadius: "8px",
            padding: "10px 14px",
            color: "#fca5a5",
            fontSize: "13px",
            marginBottom: "20px",
            textAlign: "left"
          }}>
            ⚠️ {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ textAlign: "left", marginBottom: "20px" }}>
            <label style={{ display: "block", fontSize: "12px", color: "#a0b8a9", marginBottom: "8px", fontWeight: "600" }}>
              INVESTIGATOR PASSKEY / SECRET
            </label>
            <div style={{ position: "relative" }}>
              <input
                type={showKey ? "text" : "password"}
                placeholder="Enter investigator secret key..."
                value={secretKey}
                onChange={(e) => setSecretKey(e.target.value)}
                disabled={isLoading}
                autoFocus
                style={{
                  width: "100%",
                  padding: "12px 42px 12px 14px",
                  borderRadius: "8px",
                  background: "#0b1e14",
                  border: "1px solid rgba(212, 247, 114, 0.3)",
                  color: "#ffffff",
                  fontSize: "14px",
                  outline: "none",
                  boxSizing: "border-box"
                }}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "16px",
                  color: "#a0b8a9"
                }}
              >
                {showKey ? "🙈" : "👁"}
              </button>
            </div>
            <div style={{ fontSize: "11px", color: "rgba(212, 247, 114, 0.7)", marginTop: "6px" }}>
              💡 System Secret Key: <code>ADMIN2026</code>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", marginTop: "24px" }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              style={{
                flex: 1,
                padding: "12px",
                borderRadius: "8px",
                background: "transparent",
                border: "1px solid rgba(160, 184, 169, 0.3)",
                color: "#a0b8a9",
                fontWeight: "600",
                cursor: "pointer"
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              style={{
                flex: 2,
                padding: "12px",
                borderRadius: "8px",
                background: "#d4f772",
                border: "none",
                color: "#0b1e14",
                fontWeight: "700",
                cursor: isLoading ? "wait" : "pointer",
                fontSize: "14px"
              }}
            >
              {isLoading ? "Verifying..." : "Unlock Clearance →"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
