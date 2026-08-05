"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Chrome } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";
import { isValidUsername } from "@/lib/utils/validators";
import { SITE_URL } from "@/lib/config";

export default function RegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!isValidUsername(username)) {
      setError("Username must be 3-20 characters (letters, numbers, underscore).");
      setLoading(false);
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      setLoading(false);
      return;
    }

    // Check username uniqueness (safe RPC - doesn't expose profile data).
    const supabase = createClient();
    const { data: taken } = await supabase.rpc("is_username_taken", {
      p_username: username.trim(),
    });
    if (taken) {
      setError("That username is already taken.");
      setLoading(false);
      return;
    }

    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: username.trim() },
        emailRedirectTo: `${SITE_URL}/auth/callback`,
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      toast.error(signUpError.message);
      setLoading(false);
      return;
    }

    // If email confirmation is disabled, the session is created immediately.
    if (data.session) {
      toast.success("Account created! Welcome to P2PGAMER.");
      router.push("/dashboard");
      router.refresh();
    } else {
      toast.success("Check your email to confirm your account.");
      router.push("/login");
    }
  };

  const handleGoogleLogin = async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${SITE_URL}/auth/callback` },
    });
    if (error) toast.error(error.message);
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start wagering on eFootball matches with escrow protection."
    >
      <form onSubmit={handleRegister} className="space-y-4">
        <Input
          label="Username"
          required
          placeholder="GamerTag"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          hint="3-20 characters. This is how opponents challenge you."
        />
        <Input
          label="Email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          required
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-xs text-danger">{error}</p>}
        <Button type="submit" fullWidth loading={loading}>
          Create account
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs text-ink-faint">or</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <Button variant="secondary" fullWidth onClick={handleGoogleLogin}>
        <Chrome className="size-4" /> Sign up with Google
      </Button>

      <p className="mt-6 text-center text-xs text-ink-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand hover:underline">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
