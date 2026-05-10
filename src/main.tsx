import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { router } from "@/router";
import { initializeAccessibilityCleanup } from "@/services/accessibilityCleanup";
import { initializeInteractionFeedback } from "@/services/interactionFeedback";
import "@/styles/globals.css";

initializeAccessibilityCleanup();
initializeInteractionFeedback();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
