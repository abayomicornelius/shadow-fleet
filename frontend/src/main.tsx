import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import App from "./App";
import "./styles/global.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: "rgba(10, 22, 40, 0.95)",
            color: "#e2e8f0",
            border: "1px solid #1a3050",
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "0.8rem",
            backdropFilter: "blur(12px)",
            boxShadow: "0 4px 20px rgba(0, 0, 0, 0.4)",
          },
          success: {
            iconTheme: { primary: "#00e676", secondary: "#020a14" },
          },
          error: {
            iconTheme: { primary: "#ff3b3b", secondary: "#020a14" },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>,
);
