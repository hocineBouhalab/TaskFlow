"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations, useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { authService } from "@/services/auth.service";
import { getApiErrorMessage } from "@/lib/api-client";
import useAuthStore from "@/stores/auth.store";
import { SignupInput, signupSchema } from "@/lib/schemas/auth.schema";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  Layers,
} from "lucide-react";

export default function Register() {
  const t = useTranslations("Register");
  const locale = useLocale();
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [currentYear, setCurrentYear] = useState("");

  useEffect(() => {
    setCurrentYear(new Date().getFullYear().toString());
  }, []);

  const { setUser } = useAuthStore();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const watchedPassword = watch("password") || "";

  // Calculate password strength (0 to 4)
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return 0;
    let score = 0;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) || /[a-z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
    return score;
  };

  const strengthScore = getPasswordStrength(watchedPassword);

  const getStrengthMeta = () => {
    switch (strengthScore) {
      case 1:
        return { label: t("passwordStrength.weak"), text: "text-rose-400" };
      case 2:
        return { label: t("passwordStrength.fair"), text: "text-amber-400" };
      case 3:
        return { label: t("passwordStrength.good"), text: "text-indigo-400" };
      case 4:
        return {
          label: t("passwordStrength.strong"),
          text: "text-emerald-400",
        };
      default:
        return { label: "", text: "text-slate-400" };
    }
  };

  const strengthMeta = getStrengthMeta();

  const registerUser = async (data: SignupInput) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await authService.register(data);
      setUser(response.user);
      router.push("/dashboard");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t("registrationFailed")));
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

      {/* Main Registration Card */}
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
          <form onSubmit={handleSubmit(registerUser)} className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                {t("nameLabel")}
              </label>
              <div className="relative flex items-center group">
                <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-slate-500 group-focus-within:text-indigo-400 transition-colors duration-200">
                  <User className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  {...register("name")}
                  className={`w-full rounded-xl bg-[#090b12] border ${
                    errors.name
                      ? "border-rose-500/60 focus:border-rose-500"
                      : "border-white/[0.08] hover:border-white/[0.14] focus:border-indigo-500"
                  } ps-9.5 pe-4 py-2.5 text-sm text-white placeholder-slate-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
                  placeholder={t("namePlaceholder")}
                />
              </div>
              {errors.name && (
                <p className="text-[11px] text-rose-400 pt-0.5">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Email */}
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

            {/* Password */}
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

              {/* Smooth 4-Segment Strength Indicator */}
              {watchedPassword.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((step) => {
                      const isFilled = strengthScore >= step;
                      return (
                        <div
                          key={step}
                          className={`h-1 rounded-full transition-all duration-300 ease-out ${
                            isFilled
                              ? step === 1
                                ? "bg-rose-500"
                                : step === 2
                                  ? "bg-amber-500"
                                  : step === 3
                                    ? "bg-indigo-500"
                                    : "bg-emerald-500"
                              : "bg-slate-800"
                          }`}
                        />
                      );
                    })}
                  </div>
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-slate-500">
                      {locale === "ar" ? "مستوى كلمة المرور" : "Strength"}
                    </span>
                    <span
                      className={`font-medium transition-colors duration-200 ${strengthMeta.text}`}
                    >
                      {strengthMeta.label}
                    </span>
                  </div>
                </div>
              )}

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

          {/* Footer Link to Login */}
          <div className="mt-6 pt-4 border-t border-white/[0.06] text-center">
            <p className="text-xs text-slate-400">
              {t("alreadyHaveAccount")}{" "}
              <Link
                href="/login"
                className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors duration-200"
              >
                {t("login")}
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
