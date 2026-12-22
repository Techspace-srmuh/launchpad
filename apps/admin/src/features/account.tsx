"use client";

import "../admin-onboarding.css";
import Image from "next/image";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { DemoButton, isProfileComplete, useIdentity, workflowError } from "@launchpad/supabase";
import { Button } from "@launchpad/ui";
import { ArrowLeft, ArrowRight, Rocket, UserRound } from "lucide-react";
import { browserConfig } from "../lib/config";

export function AccessGate({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const identity = useIdentity();
  if (identity.loading) return <p role="status">Checking your account…</p>;
  if (!identity.client) return <section className="workflow-panel"><h1>Setup needed</h1><p>Configure the MAIN Supabase project to use this workflow.</p><Link href="/setup">View setup</Link></section>;
  if (!identity.session) return <section className="workflow-panel"><h1>Sign in required</h1><p>An authenticated account is required to access event records.</p><Link href="/account">Open account</Link></section>;
  if (identity.error) return <section className="workflow-panel"><h1>Account access could not be checked</h1><p role="alert">{identity.error}</p><Button onClick={() => void identity.refresh()}>Retry</Button><Link href="/account">Open account</Link></section>;
  if (admin && !identity.isAdmin) return <section className="workflow-panel"><h1>Admin access required</h1><p>This account is not authorized for admin operations.</p><Link href="/account">Open account</Link></section>;
  return children;
}

function ControlBrand() {
  return <Link className="control-entry-brand" href="/" aria-label="Launchpad Control home">
    <Rocket aria-hidden="true" />
    <span><strong>TechSpace</strong><small>Launchpad Control</small></span>
  </Link>;
}

function ControlEntryArt({ welcome = false }: { welcome?: boolean }) {
  return <div className="control-entry-art" aria-hidden="true">
    <span className="control-entry-orbit" />
    <Image src={welcome ? "/doodles/01_astronaut_coding_on_moon.png" : "/doodles/09_astronaut_presenting_analytics.png"} width={280} height={230} alt="" priority />
    <span className="control-entry-spark">✦</span>
    <span className="control-entry-spark control-entry-spark-small">✦</span>
  </div>;
}

export function AdminWelcomePage() {
  return <section className="control-entry control-entry-welcome" aria-labelledby="control-welcome-title">
    <ControlBrand />
    <ControlEntryArt welcome />
    <div className="control-entry-copy">
      <h1 id="control-welcome-title">Welcome to<br />Launchpad Control</h1>
      <p>Run TechSpace events, check in participants, and keep students informed.</p>
    </div>
    <div className="control-entry-actions">
      <Link className="control-entry-primary" href="/account">Get started <ArrowRight aria-hidden="true" /></Link>
      <Link className="control-entry-secondary" href="/account">I already have an account</Link>
    </div>
  </section>;
}

export function AccountPage() {
  const { client, session, profile, isAdmin, loading, refresh, error: identityError } = useIdentity();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const currentUrl = new URL(window.location.href);
    const fragment = new URLSearchParams(currentUrl.hash.slice(1));
    const code = fragment.get("error") ?? currentUrl.searchParams.get("error");
    if (!code) return;
    // Provider descriptions may contain untrusted or sensitive values. Display
    // our own messages and remove callback errors from the address bar.
    setError(code === "access_denied" ? "Google sign-in was cancelled. You can try again." : "Google sign-in could not be completed. Please try again.");
    if (fragment.has("error")) currentUrl.hash = "";
    for (const key of ["error", "error_code", "error_description"]) currentUrl.searchParams.delete(key);
    window.history.replaceState(window.history.state, "", currentUrl.pathname + currentUrl.search + currentUrl.hash);
  }, []);
  async function signInWithGoogle() {
    if (!client) return;
    setBusy(true); setError("");
    try {
      if (!browserConfig.ok) return;
      const settingsResponse = await fetch(`${browserConfig.config.url}/auth/v1/settings`, {
        headers: { apikey: browserConfig.config.publishableKey },
        signal: AbortSignal.timeout(10_000),
      });
      if (!settingsResponse.ok) throw new Error("AUTH_SETTINGS_UNAVAILABLE");
      const settings: { external?: { google?: boolean } } = await settingsResponse.json();
      if (settings.external?.google !== true) {
        setError("Google sign-in is not configured yet. Please contact TechSpace.");
        return;
      }
      const result = await client.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/account` },
      });
      if (result.error) throw result.error;
    } catch {
      setError("Google sign-in could not start. Please try again or contact TechSpace if it is not configured yet.");
    } finally { setBusy(false); }
  }
  async function signIn(event: FormEvent) {
    event.preventDefault();
    if (!client || !(process.env.NODE_ENV === "development")) return;
    setBusy(true); setError("");
    try {
      const result = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      setPassword("");
    } catch (failure) { setError(workflowError(failure)); }
    finally { setBusy(false); }
  }
  async function signOut() {
    if (!client) return;
    setBusy(true); setError("");
    try { const result = await client.auth.signOut(); if (result.error) throw result.error; }
    catch (failure) { setError(workflowError(failure)); }
    finally { setBusy(false); }
  }
  const denied = session && !isAdmin && !identityError;
  return <section className="control-entry" aria-labelledby="control-sign-in-title">
    {!session && <Link className="control-entry-back" href="/"><ArrowLeft aria-hidden="true" /> Back to welcome</Link>}
    <ControlBrand />
    {!session && <ControlEntryArt />}
    <div className="control-entry-copy">
      <h1 id="control-sign-in-title">{denied ? "Admin access required" : session ? "Account" : "Sign in to continue"}</h1>
      <p>{denied ? "This Google account does not have access to Launchpad Control."
        : session ? <>Signed in as <strong>{session.user.email}</strong></>
          : "Continue with your authorized TechSpace admin account."}</p>
    </div>
    <div className="control-entry-actions">
      {loading ? <p role="status">Checking your account…</p> : session ? <>
        {identityError && <Button variant="outline" onClick={() => void refresh()}>Retry access check</Button>}
        {isAdmin && !identityError && <>
          <Link className="control-entry-primary" href="/">Open Control <ArrowRight aria-hidden="true" /></Link>
          <Link href="/profile">{isProfileComplete(profile) ? "Edit profile" : "Complete profile"}</Link>
          <Link href="/admins">Manage admin access</Link>
        </>}
        <Button disabled={busy} variant="outline" onClick={() => void signOut()}>Sign out</Button>
      </> : <>
        <button type="button" className="control-entry-google" disabled={busy || !client} onClick={() => void signInWithGoogle()}>
          <svg viewBox="0 0 48 48" aria-hidden="true" className="google-mark"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.02 46.98 31.87 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.78-4.59l-7.98-6.19A23.87 23.87 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>
          {busy ? "Connecting…" : "Continue with Google"}
        </button>
        {process.env.NODE_ENV === "development" && <>
          <DemoButton role="admin" />
          {client && <form onSubmit={(event) => void signIn(event)} className="workflow-form control-entry-dev">
              <p>Development sign-in</p>
              <label>Email<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
              <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
              <Button disabled={busy} type="submit">{busy ? "Signing in…" : "Sign in"}</Button>
            </form>}
        </>}
        {!client && <p>Sign-in is currently unavailable. {process.env.NODE_ENV === "development" ? <Link href="/setup">View setup</Link> : "Contact TechSpace for help."}</p>}
      </>}
      {(error || identityError) && <p role="alert">{error || identityError}</p>}
    </div>
  </section>;
}

export function ProfilePage() {
  const { client, profile, refresh } = useIdentity();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    const values = new FormData(event.currentTarget);
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await client.rpc("save_profile", { p_full_name: String(values.get("full_name")), p_roll_number: String(values.get("roll_number")), p_department: String(values.get("department")), p_academic_year: Number(values.get("academic_year")), p_course: String(values.get("course")), p_branch: String(values.get("branch")), p_section: String(values.get("section")), p_mobile_number: String(values.get("mobile_number")) });
      if (result.error) throw result.error;
      setMessage("Profile saved."); await refresh();
    } catch (failure) { setError(workflowError(failure)); }
    finally { setBusy(false); }
  }
  return <section className="workflow-section admin-profile-page"><div className="profile-intro"><span className="eyebrow"><UserRound size={15} /> ACCOUNT DETAILS</span><h1>Profile details</h1><p>Keep your personal details up to date. These details are self-declared.</p></div><div className="workflow-panel profile-form-card"><h2>Student registration details</h2>
    <p>Complete your details once to register for events immediately. No manual university approval is required. These are self-declared details.</p>
    <form key={profile?.user_id ?? "new"} onSubmit={(event) => void save(event)} className="workflow-form">
      <label>Full name<input name="full_name" autoComplete="name" required maxLength={120} defaultValue={profile?.full_name ?? ""} /></label>
      <label>Registration number<input name="roll_number" required maxLength={40} readOnly={Boolean(profile?.roll_number)} defaultValue={profile?.roll_number ?? ""} /></label>
      {profile?.roll_number && <p>Your claimed registration number cannot be changed here.</p>}
      <label>Course<input name="course" required maxLength={120} placeholder="For example, B.Tech" defaultValue={profile?.course ?? ""} /></label>
      <label>Branch<input name="branch" required maxLength={120} placeholder="For example, Computer Science" defaultValue={profile?.branch ?? ""} /></label>
      <label>Department<input name="department" required maxLength={120} defaultValue={profile?.department ?? ""} /></label>
      <label>Section<input name="section" required maxLength={40} defaultValue={profile?.section ?? ""} /></label>
      <label>Current year of study<select name="academic_year" required defaultValue={profile?.academic_year ?? ""}><option value="" disabled>Select your current year</option>{Array.from({ length: 8 }, (_, index) => { const year = index + 1; const suffix = year === 1 ? "st" : year === 2 ? "nd" : year === 3 ? "rd" : "th"; return <option key={year} value={year}>{year}{suffix} year</option>; })}</select></label>
      <label>Mobile number<input name="mobile_number" type="tel" autoComplete="tel" required maxLength={30} aria-describedby="mobile-help" defaultValue={profile?.mobile_number ?? ""} /></label><p id="mobile-help">Use 10–15 digits, with an optional country code such as +91.</p>
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save profile"}</Button>
    </form>
    {error && <p role="alert">{error}</p>}{message && <><p role="status">{message}</p><Link href="/events">Explore events</Link></>}
  </div></section>;
}
