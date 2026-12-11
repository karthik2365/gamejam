import React, { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import GameHome from "./GameHome";
import "./styles.css";
const App = lazy(() => import("./App"));
const gameRoute = () =>
  location.hash === "#/type-fighter" ||
  new URLSearchParams(location.search).has("room");
function Router() {
  const [showGame, setShowGame] = useState(gameRoute);
  useEffect(() => {
    const navigate = () => {
      setShowGame(gameRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    document.title = showGame
      ? "Type Fighter — Keyclash"
      : "Typing Minigames — Keyclash";
  }, [showGame]);
  return showGame ? (
    <Suspense
      fallback={
        <div className="game-route-loading" role="status">
          Loading Type Fighter…
        </div>
      }
    >
      <App />
    </Suspense>
  ) : (
    <GameHome />
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Router />
  </React.StrictMode>,
);
