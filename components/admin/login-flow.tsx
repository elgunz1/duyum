"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { Logo } from "../ui";

type Step = "checking" | "password" | "setup" | "code" | "enroll";
type Enroll = { factorId: string; qr: string; secret: string };

export function LoginFlow({ forbidden, setup }: { forbidden: boolean; setup: boolean }) {
  const router = useRouter();
  const [supabase] = useState(() => browserClient());
  const [step, setStep] = useState<Step>("checking");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [enroll, setEnroll] = useState<Enroll | null>(null);
  const [error, setError] = useState(forbidden ? "Bu hesabın admin icazəsi yoxdur." : "");
  const [busy, setBusy] = useState(false);
  const openingInvite = useRef<Promise<void> | null>(null);

  /** Parol qəbul olunandan sonra: 2FA kodu, yoxsa ilk dəfə 2FA quraşdırması */
  async function nextStep() {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (!data) return setStep("password");
    if (data.currentLevel === "aal2") return finish();
    if (data.nextLevel === "aal2") return setStep("code");
    await startEnroll();
  }

  async function startEnroll() {
    // yarımçıq qalmış köhnə quraşdırmaları təmizlə
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all ?? []) {
      if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Duyum admin ${new Date().toISOString().slice(0, 16)}`,
      issuer: "Duyum admin",
    });
    if (error || !data) {
      setError("2FA quraşdırmasını başlatmaq alınmadı. Səhifəni yeniləyin.");
      return setStep("password");
    }
    setEnroll({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    setStep("enroll");
  }

  function finish() {
    router.replace("/admin");
    router.refresh();
  }

  useEffect(() => {
    let alive = true;
    async function initialize() {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      if (setup && !openingInvite.current && hash.get("type") === "invite") {
        const access_token = hash.get("access_token");
        const refresh_token = hash.get("refresh_token");
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        if (access_token && refresh_token) {
          openingInvite.current = supabase.auth.setSession({ access_token, refresh_token }).then(({ error }) => {
            if (error) throw error;
          });
        }
      }
      try {
        if (openingInvite.current) await openingInvite.current;
        if (setup) {
          const { data } = await supabase.auth.getUser();
          if (!alive) return;
          if (!data.user?.email) throw new Error("Dəvət etibarsızdır və ya vaxtı keçib.");
          setEmail(data.user.email);
          setStep("setup");
          return;
        }
        const { data } = await supabase.auth.getSession();
        if (!alive) return;
        if (data.session && !forbidden) await nextStep();
        else setStep("password");
      } catch {
        if (!alive) return;
        setError("Bu giriş linki işləmədi. Yeni dəvət istəyə və ya parolla daxil ola bilərsiniz.");
        setStep("password");
      }
    }
    void initialize();
    return () => {
      alive = false;
    };
    // yalnız ilk açılışda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSetup(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 12) return setError("Parol ən azı 12 simvol olmalıdır.");
    setBusy(true);
    setError("");
    const { error: passwordError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (passwordError) return setError("Parolu saxlamaq alınmadı. Daha güclü parol seçib yenidən yoxlayın.");
    setPassword("");
    window.history.replaceState(null, "", "/admin/login");
    await nextStep();
  }

  async function onPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) return setError("Email və ya parol yanlışdır.");
    setPassword("");
    await nextStep();
  }

  async function onCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    let factorId = enroll?.factorId;
    if (step === "code") {
      const { data } = await supabase.auth.mfa.listFactors();
      factorId = data?.totp[0]?.id;
    }
    if (!factorId) {
      setBusy(false);
      return setError("2FA tapılmadı. Yenidən daxil olun.");
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (error) {
      setCode("");
      if (step === "enroll" && error.code === "mfa_factor_not_found") {
        // başqa tabda yeni QR yaradılıb: bu QR artıq keçərsizdir
        await startEnroll();
        return setError("QR kod yeniləndi (başqa tabda açılmışdı). Tətbiqdəki köhnə «Duyum admin» qeydini silib yenisini skan edin.");
      }
      return setError("Kod yanlışdır və ya vaxtı keçib. Tətbiqdəki yeni kodu yazın.");
    }
    finish();
  }

  async function signOut() {
    await supabase.auth.signOut();
    setEnroll(null);
    setCode("");
    setError("");
    setStep("password");
  }

  const input = "w-full rounded-2xl border-2 border-olive/10 bg-cream px-4 py-3 outline-none transition focus:border-grape focus:bg-paper";
  const button = "w-full rounded-full bg-grape py-3.5 font-bold text-white shadow-soft transition hover:bg-grape-dark disabled:opacity-60";

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-md rounded-[2rem] bg-paper p-8 shadow-lift">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="rounded-full bg-grape-soft px-3 py-1 text-xs font-bold text-grape">Admin</span>
        </div>

        {step === "checking" && <p className="mt-10 text-center text-olive/60">Yoxlanılır…</p>}

        {step === "setup" && (
          <form onSubmit={onSetup} className="mt-8 space-y-4">
            <h1 className="text-3xl">Admin parolu yaradın</h1>
            <p className="text-sm text-olive/70">Hesab: {email}. Sonra iki mərhələli təsdiqi quraşdıracaqsınız.</p>
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">Yeni parol</span>
              <input className={input} type="password" autoComplete="new-password" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {error && <p role="alert" className="text-sm text-terra-dark">{error}</p>}
            <button type="submit" disabled={busy} className={button}>{busy ? "Saxlanılır…" : "Parolu saxla"}</button>
          </form>
        )}

        {step === "password" && (
          <form onSubmit={onPassword} className="mt-8 space-y-4">
            <h1 className="text-3xl">Admin girişi</h1>
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">Email</span>
              <input className={input} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold">Parol</span>
              <input className={input} type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {error && <p role="alert" className="text-sm text-terra-dark">{error}</p>}
            <button type="submit" disabled={busy} className={button}>{busy ? "Yoxlanılır…" : "Davam et"}</button>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={onCode} className="mt-8 space-y-4">
            <h1 className="text-3xl">2FA kodu</h1>
            <p className="text-sm text-olive/70">Google Authenticator tətbiqində «Duyum admin» üçün göstərilən 6 rəqəmli kodu yazın.</p>
            <CodeInput value={code} onChange={setCode} className={input} />
            {error && <p role="alert" className="text-sm text-terra-dark">{error}</p>}
            <button type="submit" disabled={busy || code.length !== 6} className={button}>{busy ? "Yoxlanılır…" : "Daxil ol"}</button>
            <button type="button" onClick={signOut} className="w-full text-sm text-olive/60 hover:text-olive">Başqa hesabla gir</button>
          </form>
        )}

        {step === "enroll" && enroll && (
          <form onSubmit={onCode} className="mt-8 space-y-4">
            <h1 className="text-3xl">2FA-nı quraşdırın</h1>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-olive/80">
              <li>Telefonda <b>Google Authenticator</b> tətbiqini açın.</li>
              <li>Tətbiqin içində «+» → «QR kodu skan et» seçin və aşağıdakı kodu skan edin. <b>Telefonun adi kamerası ilə yox</b>, yoxsa kod Parollar tətbiqinə düşür.</li>
              <li>Tətbiqdə çıxan 6 rəqəmli kodu yazın.</li>
            </ol>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={enroll.qr} alt="2FA QR kodu" className="mx-auto h-48 w-48 rounded-2xl bg-white p-2 ring-1 ring-olive/10" />
            <details className="text-xs text-olive/60">
              <summary className="cursor-pointer">Skan alınmır? Açarı əl ilə yazın</summary>
              <code className="mt-2 block rounded-xl bg-sand p-3 font-mono break-all select-all">{enroll.secret}</code>
            </details>
            <CodeInput value={code} onChange={setCode} className={input} />
            {error && <p role="alert" className="text-sm text-terra-dark">{error}</p>}
            <button type="submit" disabled={busy || code.length !== 6} className={button}>{busy ? "Yoxlanılır…" : "Təsdiqlə və daxil ol"}</button>
            <button type="button" onClick={signOut} className="w-full text-sm text-olive/60 hover:text-olive">Ləğv et</button>
          </form>
        )}

        <p className="mt-8 text-center text-xs text-olive/50">Bu səhifə yalnız Duyum əməkdaşları üçündür.</p>
      </div>
    </main>
  );
}

function CodeInput({ value, onChange, className }: { value: string; onChange: (v: string) => void; className: string }) {
  return (
    <input
      className={`${className} text-center font-mono text-3xl tracking-[0.5em]`}
      inputMode="numeric"
      autoComplete="one-time-code"
      maxLength={6}
      autoFocus
      aria-label="6 rəqəmli kod"
      value={value}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
    />
  );
}
