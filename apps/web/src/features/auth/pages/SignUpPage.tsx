import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { ErrorMessage, Field, Heading, PasswordField, Submit } from "../components/Fields";
import { ApiError, authApi, errorText } from "../api/auth.api";
import { currencies, workloads } from "../types";
import type { RegistrationInput } from "../types";
import { registrationError } from "../validation";

export function SignUpPage() {
  const [form, setForm] = useState<RegistrationInput>({
    fullName: "",
    email: "",
    companyName: "",
    workloadType: "" as RegistrationInput["workloadType"],
    preferredCurrency: "" as RegistrationInput["preferredCurrency"],
    password: "",
    termsAccepted: false,
  });
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const navigate = useNavigate();

  function update<K extends keyof RegistrationInput>(key: K, value: RegistrationInput[K]) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    if (!import.meta.env.DEV) {
      setError("Public registration is unavailable until approved legal documents and email delivery are configured.");
      return;
    }

    const problem = registrationError(form, confirmation);
    setError(problem);
    if (problem) return;

    lock.current = true;
    setBusy(true);
    const { companyName, ...rest } = form;
    try {
      const result = await authApi.register({
        ...rest,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        ...(companyName?.trim() ? { companyName: companyName.trim() } : {}),
      });
      if (result.verificationRequired || result.user.status !== "active") {
        throw new ApiError(409, "The account was not activated for sign-in.");
      }
      setForm((old) => ({ ...old, password: "" }));
      setConfirmation("");
      navigate("/sign-in", {
        state: { email: form.email.trim(), registered: true },
        replace: true,
      });
    } catch (caught) {
      setError(caught instanceof ApiError && caught.status === 409
        ? "An account may already exist or is not ready for sign-in."
        : errorText(caught));
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  return (
    <AuthLayout registration>
      <Heading title="Your Cloud Journey Starts Here">Create your CloudPilot customer account.</Heading>
      <form onSubmit={submit}>
        <Field label="Full name" id="signup-name" autoComplete="name" placeholder="Enter your full name" required maxLength={200} value={form.fullName} onChange={(event) => update("fullName", event.target.value)} />
        <Field label="Email address" id="signup-email" type="email" autoComplete="email" placeholder="name@example.com" required maxLength={320} value={form.email} onChange={(event) => update("email", event.target.value)} />
        <Field label="Company name · Optional" id="signup-company" autoComplete="organization" placeholder="Your organization" maxLength={200} value={form.companyName} onChange={(event) => update("companyName", event.target.value)} />
        <div className="cp-auth-row">
          <div className="cp-auth-field">
            <label htmlFor="signup-workload">Workload type</label>
            <select id="signup-workload" required value={form.workloadType} onChange={(event) => update("workloadType", event.target.value as RegistrationInput["workloadType"])}>
              <option value="">Select workload</option>
              {workloads.map((workload) => <option key={workload} value={workload}>{workload}</option>)}
            </select>
          </div>
          <div className="cp-auth-field">
            <label htmlFor="signup-currency">Currency</label>
            <select id="signup-currency" required value={form.preferredCurrency} onChange={(event) => update("preferredCurrency", event.target.value as RegistrationInput["preferredCurrency"])}>
              <option value="">Select currency</option>
              {currencies.map((currency) => <option key={currency}>{currency}</option>)}
            </select>
          </div>
        </div>
        <PasswordField label="Password" id="signup-password" autoComplete="new-password" placeholder="Create password" required minLength={12} maxLength={128} value={form.password} onChange={(event) => update("password", event.target.value)} aria-describedby="password-rule" />
        <small id="password-rule">12–128 characters</small>
        <PasswordField label="Confirm password" id="signup-confirm" autoComplete="new-password" placeholder="Repeat your password" required maxLength={128} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
        <label className="cp-auth-check">
          <input type="checkbox" required checked={form.termsAccepted} onChange={(event) => update("termsAccepted", event.target.checked)} />
          <span>I accept the Terms of Service and acknowledge the Privacy Policy.</span>
        </label>
        <p className="cp-auth-legal-note">
          {import.meta.env.DEV ? "Development testing only — production approval and recovery email delivery are pending." : "Public registration is not yet available."} <Link to="/legal">Legal information</Link>
        </p>
        <ErrorMessage message={error} />
        <Submit busy={busy}>{busy ? "Creating account…" : "Create Account"}</Submit>
      </form>
      <p className="cp-auth-switch">Already registered? <Link to="/sign-in">Sign In</Link></p>
    </AuthLayout>
  );
}
