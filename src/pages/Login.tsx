
import { useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Login() {
  const navigate = useNavigate();
  const { login, loading } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      const result = await login(email, password, rememberMe);

      if (result.success) {
        navigate("/dashboard");
      } else {
        setError(result.message);
      }
    } catch {
      setError("Unable to sign in. Please try again.");
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F6F2] text-[#171916] lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-[#20231F] px-10 py-10 text-[#F7F6F2] lg:flex lg:min-h-screen lg:flex-col lg:justify-between xl:px-16">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-24 h-72 w-72 rounded-full border border-[#B49A72]/20" />
          <div className="absolute -left-6 top-40 h-72 w-72 rounded-full border border-[#B49A72]/10" />
          <div className="absolute bottom-[-120px] right-[-60px] h-[420px] w-[420px] rounded-full border border-[#B49A72]/15" />
          <div className="absolute left-1/3 top-1/3 h-64 w-64 rounded-full bg-[#B49A72]/10 blur-[120px]" />
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(247,246,242,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(247,246,242,0.8) 1px, transparent 1px)",
              backgroundSize: "72px 72px",
            }}
          />
        </div>

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#B49A72]/70 bg-[#B49A72]/10">
              <span className="font-display text-2xl text-[#D7C6A4]">I</span>
            </div>

            <div>
              <p className="text-sm font-semibold tracking-[0.35em] text-[#F7F6F2]">
                INVORA
              </p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.28em] text-[#A8A69D]">
                Financial Workspace
              </p>
            </div>
          </div>

          <p className="text-[10px] uppercase tracking-[0.28em] text-[#A8A69D]">
            Est. 2026
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10 max-w-xl py-16"
        >
          <p className="flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.34em] text-[#C9B48E]">
            <span className="h-px w-8 bg-[#B49A72]" />
            The art of business clarity
          </p>

          <h1 className="mt-8 font-display text-[88px] leading-[0.88] tracking-[-0.05em] text-[#F7F6F2] xl:text-[112px]">
            Manage
            <br />
            with <span className="italic text-[#C9B48E]">grace.</span>
          </h1>

          <p className="mt-10 max-w-md text-[15px] leading-8 text-[#D2CFC6]/72">
            INVORA brings your clients, invoices, payments, and reports into
            one calm, beautifully considered workspace.
          </p>

          <div className="mt-14 grid max-w-md grid-cols-3 gap-8 border-t border-white/10 pt-8">
            {[
              { value: "01", label: "Clients" },
              { value: "02", label: "Invoices" },
              { value: "03", label: "Insights" },
            ].map((item) => (
              <div key={item.label}>
                <p className="font-display text-3xl text-[#C9B48E]">
                  {item.value}
                </p>
                <p className="mt-2 text-[10px] uppercase tracking-[0.22em] text-[#A8A69D]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        <div className="relative z-10 flex items-end justify-between gap-6 border-t border-white/10 pt-6">
          <p className="max-w-xs text-[11px] leading-6 text-[#B9B7AE]">
            A premium financial management experience for modern businesses.
          </p>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#8E8D86]">
            Business, beautifully managed
          </p>
        </div>

        <div className="pointer-events-none absolute bottom-10 left-6 font-display text-[180px] leading-none tracking-[-0.08em] text-white/[0.025] xl:text-[220px]">
          Invora
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-10 xl:px-16">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="w-full max-w-[520px]"
        >
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#B49A72]/50 bg-white">
              <span className="font-display text-2xl text-[#B49A72]">I</span>
            </div>
            <div>
              <p className="text-sm font-semibold tracking-[0.35em] text-[#171916]">
                INVORA
              </p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.28em] text-[#77786F]">
                Financial Workspace
              </p>
            </div>
          </div>

          <div className="rounded-[28px] border border-[#E9E7E0] bg-white p-7 shadow-[0_20px_70px_rgba(23,25,22,0.06)] sm:p-10">
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#B49A72]">
              Welcome back
            </p>

            <h2 className="mt-4 font-display text-4xl tracking-[-0.03em] text-[#171916] sm:text-5xl">
              Sign in<span className="text-[#B49A72]">.</span>
            </h2>

            <p className="mt-4 max-w-sm text-sm leading-7 text-[#77786F]">
              Access your workspace to manage clients, invoices, and payments
              with confidence.
            </p>

            <form onSubmit={handleSubmit} className="mt-10 space-y-6">
              <div>
                <label className="mb-2 block text-[11px] font-medium uppercase tracking-[0.18em] text-[#5F615A]">
                  Email address
                </label>

                <div className="flex items-center rounded-2xl border border-[#E4E1D8] bg-[#FCFCFA] px-4 transition focus-within:border-[#B49A72] focus-within:bg-white">
                  <Mail size={17} className="shrink-0 text-[#B49A72]" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setEmail(e.target.value)
                    }
                    placeholder="name@company.com"
                    autoComplete="username"
                    className="h-13 w-full bg-transparent px-3 py-3.5 text-sm text-[#171916] outline-none placeholder:text-[#A8A7A0]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-[11px] font-medium uppercase tracking-[0.18em] text-[#5F615A]">
                  Password
                </label>

                <div className="flex items-center rounded-2xl border border-[#E4E1D8] bg-[#FCFCFA] px-4 transition focus-within:border-[#B49A72] focus-within:bg-white">
                  <Lock size={17} className="shrink-0 text-[#B49A72]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setPassword(e.target.value)
                    }
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="h-13 w-full bg-transparent px-3 py-3.5 text-sm text-[#171916] outline-none placeholder:text-[#A8A7A0]"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="rounded-md p-1 text-[#8A8A82] transition hover:text-[#171916]"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#66675F]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setRememberMe(e.target.checked)
                    }
                    className="h-4 w-4 rounded border-[#D8D4C9] accent-[#B49A72]"
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  onClick={() =>
                    setError(
                      "Please contact your administrator to reset your password.",
                    )
                  }
                  className="text-[13px] font-medium text-[#B49A72] transition hover:text-[#8E744F]"
                >
                  Forgot password?
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-2xl border border-[#EBCFCB] bg-[#FBF3F2] px-4 py-3 text-[13px] leading-6 text-[#A34F45]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-[#20231F] px-5 py-3.5 text-sm font-medium text-[#F7F6F2] transition hover:bg-[#171916] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span>{loading ? "Signing in..." : "Access workspace"}</span>
                <ArrowRight
                  size={16}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </button>
            </form>

            <div className="mt-8 flex items-start gap-3 border-t border-[#ECEAE3] pt-6">
              <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F1E9] text-[#B49A72]">
                <ShieldCheck size={15} />
              </div>

              <p className="text-[12px] leading-6 text-[#7A7A72]">
                Your workspace is protected. Sign in to continue managing your
                business with INVORA.
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-[11px] tracking-[0.08em] text-[#8A8A82]">
            © 2026 INVORA. Business, beautifully managed.
          </p>
        </motion.div>
      </section>
    </main>
  );
}

export default Login;
