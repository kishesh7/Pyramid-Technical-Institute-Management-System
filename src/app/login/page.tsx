
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startGlobalNavigationProgress } from "@/lib/navigation-progress";

export default function LoginPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setMessage("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error || "Invalid email or password.");
        return;
      }

      startGlobalNavigationProgress();
      router.replace(data.redirectTo || "/dashboard");
    } catch {
      setMessage("Unable to connect to the server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F1F7FC] px-4 py-8 sm:px-6">

      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-sky-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-orange-100/50 blur-3xl" />

      {/* LOGIN CARD */}
      <div className="relative z-10 w-full max-w-[1020px] overflow-hidden rounded-[24px] border border-white bg-white shadow-[0_30px_90px_rgba(33,105,160,0.14)]">

      

        {/* MAIN CONTENT */}
        <div className="grid md:grid-cols-[0.95fr_1.05fr]">

          {/* LEFT BRANDING PANEL */}
          <section className="relative hidden min-h-[490px] overflow-hidden bg-gradient-to-br from-[#092a3b] via-[#38A9E8] to-[#3da1d6] p-10 text-white md:flex md:flex-col md:justify-between lg:p-12">

            {/* Decorative circles */}
            <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/15" />
            <div className="pointer-events-none absolute -right-10 -top-10 h-52 w-52 rounded-full border border-white/15" />
            <div className="pointer-events-none absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-white/10" />

            {/* Small orange decoration */}
            <div className="absolute right-12 top-16 h-3 w-3 rounded-full bg-[#ffffff]" />

            <div className="relative z-10">

              <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/15 px-4 py-2 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#c53838]" />
                <span className="text-[10px] font-bold tracking-[0.18em]">
                  PTI
                </span>
              </div>

              <h1 className="text-3xl font-bold leading-[1.25] tracking-tight lg:text-[38px]">
                Empowering
                <br />
                Communities.
                <br />
                <span className="text-[#FFF0D9]">
                  Creating Lasting Impact.
                </span>
              </h1>

              <div className="mt-6 h-1 w-14 rounded-full bg-[#F58220]" />

              <p className="mt-6 max-w-sm text-sm leading-7 text-white/95">
                Building stronger communities through education,
                skills development, partnerships and sustainable
                development opportunities.
              </p>
            </div>

            {/* Bottom quote */}
            <div className="relative z-10 mt-12 border-l-[3px] border-[#F58220] py-2 pl-4">
              <p className="text-sm font-medium italic leading-6 text-white/95">
                "Together, we build stronger communities
                and a better tomorrow."
              </p>
              <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70">
                Pyramid Technical Institute, Itahari, sunsari.
              </p>
            </div>
          </section>

          {/* RIGHT LOGIN PANEL */}
          <section className="flex min-h-[490px] items-center justify-center bg-white px-6 py-10 sm:px-12 lg:px-14">

            <div className="w-full max-w-[390px]">

              {/* Heading */}
              <div className="mb-9">

                <div className="mb-4 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#F58220]">
                  <span className="h-[2px] w-6 bg-[#F58220]" />
                  Administration
                </div>

                <h2 className="text-[32px] font-bold tracking-tight text-[#163B5C]">
                  Welcome Back<span className="text-[#F58220]">.</span>
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Sign in to manage your organization and access
                  your administration dashboard.
                </p>
              </div>

              {/* LOGIN FORM */}
              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    Email Address
                  </label>

                  <div className="group relative">
                    <svg
                      className="absolute left-4 top-1/2 h-[19px] w-[19px] -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#2196D2]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2" />
                      <path d="m3 7 9 6 9-6" />
                    </svg>

                    <input
                      id="email"
                      type="email"
                      required
                      autoComplete="username"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-[#FAFCFE] py-[14px] pl-12 pr-4 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-[#38A9E8] focus:bg-white focus:ring-4 focus:ring-sky-100"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-[13px] font-semibold text-slate-700"
                  >
                    Password
                  </label>

                  <div className="group relative">
                    <svg
                      className="absolute left-4 top-1/2 h-[19px] w-[19px] -translate-y-1/2 text-slate-400 transition group-focus-within:text-[#2196D2]"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    >
                      <rect x="5" y="10" width="14" height="11" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-[#FAFCFE] py-[14px] pl-12 pr-16 text-sm text-slate-800 outline-none transition-all placeholder:text-slate-400 hover:border-slate-300 focus:border-[#38A9E8] focus:bg-white focus:ring-4 focus:ring-sky-100"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#2196D2] transition hover:text-[#F58220]"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {/* Remember / Forgot */}
                <div className="flex items-center justify-between gap-3 pt-1">

                  <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-600">
                    <input
                      type="checkbox"
                      className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-[#2196D2]"
                    />
                    Remember me
                  </label>

                  <a
                    href="/forgot-password"
                    className="text-[13px] font-semibold text-[#168BCB] transition hover:text-[#F58220]"
                  >
                    Forgot password?
                  </a>
                </div>

                {/* Error */}
                {message && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                  >
                    {message}
                  </div>
                )}

                {/* Login button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="group flex w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#2196D2] to-[#168BCB] py-[15px] text-sm font-bold text-white shadow-[0_8px_20px_rgba(33,150,210,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_25px_rgba(33,150,210,0.3)] focus:outline-none focus:ring-4 focus:ring-sky-200 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoading ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Sign In to Dashboard
                      <svg
                        className="h-5 w-5 transition-transform group-hover:translate-x-1"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </>
                  )}
                </button>
              </form>

              {/* Security information */}
              <div className="mt-8 border-t border-slate-100 pt-6">

                <div className="flex items-center justify-center gap-2">
                  <svg
                    className="h-4 w-4 text-emerald-600"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>

                  <span className="text-[11px] font-semibold text-slate-500">
                    Secure & Protected Access
                  </span>
                </div>

                <p className="mt-3 text-center text-[11px] text-slate-400">
                  © {new Date().getFullYear()} Pyramid Technical Institute
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
