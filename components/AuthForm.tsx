"use client";

import Link from "next/link";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";

export function AuthForm({
  mode,
  action,
}: {
  mode: "sign-in" | "sign-up";
  action: (prev: FormState, form: FormData) => Promise<FormState>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const isSignUp = mode === "sign-up";
  return (
    <form action={formAction} className="card auth-card">
      <h1>{isSignUp ? "Create your gift list" : "Welcome back"}</h1>
      <p className="muted">
        {isSignUp ? "Start tracking who's getting what this Christmas." : "Sign in to see your Christmas gift list."}
      </p>
      {isSignUp && (
        <label>
          Name
          <input name="name" autoComplete="name" required maxLength={100} />
        </label>
      )}
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          minLength={8}
          required
        />
      </label>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn primary" disabled={pending}>
        {pending ? "Please wait…" : isSignUp ? "Sign up" : "Sign in"}
      </button>
      <p className="muted small">
        {isSignUp ? (
          <>Already have an account? <Link href="/auth/sign-in">Sign in</Link></>
        ) : (
          <>New here? <Link href="/auth/sign-up">Create an account</Link></>
        )}
      </p>
    </form>
  );
}
