import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./i18n";
import "./index.css";
import App from "./App.tsx";
import { OidcProvider } from "./auth/oidc-provider";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <OidcProvider>
      <App />
    </OidcProvider>
  </StrictMode>,
);
