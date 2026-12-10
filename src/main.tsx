import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import { ThemeProvider } from "./theme/ThemeContext";
import { AuthProvider } from "./lib/auth";
import { NavProvider } from "./lib/navigation";
import { UiProvider } from "./lib/ui";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <NavProvider>
          <UiProvider>
            <App />
          </UiProvider>
        </NavProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
);
