import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import InitialSkeleton from "./components/InitialSkeleton";
import { startSupabaseSync } from "./services/supabaseSync";
import { initializeCustomerAuth } from "./services/customerService";

const container = document.getElementById("root");
const root = createRoot(container);

// Show a layout-matched skeleton loader until the first Supabase snapshot is in the cache,
// so pages render with real data instead of their built-in defaults.
root.render(<InitialSkeleton />);

(async () => {
  try {
    await startSupabaseSync();
  } catch (error) {
    console.warn("[Supabase] Startup sync failed:", error?.message || error);
  }

  try {
    // Restore a customer Supabase Auth session (separate from the staff one).
    await initializeCustomerAuth();
  } catch (error) {
    console.warn("[Supabase] Customer session restore failed:", error?.message || error);
  }

  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
})();
