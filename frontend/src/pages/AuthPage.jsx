import React from "react";

export function AuthPage({ isRegister, busy, onSubmit, onSwitchMode }) {
  function handleSubmit(event) {
    event.preventDefault();
    const formData = Object.fromEntries(new FormData(event.currentTarget));
    onSubmit(formData, isRegister);
  }

  return (
    <section className="form-card">
      <h1>{isRegister ? "Join your campus" : "Welcome back"}</h1>
      <p className="muted">
        {isRegister
          ? "Create an account to submit reports and private ownership claims."
          : "Sign in to manage your reports and track your claims."}
      </p>
      <form onSubmit={handleSubmit}>
        {isRegister && (
          <label>
            Display name
            <input name="display_name" maxLength={100} required />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" maxLength={255} autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            minLength={8}
            maxLength={128}
            autoComplete={isRegister ? "new-password" : "current-password"}
            required
          />
        </label>
        <button type="submit" disabled={busy}>
          {busy ? "Please wait…" : isRegister ? "Register" : "Sign in"}
        </button>
      </form>
      <button type="button" className="secondary" onClick={onSwitchMode}>
        {isRegister ? "Already registered? Sign in" : "Create an account"}
      </button>
    </section>
  );
}
