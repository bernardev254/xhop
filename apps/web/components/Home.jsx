"use client";

import { useEffect, useState } from "react";
import Landing from "./Landing";
import Onboarding from "./Onboarding";
import Dashboard from "./Dashboard";
import Logo from "./Logo";
import { Spinner } from "./ui";
import { clearBusiness, loadBusiness, saveBusiness } from "@/lib/store";

function setWalletCookie() {
  document.cookie = "xhop_wallet=1; path=/; max-age=31536000; SameSite=Lax";
}

function clearWalletCookie() {
  document.cookie = "xhop_wallet=; path=/; max-age=0; SameSite=Lax";
}

export default function Home({ hasWallet = false }) {
  const [view, setView] = useState(hasWallet ? "loading" : "landing");
  const [business, setBusiness] = useState(null);
  const [ready, setReady] = useState(!hasWallet);

  useEffect(() => {
    const saved = loadBusiness();
    if (saved?.publicKey && saved?.mnemonic) {
      setWalletCookie();
      setBusiness(saved);
      setView("dashboard");
    } else {
      clearWalletCookie();
      setView("landing");
    }
    setReady(true);
  }, []);

  function handleComplete(details) {
    saveBusiness(details);
    setWalletCookie();
    setBusiness(details);
    setView("dashboard");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSignOut() {
    const confirmed = window.confirm(
      "Sign out and remove this business wallet from the browser? Make sure your recovery phrase is saved first.",
    );
    if (!confirmed) return;
    clearBusiness(business?.publicKey);
    clearWalletCookie();
    setBusiness(null);
    setView("landing");
  }

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="flex flex-col items-center gap-5">
          <Logo />
          <Spinner className="h-5 w-5 text-ink-muted" />
        </div>
      </div>
    );
  }

  if (view === "onboarding") {
    return (
      <Onboarding
        onBack={() => setView("landing")}
        onComplete={handleComplete}
      />
    );
  }

  if (view === "dashboard" && business) {
    return <Dashboard business={business} onSignOut={handleSignOut} />;
  }

  return <Landing onCreate={() => setView("onboarding")} />;
}
