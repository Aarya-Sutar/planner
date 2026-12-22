"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { APP_NAME, hasBackend } from "@/lib/config";
import { applyDevice, isLocal, LS, ls } from "@/lib/device";
import { supabase } from "@/lib/remote";
import type { Past } from "@/living/stage";
import { RingDrawing } from "./living";
const go = (to: string) => location.assign(to);
export const MIN_PASSWORD = 10;
/** Messages never say whether an email already has an account. */
export function explain(e: { name?: string; status?: number; code?: string } | null, what: "in" | "up" | "other") {
  if (!e) return ""; if (e.name === "AuthRetryableFetchError") return "There is no connection right now. Try again in a moment."; if (e.status === 429) return "Too many tries. Wait a minute, then try again.";
  if (e.code === "weak_password") return `Choose a longer password, at least ${MIN_PASSWORD} characters.`; if (e.code === "signup_disabled") return "New accounts are switched off here.";
  return what === "in" ? "That email and password do not match." : what === "up" ? "We could not create an account with those details. If you may have one already, sign in or reset the password." : "That did not work. Try again in a moment.";
}
const ACTS = [["health", 435, 470], ["focus", 540, 690], ["tasks", 760, 800], ["focus", 840, 915], ["health", 1110, 1170], ["reading", 1290, 1330]].map(([area, start, end]) => ({ area, start, end })) as { area: "health"; start: number; end: number }[];
const PAST: Past[] = Array.from({ length: 48 }, (_, i) => { const v = 0.15 + 0.85 * Math.abs(Math.sin(i * 1.7 + (i % 5))); return { v, acts: ACTS.filter((_, k) => (i * 7 + k * 5) % 11 < v * 7).map(a => [a.start + ((i * 37) % 70) - 35, a.end + ((i * 23) % 60) - 20, a.area]) }; });
export function Front({ children }: { children: React.ReactNode }) {
  useEffect(applyDevice, []);
  return <div className="front"><div className="frontart"><RingDrawing acts={ACTS} history={PAST} /></div><main id="main" className="frontbody"><p className="brand wide"><Link href="/">{APP_NAME}</Link></p>{children}</main></div>;
}
export function Entry() {
  const [signedIn, set] = useState(false), [mine, own] = useState(false); useEffect(() => { set(isLocal() || !!ls.get(LS.user)); own(!!ls.get(LS.own)); }, []);
  const enter = (m: "demo" | "own") => { ls.set(LS.mode, m); go("/app/"); };
  return <Front><h1 className="wide">Each day adds a ring</h1><p className="lead">Plan the day, do the next thing, and watch the days add up.</p>
    <div className="btns">{signedIn ? <button className="btn act" onClick={() => go("/app/")}>Open your planner</button> : <>{hasBackend && <Link className="btn act" href="/sign-up/">Create an account</Link>}<button className={`btn ${hasBackend ? "ghostly" : "act"}`} onClick={() => enter("demo")}>Look around with sample data</button>{!hasBackend && <button className="btn ghostly" onClick={() => enter("own")}>{mine ? "Open my planner" : "Start my own"}</button>}</>}</div>
    {!signedIn && (hasBackend ? <p>Already have an account? <Link className="textlink" href="/sign-in/">Sign in</Link></p> : <p>Accounts are not connected on this copy yet, so both stay in this browser.</p>)}</Front>;
}
const NoBackend = () => <Front><h1 className="wide">Accounts are not connected yet</h1><p className="lead">This copy has no database behind it. SETUP.md explains how to add one.</p><div className="btns"><Link className="btn act" href="/">Go back</Link></div></Front>;
const Field = ({ id, label, hint, ...p }: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) => <div className="field"><label htmlFor={id}>{label}</label><input id={id} name={id} className="input" aria-describedby={hint ? id + "-h" : undefined} required {...p} />{hint && <p id={id + "-h"} className="hint">{hint}</p>}</div>;
function useForm(run: (f: FormData) => Promise<string>) {
  const [error, fail] = useState(""), [busy, set] = useState(false);
  return { error, busy, submit: async (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); set(true); fail(""); try { fail(await run(f)); } catch (x) { console.error(x); fail("That did not work. Try again in a moment."); } set(false); } };
}
export function SignIn() {
  const f = useForm(async d => { const { error } = await (await supabase()!).auth.signInWithPassword({ email: String(d.get("email")).trim(), password: String(d.get("password")) }); if (error) return explain(error, "in"); ls.set(LS.mode, null); go("/app/"); return ""; });
  if (!hasBackend) return <NoBackend />;
  return <Front><h1 className="wide">Sign in</h1><form onSubmit={f.submit}><Field id="email" label="Email" type="email" autoComplete="email" /><Field id="password" label="Password" type="password" autoComplete="current-password" />{f.error && <p role="alert" className="note">{f.error}</p>}<button className="btn act" disabled={f.busy}>{f.busy ? "Signing in" : "Sign in"}</button></form><p><Link className="textlink" href="/reset/">Forgot the password?</Link></p><p>New here? <Link className="textlink" href="/sign-up/">Create an account</Link></p></Front>;
}
export function SignUp() {
  const [sent, done] = useState(false);
  const f = useForm(async d => { const { data, error } = await (await supabase()!).auth.signUp({ email: String(d.get("email")).trim(), password: String(d.get("password")), options: { emailRedirectTo: location.origin + "/app/" } }); if (error) return explain(error, "up"); ls.set(LS.mode, null); if (data.session) go("/app/"); else done(true); return ""; });
  if (!hasBackend) return <NoBackend />;
  if (sent) return <Front><h1 className="wide">Check your email</h1><p className="lead">If that address can be used, a link is on its way. Open it to finish.</p></Front>;
  return <Front><h1 className="wide">Create an account</h1><form onSubmit={f.submit}><Field id="email" label="Email" type="email" autoComplete="email" /><Field id="password" label="Password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} hint={`At least ${MIN_PASSWORD} characters. A few words you will remember work well.`} />{f.error && <p role="alert" className="note">{f.error}</p>}<button className="btn act" disabled={f.busy}>{f.busy ? "Creating it" : "Create the account"}</button></form><p>Already have one? <Link className="textlink" href="/sign-in/">Sign in</Link></p></Front>;
}
/** Two steps on one address: ask for the email, then, after the link in it, choose the new password. */
export function Reset() {
  const [step, set] = useState<"ask" | "sent" | "new">("ask");
  useEffect(() => { let s: { unsubscribe(): void } | undefined, gone = false; supabase()?.then(c => { if (!gone) s = c.auth.onAuthStateChange(e => { if (e === "PASSWORD_RECOVERY") set("new"); }).data.subscription; }).catch(() => {}); return () => { gone = true; s?.unsubscribe(); }; }, []);
  const ask = useForm(async d => { const { error } = await (await supabase()!).auth.resetPasswordForEmail(String(d.get("email")).trim(), { redirectTo: location.origin + "/reset/" }); if (error && (error.status === 429 || error.name === "AuthRetryableFetchError")) return explain(error, "other"); set("sent"); return ""; });
  const save = useForm(async d => { const { error } = await (await supabase()!).auth.updateUser({ password: String(d.get("password")) }); if (error) return explain(error, "other"); ls.set(LS.mode, null); go("/app/"); return ""; });
  if (!hasBackend) return <NoBackend />;
  if (step === "sent") return <Front><h1 className="wide">Check your email</h1><p className="lead">If that address has an account, a link to choose a new password is on its way.</p></Front>;
  if (step === "new") return <Front><h1 className="wide">Choose a new password</h1><form key="new" onSubmit={save.submit}><Field id="password" label="New password" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} hint={`At least ${MIN_PASSWORD} characters.`} />{save.error && <p role="alert" className="note">{save.error}</p>}<button className="btn act" disabled={save.busy}>Save the password</button></form></Front>;
  return <Front><h1 className="wide">Reset your password</h1><form key="ask" onSubmit={ask.submit}><Field id="email" label="Email" type="email" autoComplete="email" />{ask.error && <p role="alert" className="note">{ask.error}</p>}<button className="btn act" disabled={ask.busy}>Send the link</button></form><p><Link className="textlink" href="/sign-in/">Back to sign in</Link></p></Front>;
}
