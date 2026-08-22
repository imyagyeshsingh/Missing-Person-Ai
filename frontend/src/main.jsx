import React from "react";
import ReactDOM from "react-dom/client";
import { ClerkProvider } from "@clerk/clerk-react";

import App from "./App.jsx";

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const root = ReactDOM.createRoot(document.getElementById("root"));

if (
  !PUBLISHABLE_KEY ||
  !PUBLISHABLE_KEY.startsWith("pk_") ||
  PUBLISHABLE_KEY.includes("your_clerk_publishable_key_here") ||
  PUBLISHABLE_KEY.includes("placeholder") ||
  PUBLISHABLE_KEY.length < 35
) {
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} else {

  root.render(
    <React.StrictMode>
      <ClerkProvider publishableKey={PUBLISHABLE_KEY}>
        <App />
      </ClerkProvider>
    </React.StrictMode>
  );
}