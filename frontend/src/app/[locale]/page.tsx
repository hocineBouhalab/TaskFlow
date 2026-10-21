"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import useAuthStore from "@/stores/auth.store";
import {
  Layers,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Circle,
  MessageSquare,
  ShieldCheck,
  Zap,
  Users,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Check,
  Menu,
  X,
  Search,
  Calendar,
  Sparkles,
} from "lucide-react";

export default function LandingPage() {
  const t = useTranslations("LandingPage");
  const locale = useLocale();
  const isRtl = locale === "ar";
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;
  const { isAuthenticated } = useAuthStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const featuresList = [
    {
      icon: <FolderKanban className="w-5 h-5 text-indigo-400" />,
      title: t("features.f1Title"),
      desc: t("features.f1Desc"),
      glow: "from-indigo-500/20 via-indigo-500/5 to-transparent",
      border: "border-indigo-500/30",
    },
    {
      icon: <MessageSquare className="w-5 h-5 text-emerald-400" />,
      title: t("features.f2Title"),
      desc: t("features.f2Desc"),
      glow: "from-emerald-500/20 via-emerald-500/5 to-transparent",
      border: "border-emerald-500/30",
    },
    {
      icon: <Layers className="w-5 h-5 text-cyan-400" />,
      title: t("features.f3Title"),
      desc: t("features.f3Desc"),
      glow: "from-cyan-500/20 via-cyan-500/5 to-transparent",
      border: "border-cyan-500/30",
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-amber-400" />,
      title: t("features.f4Title"),
      desc: t("features.f4Desc"),
      glow: "from-amber-500/20 via-amber-500/5 to-transparent",
      border: "border-amber-500/30",
    },
    {
      icon: <Calendar className="w-5 h-5 text-purple-400" />,
      title: t("features.f5Title"),
      desc: t("features.f5Desc"),
      glow: "from-purple-500/20 via-purple-500/5 to-transparent",
      border: "border-purple-500/30",
    },
    {
      icon: <Search className="w-5 h-5 text-rose-400" />,
      title: t("features.f6Title"),
      desc: t("features.f6Desc"),
      glow: "from-rose-500/20 via-rose-500/5 to-transparent",
      border: "border-rose-500/30",
    },
  ];

  const stepsList = [
    {
      step: t("howItWorks.step1Number"),
      title: t("howItWorks.step1Title"),
      desc: t("howItWorks.step1Desc"),
    },
    {
      step: t("howItWorks.step2Number"),
      title: t("howItWorks.step2Title"),
      desc: t("howItWorks.step2Desc"),
    },
    {
      step: t("howItWorks.step3Number"),
      title: t("howItWorks.step3Title"),
      desc: t("howItWorks.step3Desc"),
    },
  ];

  const faqsList = [
    { q: t("faq.q1"), a: t("faq.a1") },
    { q: t("faq.q2"), a: t("faq.a2") },
    { q: t("faq.q3"), a: t("faq.a3") },
    { q: t("faq.q4"), a: t("faq.a4") },
  ];

  return (
    <div className="min-h-screen bg-[#08090E] text-slate-100 flex flex-col selection:bg-indigo-500/30 selection:text-indigo-200 overflow-x-hidden font-sans">
      {/* Background ambient lighting */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-indigo-600/15 blur-[140px] rounded-full" />
        <div className="absolute top-[35%] right-[-10%] w-[500px] h-[450px] bg-cyan-600/10 blur-[140px] rounded-full" />
        <div className="absolute bottom-[5%] left-[-10%] w-[500px] h-[450px] bg-purple-600/10 blur-[150px] rounded-full" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff04_1px,transparent_1px),linear-gradient(to_bottom,#ffffff04_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      </div>

      {/* Top Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#08090E]/85 backdrop-blur-xl transition-all">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-all">
              <Layers className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-normal text-white">
              TaskFlow
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a
              href="#features"
              className="hover:text-indigo-400 transition-colors"
            >
              {t("nav.features")}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-indigo-400 transition-colors"
            >
              {t("nav.howItWorks")}
            </a>
            <a href="#faq" className="hover:text-indigo-400 transition-colors">
              {t("nav.faq")}
            </a>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden sm:flex items-center gap-3">
            <LocaleSwitcher />

            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 transition-all hover:-translate-y-0.5"
              >
                <span>{t("nav.dashboard")}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.05] transition-colors"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-md shadow-indigo-600/25 transition-all hover:-translate-y-0.5"
                >
                  <span>{t("nav.register")}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <div className="flex sm:hidden items-center gap-2">
            <LocaleSwitcher />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-white/[0.05] border border-white/10 text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {mobileMenuOpen && (
          <div className="sm:hidden border-b border-white/[0.08] bg-[#0c0e17]/98 backdrop-blur-2xl px-5 py-5 space-y-4">
            <nav className="flex flex-col gap-2.5 text-sm font-medium text-slate-300">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-white/[0.05] hover:text-white transition-colors"
              >
                {t("nav.features")}
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-white/[0.05] hover:text-white transition-colors"
              >
                {t("nav.howItWorks")}
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-white/[0.05] hover:text-white transition-colors"
              >
                {t("nav.faq")}
              </a>
            </nav>
            <div className="pt-3 border-t border-white/[0.08] flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="w-full text-center py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600"
                >
                  {t("nav.dashboard")}
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="w-full text-center py-2.5 rounded-xl text-xs font-semibold text-slate-300 border border-white/10"
                  >
                    {t("nav.login")}
                  </Link>
                  <Link
                    href="/register"
                    className="w-full text-center py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600"
                  >
                    {t("nav.register")}
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative pt-12 pb-16 md:pt-18 md:pb-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto flex flex-col items-center text-center">
        {/* Clean Product Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-6 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>{t("hero.badge")}</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white max-w-3xl leading-[1.25] tracking-normal">
          {t("hero.title")}
        </h1>

        {/* Subtitle */}
        <p className="mt-5 max-w-2xl text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed font-normal">
          {t("hero.subtitle")}
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3.5 w-full sm:w-auto">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/40 transition-all hover:-translate-y-0.5"
            >
              <span>{t("hero.viewDashboard")}</span>
              <ArrowIcon className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/40 transition-all hover:-translate-y-0.5"
              >
                <span>{t("hero.getStarted")}</span>
                <ArrowIcon className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-slate-200 bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 transition-all"
              >
                <span>{t("hero.login")}</span>
              </Link>
            </>
          )}
        </div>

        {/* Badges / Assurance */}
        <div className="mt-7 flex items-center justify-center flex-wrap gap-5 text-xs text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            {t("hero.badge1")}
          </span>
          <span className="h-1 w-1 rounded-full bg-slate-600 hidden sm:inline-block" />
          <span className="flex items-center gap-1.5">
            <Clock3 className="w-3.5 h-3.5 text-indigo-400" />
            {t("hero.badge2")}
          </span>
          <span className="h-1 w-1 rounded-full bg-slate-600 hidden sm:inline-block" />
          <span className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            {t("hero.badge3")}
          </span>
        </div>

        {/* Interactive Kanban Board Mockup Preview */}
        <div className="mt-14 w-full max-w-5xl relative">
          {/* Subtle Outer Glow */}
          <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-indigo-500/20 via-purple-500/15 to-cyan-500/20 blur-xl opacity-60" />

          {/* Board Container */}
          <div className="relative rounded-2xl md:rounded-3xl bg-[#0c0e17]/95 border border-white/[0.1] shadow-2xl shadow-black/80 backdrop-blur-2xl overflow-hidden p-4 sm:p-6 text-start">
            {/* Board Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.06]">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 flex-shrink-0">
                  <FolderKanban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {t("mockBoard.projectName")}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {t("mockBoard.projectCategory")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                  {t("mockBoard.liveBadge")}
                </span>
              </div>
            </div>

            {/* Board 3 Columns */}
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Column 1: TODO */}
              <div className="rounded-xl bg-[#08090E]/60 border border-white/[0.06] p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pb-2 border-b border-white/[0.04]">
                  <span className="flex items-center gap-1.5">
                    <Circle className="w-3.5 h-3.5 text-sky-400" />
                    {t("mockBoard.todoCol")}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/[0.04] text-[10px] text-slate-400">
                    1
                  </span>
                </div>

                {/* Card 1 */}
                <div className="rounded-xl bg-[#121622] border border-white/[0.08] hover:border-indigo-500/30 p-3.5 transition-all shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      {t("mockBoard.priorityMedium")}
                    </span>
                    <span className="text-[10px] text-slate-500">25 Oct</span>
                  </div>
                  <h4 className="text-xs font-semibold text-white leading-snug">
                    {t("mockBoard.task1Title")}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {t("mockBoard.task1Desc")}
                  </p>
                  <div className="mt-3 pt-2 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-slate-400">
                    <div className="h-6 w-6 rounded-full bg-indigo-600/80 text-[10px] font-bold text-white flex items-center justify-center">
                      SA
                    </div>
                    <span className="flex items-center gap-1 text-[11px] text-slate-400">
                      <MessageSquare className="w-3 h-3 text-slate-400" /> 2
                    </span>
                  </div>
                </div>
              </div>

              {/* Column 2: IN PROGRESS */}
              <div className="rounded-xl bg-[#08090E]/60 border border-white/[0.06] p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pb-2 border-b border-white/[0.04]">
                  <span className="flex items-center gap-1.5">
                    <Clock3 className="w-3.5 h-3.5 text-amber-400" />
                    {t("mockBoard.inProgressCol")}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-[10px] text-amber-300">
                    1
                  </span>
                </div>

                {/* Card 2 */}
                <div className="rounded-xl bg-[#121622] border border-indigo-500/40 p-3.5 shadow-md shadow-indigo-500/5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      {t("mockBoard.priorityUrgent")}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Live
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-white leading-snug">
                    {t("mockBoard.task2Title")}
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {t("mockBoard.task2Desc")}
                  </p>
                  <div className="mt-3 pt-2 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-slate-400">
                    <div className="flex items-center -space-x-1.5 rtl:space-x-reverse">
                      <div className="h-6 w-6 rounded-full bg-indigo-600 text-[10px] font-bold text-white flex items-center justify-center border border-[#121622]">
                        MK
                      </div>
                      <div className="h-6 w-6 rounded-full bg-violet-600 text-[10px] font-bold text-white flex items-center justify-center border border-[#121622]">
                        HB
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-[11px] text-indigo-300 font-semibold">
                      <MessageSquare className="w-3 h-3 text-indigo-400" /> 4
                    </span>
                  </div>
                </div>
              </div>

              {/* Column 3: DONE */}
              <div className="rounded-xl bg-[#08090E]/60 border border-white/[0.06] p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300 pb-2 border-b border-white/[0.04]">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {t("mockBoard.doneCol")}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-[10px] text-emerald-300">
                    1
                  </span>
                </div>

                {/* Card 3 */}
                <div className="rounded-xl bg-[#121622] border border-white/[0.08] p-3.5 opacity-90">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                      {t("mockBoard.priorityHigh")}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
                      <Check className="w-3 h-3" /> Done
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-slate-200 line-through leading-snug">
                    {t("mockBoard.task3Title")}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                    {t("mockBoard.task3Desc")}
                  </p>
                  <div className="mt-3 pt-2 border-t border-white/[0.04] flex items-center justify-between text-[11px] text-slate-400">
                    <div className="h-6 w-6 rounded-full bg-emerald-600 text-[10px] font-bold text-white flex items-center justify-center">
                      AD
                    </div>
                    <span className="flex items-center gap-1 text-[11px]">
                      <MessageSquare className="w-3 h-3 text-slate-400" /> 3
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Metric Card */}
            <div className="mt-4 sm:mt-5 p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-slate-300 font-medium">
                  {t("mockBoard.completionRateTitle")}:
                </span>
                <span className="text-xs font-bold text-emerald-400">
                  {t("mockBoard.completionRateValue")}
                </span>
              </div>
              <span className="text-[11px] text-slate-500">
                {t("mockBoard.completionRateSub")}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Highlights 3-Column Strip (Natural, Not Fake Stats) */}
      <section className="border-y border-white/[0.06] bg-[#0c0e17]/60 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-start">
          <div className="space-y-2 p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div className="flex items-center gap-2 text-indigo-400 font-bold text-sm">
              <Zap className="w-4 h-4" />
              <span>{t("highlights.col1Title")}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {t("highlights.col1Desc")}
            </p>
          </div>

          <div className="space-y-2 p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
              <ShieldCheck className="w-4 h-4" />
              <span>{t("highlights.col2Title")}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {t("highlights.col2Desc")}
            </p>
          </div>

          <div className="space-y-2 p-4 rounded-xl bg-white/[0.02] border border-white/[0.04]">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
              <Layers className="w-4 h-4" />
              <span>{t("highlights.col3Title")}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              {t("highlights.col3Desc")}
            </p>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section
        id="features"
        className="py-16 md:py-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full"
      >
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
          <span className="text-xs font-semibold text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
            {t("features.tag")}
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-snug">
            {t("features.title")}
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            {t("features.subtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuresList.map((item, idx) => (
            <div
              key={idx}
              className={`group relative rounded-2xl bg-[#0e111a] border border-white/[0.08] hover:${item.border} p-5 sm:p-6 shadow-lg transition-all duration-200 hover:-translate-y-0.5 overflow-hidden text-start`}
            >
              <div
                className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${item.glow} blur-xl pointer-events-none group-hover:scale-110 transition-transform`}
              />

              <div className="relative z-10 space-y-3">
                <div className="h-10 w-10 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-center">
                  {item.icon}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="py-16 md:py-24 px-4 sm:px-6 lg:px-8 border-t border-white/[0.06] bg-[#0c0e17]/50"
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
            <span className="text-xs font-semibold text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
              {t("howItWorks.tag")}
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-snug">
              {t("howItWorks.title")}
            </h2>
            <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
              {t("howItWorks.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-start">
            {stepsList.map((step, idx) => (
              <div
                key={idx}
                className="relative rounded-2xl bg-[#0e111a] border border-white/[0.08] p-6 flex flex-col justify-between hover:border-indigo-500/30 transition-all"
              >
                <div>
                  <div className="text-2xl font-bold text-indigo-400/80 mb-3 font-mono">
                    {step.step}
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section
        id="faq"
        className="py-16 md:py-24 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto w-full"
      >
        <div className="text-center space-y-3 mb-12">
          <span className="text-xs font-semibold text-purple-400 bg-purple-500/10 px-3 py-1 rounded-full border border-purple-500/20">
            {t("faq.tag")}
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-snug">
            {t("faq.title")}
          </h2>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            {t("faq.subtitle")}
          </p>
        </div>

        <div className="space-y-3">
          {faqsList.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-xl bg-[#0e111a] border border-white/[0.08] overflow-hidden transition-all duration-200 text-start"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <span className="text-sm font-semibold text-white">
                    {faq.q}
                  </span>
                  <div className="h-6 w-6 rounded-md bg-white/[0.05] flex items-center justify-center flex-shrink-0 text-slate-400">
                    {isOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 text-indigo-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-white/[0.04]">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full mb-10">
        <div className="relative rounded-2xl bg-gradient-to-r from-indigo-950/70 via-purple-950/50 to-indigo-950/70 border border-indigo-500/30 p-8 sm:p-12 text-center overflow-hidden shadow-xl backdrop-blur-xl">
          <div className="relative z-10 max-w-xl mx-auto space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
              {t("cta.title")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {t("cta.subtitle")}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                href={isAuthenticated ? "/dashboard" : "/register"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-600/30 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <span>
                  {isAuthenticated
                    ? t("hero.viewDashboard")
                    : t("cta.button")}
                </span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!isAuthenticated && (
              <p className="text-xs text-slate-400 pt-1">
                {t("cta.loginPrompt")}{" "}
                <Link
                  href="/login"
                  className="text-indigo-400 hover:underline font-semibold"
                >
                  {t("cta.loginLink")}
                </Link>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-white/[0.08] bg-[#06070a] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2.5">
            <div className="h-6 w-6 rounded-md bg-indigo-600 flex items-center justify-center text-white">
              <Layers className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-white">TaskFlow</span>
            <span className="text-slate-600">|</span>
            <span>{t("footer.tagline")}</span>
          </div>

          <div>
            <span>{t("footer.rights")}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
