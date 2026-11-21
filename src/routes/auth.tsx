import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { ArrowLeft, Check, Loader2, RefreshCw } from "lucide-react";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { isSignupVerificationCode } from "@/lib/auth-code";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in to Krative" },
      { name: "description", content: "Sign in or create a Krative account to build and manage your resume." },
      { property: "og:title", content: "Sign in to Krative" },
      { property: "og:description", content: "Sign in or create a Krative account to build and manage your resume." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/auth") }],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"signin" | "signup">("signin");
  const [pendingSignupEmail, setPendingSignupEmail] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timeout = window.setTimeout(() => {
      setResendCooldown((seconds) => Math.max(0, seconds - 1));
    }, 1000);
    return () => window.clearTimeout(timeout);
  }, [resendCooldown]);

  useEffect(() => {
    if (!authLoading && user) navigate({ to: "/" });
  }, [user, authLoading, navigate]);

  const handleOAuth = async (provider: "google" | "apple") => {
    setLoading(true);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) {
      toast.error(result.error.message || `${provider} sign-in failed`);
      setLoading(false);
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/" });
  };

  const handleEmail = async (mode: "signin" | "signup") => {
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/" });
      } else {
        const normalizedEmail = email.trim().toLowerCase();
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { full_name: fullName } },
        });
        if (error) throw error;
        if (data.session) {
          navigate({ to: "/" });
        } else {
          setPendingSignupEmail(normalizedEmail);
          setVerificationCode("");
          setResendCooldown(30);
        }
      }
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Auth failed");
    } finally {
      setLoading(false);
    }
  };

  const verifySignupCode = async () => {
    if (!pendingSignupEmail || !isSignupVerificationCode(verificationCode)) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: pendingSignupEmail,
        token: verificationCode,
        type: "signup",
      });
      if (error) throw error;
      if (!data.session) {
        throw new Error("Your email was verified, but sign-in did not complete. Please sign in.");
      }
      setPendingSignupEmail(null);
      setVerificationCode("");
      navigate({ to: "/" });
    } catch {
      toast.error("That code is incorrect or expired. Check it or request a new code.");
    } finally {
      setLoading(false);
    }
  };

  const resendSignupCode = async () => {
    if (!pendingSignupEmail || resendCooldown > 0 || loading) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingSignupEmail,
      });
      if (error) throw error;
      setVerificationCode("");
      setResendCooldown(30);
      toast.success("A new verification code has been sent.");
    } catch {
      toast.error("We couldn't send another code yet. Please try again shortly.");
    } finally {
      setLoading(false);
    }
  };

  const returnToSignup = () => {
    setPendingSignupEmail(null);
    setVerificationCode("");
    setTab("signup");
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-background px-5 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2 text-sm font-semibold tracking-tight text-foreground">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">K</span>
          Krative
        </Link>
        <Card className="glass-panel w-full border-border/70">
          {pendingSignupEmail ? (
            <>
              <CardHeader className="px-6 pb-3 pt-7 sm:px-8">
                <Button variant="ghost" size="sm" className="mb-3 w-fit px-2" onClick={returnToSignup} disabled={loading}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <CardTitle className="text-2xl font-semibold tracking-tight">Verify your email</CardTitle>
                <CardDescription className="text-left leading-6">
                  We&apos;ve sent a 6-digit verification code to <span className="font-medium text-foreground">{pendingSignupEmail}</span>. Enter it below to continue.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 px-6 pb-7 sm:px-8">
                <form onSubmit={(event) => { event.preventDefault(); void verifySignupCode(); }} className="space-y-5">
                  <InputOTP
                    maxLength={6}
                    value={verificationCode}
                    onChange={setVerificationCode}
                    pattern={REGEXP_ONLY_DIGITS}
                    aria-label="6-digit verification code"
                    aria-describedby="verification-code-help"
                  >
                    <InputOTPGroup className="w-full justify-center gap-1.5 sm:gap-2">
                      {Array.from({ length: 6 }, (_, index) => (
                        <InputOTPSlot key={index} index={index} className="h-11 w-10 rounded-lg border border-input bg-background/65 text-lg shadow-none sm:h-12 sm:w-11" />
                      ))}
                    </InputOTPGroup>
                  </InputOTP>
                  <p id="verification-code-help" className="text-xs leading-5 text-muted-foreground">
                    Codes expire automatically. If yours has expired, request a new one.
                  </p>
                  <Button type="submit" className="w-full" disabled={loading || !isSignupVerificationCode(verificationCode)}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Verify and continue
                  </Button>
                </form>
                <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
                  <span>Didn&apos;t receive it?</span>
                  <Button type="button" variant="ghost" size="sm" onClick={resendSignupCode} disabled={loading || resendCooldown > 0}>
                    {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend code"}
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader className="px-6 pb-3 pt-7 text-center sm:px-8">
                <CardTitle className="text-2xl font-semibold tracking-tight">Welcome to Krative</CardTitle>
                <CardDescription>Continue securely to your resume workspace.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 px-6 pb-7 sm:px-8">
                <Button variant="outline" className="h-11 w-full bg-background text-foreground hover:bg-muted" onClick={() => handleOAuth("google")} disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleMark />}
                  Continue with Google
                </Button>
                <Button className="h-11 w-full border border-border bg-neutral-950 text-base font-medium text-white shadow-none hover:bg-neutral-800" onClick={() => handleOAuth("apple")} disabled={loading}>
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Continue with Apple
                </Button>
                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border/70" /></div>
                  <div className="relative flex justify-center text-xs"><span className="bg-card px-3 text-muted-foreground">or use email</span></div>
                </div>
                <div role="group" aria-label="Choose sign-in or account creation" className="grid h-10 w-full grid-cols-2 rounded-lg bg-muted p-1">
                  <Button type="button" size="sm" variant={tab === "signin" ? "outline" : "ghost"} aria-pressed={tab === "signin"} onClick={() => setTab("signin")} className="h-8 w-full">
                    Sign in
                  </Button>
                  <Button type="button" size="sm" variant={tab === "signup" ? "outline" : "ghost"} aria-pressed={tab === "signup"} onClick={() => setTab("signup")} className="h-8 w-full">
                    Create account
                  </Button>
                </div>
                {tab === "signin" ? (
                  <div className="space-y-3 pt-3">
                    <div className="space-y-1.5"><Label htmlFor="signin-email">Email</Label><Input id="signin-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                    <div className="space-y-1.5"><Label htmlFor="signin-password">Password</Label><Input id="signin-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                    <Button className="w-full" onClick={() => handleEmail("signin")} disabled={loading || !email || !password}>
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Sign in
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3 pt-3">
                    <div className="space-y-1.5"><Label htmlFor="signup-name">Full name</Label><Input id="signup-name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
                    <div className="space-y-1.5"><Label htmlFor="signup-email">Email</Label><Input id="signup-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                    <div className="space-y-1.5"><Label htmlFor="signup-password">Password</Label><Input id="signup-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
                    <Button className="w-full" onClick={() => handleEmail("signup")} disabled={loading || !email || !password}>
                      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Create account
                    </Button>
                  </div>
                )}
                <p className="pt-1 text-center text-xs text-muted-foreground">
                  <Link to="/" className="hover:text-foreground">← Back to home</Link>
                </p>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}
