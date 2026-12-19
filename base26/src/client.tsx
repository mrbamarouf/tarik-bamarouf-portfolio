import { StrictMode, startTransition } from "react";
import { hydrateRoot } from "react-dom/client";
import { StartClient } from "@tanstack/react-start/client";

function hydrate() {
  startTransition(() => {
    hydrateRoot(
      document,
      <StrictMode>
        <StartClient />
      </StrictMode>,
    );
  });
}
const gate = (window as Window & { __tbWelcome?: Promise<void> }).__tbWelcome;
if (gate) void gate.then(hydrate);
else hydrate();
