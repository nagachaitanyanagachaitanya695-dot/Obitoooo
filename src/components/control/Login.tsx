"use client";

import { useState } from "react";
import { button, input } from "./ui";

export default function Login({ ready }: { ready: boolean }) {
  const [error, setError] = useState(ready ? "" : "The console isn't set up yet: the ADMIN_ variables are missing.");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/control/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user: form.get("user"), password: form.get("password") }),
      });
      if (res.ok) return window.location.reload();
      setError((await res.json().catch(() => null))?.error ?? "Couldn't sign in. Try again.");
    } catch {
      setError("Couldn't reach the server. Check your connection.");
    }
    setBusy(false);
  };

  return (
    <div className="grid min-h-svh place-items-center px-5">
      <form onSubmit={submit} className="w-full max-w-sm space-y-5">
        <h1 className="font-display text-5xl uppercase">Console</h1>
        <label className="block text-sm text-bone/80">
          ID
          <input name="user" autoComplete="username" autoCapitalize="none" spellCheck={false} required className={`${input} mt-2`} />
        </label>
        <label className="block text-sm text-bone/80">
          Password
          <input name="password" type="password" autoComplete="current-password" required className={`${input} mt-2`} />
        </label>
        {error && (
          <p role="alert" className="text-sm text-blood">
            {error}
          </p>
        )}
        <button disabled={busy || !ready} className={`${button} w-full border-bone bg-bone text-ink`}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
