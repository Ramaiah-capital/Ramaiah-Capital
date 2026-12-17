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
  const timeout = new Promise((resolve) => setTimeout(resolve, 4000));
  await Promise.race([
    Promise.allSettled([
      startSupabaseSync().catch((error) => {
        console.warn("[Supabase] Startup sync failed:", error?.message || error);
      }),
      initializeCustomerAuth().catch((error) => {
        console.warn("[Supabase] Customer session restore failed:", error?.message || error);
      }),
    ]),
    timeout,
  ]);

  root.render(
    <StrictMode>
      <App />
    </StrictMode>
  );
})();
