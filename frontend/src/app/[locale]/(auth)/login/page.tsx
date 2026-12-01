"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { authService } from "@/services/auth.service";
import { getApiErrorMessage } from "@/lib/api-client";
import useAuthStore from "@/stores/auth.store";
import { LoginInput, loginSchema } from "@/lib/schemas/auth.schema";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Layers,
} from "lucide-react";

export default function LoginPage() {
  const t = useTranslations("Login");
  const locale = useLocale();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const currentYear = useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear().toString(),
    () => "2026",
  );

  const { setUser } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const loginUser = async (data: LoginInput) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authService.login(data);
      setUser(response.user);
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t("loginFailed")));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-[#08090e] text-slate-100 px-4 py-6 selection:bg-indigo-500/20">
      {/* Top Navbar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2.5 transition-opacity duration-200 hover:opacity-90"
        >
          <div className="h-8 w-8 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
            <Layers className="h-4 w-4 text-indigo-400" />
          </div>
          <span className="text-base font-bold tracking-tight text-white">
            Task<span className="text-indigo-400">Flow</span>
          </span>
        </Link>

        <LocaleSwitcher />
      </header>

      {/* Main Login Card */}
      <main className="w-full max-w-[420px] mx-auto my-auto py-2">
        <div className="rounded-2xl bg-[#0e111a]/85 border border-white/[0.08] p-7 sm:p-8 shadow-2xl shadow-black/50 backdrop-blur-xl transition-all duration-300">
          {/* Card Header */}
          <div className="mb-6 text-center space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {t("title")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">{t("subtitle")}</p>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-rose-500/10 p-3 text-xs text-rose-300 border border-rose-500/20 transition-all duration-200">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(loginUser)} className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {t("emailLabel")}
              </label>
              <div className="relative flex items-center group">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-slate-500 group-focus-within:text-indigo-400 transition-colors duration-200">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  dir="ltr"
                  {...register("email")}
                  className={`w-full rounded-xl bg-[#090b12] border ${
                    errors.email
                      ? "border-rose-500/60 focus:border-rose-500"
                      : "border-white/[0.08] hover:border-white/[0.14] focus:border-indigo-500"
                  } ps-9.5 pe-4 py-2.5 text-sm text-white placeholder-slate-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-left`}
                  placeholder={t("emailPlaceholder")}
                />
              </div>
              {errors.email && (
                <p className="text-[11px] text-rose-400 pt-0.5">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {t("passwordLabel")}
              </label>
              <div className="relative flex items-center group">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-slate-500 group-focus-within:text-indigo-400 transition-colors duration-200">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  dir="ltr"
                  {...register("password")}
                  className={`w-full rounded-xl bg-[#090b12] border ${
                    errors.password
                      ? "border-rose-500/60 focus:border-rose-500"
                      : "border-white/[0.08] hover:border-white/[0.14] focus:border-indigo-500"
                  } ps-9.5 pe-10 py-2.5 text-sm text-white placeholder-slate-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-left`}
                  placeholder={t("passwordPlaceholder")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 end-0 flex items-center pe-3 text-slate-500 hover:text-slate-300 transition-colors duration-200 cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-[11px] text-rose-400 pt-0.5">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] py-2.5 px-4 font-semibold text-sm text-white shadow-md shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>{t("submitLoading")}</span>
                  </>
                ) : (
                  <span>{t("submit")}</span>
                )}
              </button>
            </div>
          </form>

          {/* Footer Link to Register */}
          <div className="mt-6 pt-4 border-t border-white/[0.06] text-center">
            <p className="text-xs text-slate-400">
              {t("noAccount")}{" "}
              <Link
                href="/register"
                className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors duration-200"
              >
                {t("register")}
              </Link>
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full text-center text-[11px] text-slate-500">
        © {currentYear} TaskFlow.{" "}
        {locale === "ar" ? "جميع الحقوق محفوظة." : "All rights reserved."}
      </footer>
    </div>
  );
}
