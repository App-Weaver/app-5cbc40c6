"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInWithGoogle, type FormState } from "@/app/actions";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function AuthForm({
  mode,
  action,
  initialError,
}: {
  mode: "sign-in" | "sign-up";
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  initialError?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [googleState, googleAction, googlePending] = useActionState(signInWithGoogle, undefined);
  const isSignUp = mode === "sign-up";
  const googleError = googleState?.error ?? (state ? undefined : initialError);
  return (
    <div className="card auth-card">
      <h1>{isSignUp ? "Create your gift list" : "Welcome back"}</h1>
      <p className="muted">
        {isSignUp ? "Start tracking who's getting what this Christmas." : "Sign in to see your Christmas gift list."}
      </p>
      <form action={googleAction} className="stack">
        <button className="btn google" disabled={googlePending}>
          <GoogleIcon />
          {googlePending ? "Redirecting…" : "Continue with Google"}
        </button>
        {googleError && <p className="error" role="alert">{googleError}</p>}
      </form>
      <div className="divider"><span>or use email</span></div>
      <form action={formAction} className="stack">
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
      </form>
      <p className="muted small">
        {isSignUp ? (
          <>Already have an account? <Link href="/auth/sign-in">Sign in</Link></>
        ) : (
          <>New here? <Link href="/auth/sign-up">Create an account</Link></>
        )}
      </p>
    </div>
  );
}
