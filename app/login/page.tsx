"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase/browser";

export default function LoginPage() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    setPending(true);
    setError("");

    try {
      const { error: signInError } = await createClient().auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError("로그인하지 못했습니다. 이메일과 비밀번호를 확인해 주세요.");
        return;
      }

      window.location.replace("/admin");
    } catch {
      setError("로그인 서비스에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-5 py-16">
      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6">
        <h1 className="text-xl font-bold">관리자 로그인</h1>
        <label className="block text-sm font-semibold">
          이메일
          <input name="email" type="email" autoComplete="username" required className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2" />
        </label>
        <label className="block text-sm font-semibold">
          비밀번호
          <input name="password" type="password" autoComplete="current-password" required className="mt-1 block w-full rounded-lg border border-zinc-300 px-3 py-2" />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={pending} className="w-full rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white disabled:opacity-60">
          {pending ? "로그인 중…" : "로그인"}
        </button>
      </form>
    </main>
  );
}
