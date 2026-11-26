import React from "react";
import ReactDOM from "react-dom/client";
import { ClerkProvider } from "@clerk/react";

import App from "./App.jsx";

const PUBLISHABLE_KEY =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("React Error Boundary Caught An Error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          background: "#0b1e14",
          color: "#ffffff",
          fontFamily: "Outfit, sans-serif",
          padding: "20px"
        }}>
          <div style={{
            maxWidth: "500px",
            background: "#173d2a",
            border: "1px solid rgba(212, 247, 114, 0.3)",
            borderRadius: "14px",
            padding: "40px",
            textAlign: "center",
            boxShadow: "0 16px 40px rgba(0, 0, 0, 0.4)"
          }}>
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "50px",
              height: "50px",
              borderRadius: "8px",
              background: "rgba(212, 247, 114, 0.15)",
              border: "1px solid rgba(212, 247, 114, 0.45)",
              color: "#d4f772",
              fontSize: "18px",
              fontWeight: "800",
              marginBottom: "24px"
            }}>AI</div>
            <h2 style={{ fontSize: "22px", marginBottom: "10px", fontFamily: "Lora, serif" }}>Application Recovered</h2>
            <p style={{ fontSize: "14px", color: "#a0b8a9", lineHeight: "1.6", marginBottom: "24px" }}>
              An unexpected issue occurred. Click below to return to the landing page.
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
              <button
                onClick={() => {
                  window.location.href = "/";
                }}
                style={{
                  background: "#d4f772",
                  color: "#0b1e14",
                  border: "none",
                  padding: "12px 24px",
                  borderRadius: "8px",
                  fontWeight: "700",
                  cursor: "pointer"
                }}
              >
                Go to Landing Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const root = ReactDOM.createRoot(document.getElementById("root"));

const isKeyValid =
  PUBLISHABLE_KEY &&
  PUBLISHABLE_KEY.startsWith("pk_") &&
  !PUBLISHABLE_KEY.includes("your_clerk_publishable_key_here") &&
  !PUBLISHABLE_KEY.includes("placeholder") &&
  PUBLISHABLE_KEY.length >= 35;

if (!isKeyValid) {
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
} else {
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
          <App />
        </ClerkProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
}