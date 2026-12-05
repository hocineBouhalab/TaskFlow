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
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Check,
  Menu,
  X,
  Search,
  Calendar,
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
      icon: <FolderKanban className="w-5 h-5 text-blue-400" />,
      title: t("features.f1Title"),
      desc: t("features.f1Desc"),
    },
    {
      icon: <MessageSquare className="w-5 h-5 text-emerald-400" />,
      title: t("features.f2Title"),
      desc: t("features.f2Desc"),
    },
    {
      icon: <Layers className="w-5 h-5 text-sky-400" />,
      title: t("features.f3Title"),
      desc: t("features.f3Desc"),
    },
    {
      icon: <ShieldCheck className="w-5 h-5 text-amber-400" />,
      title: t("features.f4Title"),
      desc: t("features.f4Desc"),
    },
    {
      icon: <Calendar className="w-5 h-5 text-blue-400" />,
      title: t("features.f5Title"),
      desc: t("features.f5Desc"),
    },
    {
      icon: <Search className="w-5 h-5 text-rose-400" />,
      title: t("features.f6Title"),
      desc: t("features.f6Desc"),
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
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex flex-col selection:bg-blue-500/30 selection:text-blue-200 overflow-x-hidden font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-zinc-800/80 bg-[#09090B]/95">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="h-8 w-8 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center">
              <Layers className="h-4 w-4 text-blue-500" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">
              Task<span className="text-blue-500">Flow</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-400">
            <a
              href="#features"
              className="hover:text-white transition-colors"
            >
              {t("nav.features")}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors"
            >
              {t("nav.howItWorks")}
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              {t("nav.faq")}
            </a>
          </nav>

          {/* Desktop Actions */}
          <div className="hidden sm:flex items-center gap-3">
            <LocaleSwitcher />

            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors"
              >
                <span>{t("nav.dashboard")}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-zinc-300 hover:text-white hover:bg-zinc-900 transition-colors"
                >
                  {t("nav.login")}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors"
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
          <div className="sm:hidden border-b border-zinc-800 bg-[#0C0C0F] px-5 py-5 space-y-4">
            <nav className="flex flex-col gap-2.5 text-sm font-medium text-zinc-300">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-zinc-900 hover:text-white transition-colors"
              >
                {t("nav.features")}
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-zinc-900 hover:text-white transition-colors"
              >
                {t("nav.howItWorks")}
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg hover:bg-zinc-900 hover:text-white transition-colors"
              >
                {t("nav.faq")}
              </a>
            </nav>
            <div className="pt-3 border-t border-zinc-800 flex flex-col gap-2">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  className="w-full text-center py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600"
                >
                  {t("nav.dashboard")}
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="w-full text-center py-2.5 rounded-lg text-xs font-semibold text-zinc-300 border border-zinc-800"
                  >
                    {t("nav.login")}
                  </Link>
                  <Link
                    href="/register"
                    className="w-full text-center py-2.5 rounded-lg text-xs font-semibold text-white bg-blue-600"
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
      <section className="relative pt-14 pb-16 md:pt-20 md:pb-24 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto flex flex-col items-center text-center">
        {/* Clean Product Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-medium mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <span>{t("hero.badge")}</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white max-w-3xl leading-[1.2] tracking-tight">
          {t("hero.title")}
        </h1>

        {/* Subtitle */}
        <p className="mt-5 max-w-2xl text-sm sm:text-base md:text-lg text-zinc-400 leading-relaxed font-normal">
          {t("hero.subtitle")}
        </p>

        {/* CTA Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors"
            >
              <span>{t("hero.viewDashboard")}</span>
              <ArrowIcon className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors"
              >
                <span>{t("hero.getStarted")}</span>
                <ArrowIcon className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold text-zinc-200 bg-[#111114] hover:bg-zinc-900 border border-zinc-800 transition-colors"
              >
                <span>{t("hero.login")}</span>
              </Link>
            </>
          )}
        </div>

        {/* Badges / Assurance */}
        <div className="mt-7 flex items-center justify-center flex-wrap gap-5 text-xs text-zinc-400 font-medium">
          <span className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            {t("hero.badge1")}
          </span>
          <span className="h-1 w-1 rounded-full bg-zinc-700 hidden sm:inline-block" />
          <span className="flex items-center gap-1.5">
            <Clock3 className="w-3.5 h-3.5 text-blue-400" />
            {t("hero.badge2")}
          </span>
          <span className="h-1 w-1 rounded-full bg-zinc-700 hidden sm:inline-block" />
          <span className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            {t("hero.badge3")}
          </span>
        </div>

        {/* Interactive Kanban Board Mockup Preview */}
        <div className="mt-14 w-full max-w-5xl relative">
          <div className="relative rounded-2xl bg-[#111114] border border-zinc-800 overflow-hidden p-4 sm:p-6 text-start">
            {/* Board Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-blue-400 flex-shrink-0">
                  <FolderKanban className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    {t("mockBoard.projectName")}
                  </h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    {t("mockBoard.projectCategory")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {t("mockBoard.liveBadge")}
                </span>
              </div>
            </div>

            {/* Board 3 Columns */}
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Column 1: TODO */}
              <div className="rounded-xl bg-[#0C0C0F] border border-zinc-800/80 p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 pb-2 border-b border-zinc-800/70">
                  <span className="flex items-center gap-1.5">
                    <Circle className="w-3.5 h-3.5 text-sky-400" />
                    {t("mockBoard.todoCol")}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-900 text-[10px] text-zinc-400">
                    1
                  </span>
                </div>

                {/* Card 1 */}
                <div className="rounded-lg bg-[#141418] border border-zinc-800 p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">
                      {t("mockBoard.priorityMedium")}
                    </span>
                    <span className="text-[10px] text-zinc-500">25 Oct</span>
                  </div>
                  <h4 className="text-xs font-semibold text-white leading-snug">
                    {t("mockBoard.task1Title")}
                  </h4>
                  <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                    {t("mockBoard.task1Desc")}
                  </p>
                  <div className="mt-3 pt-2 border-t border-zinc-800/70 flex items-center justify-between text-[11px] text-zinc-400">
                    <div className="h-6 w-6 rounded-md bg-zinc-800 text-[10px] font-semibold text-zinc-200 flex items-center justify-center">
                      SA
                    </div>
                    <span className="flex items-center gap-1 text-[11px] text-zinc-400">
                      <MessageSquare className="w-3 h-3 text-zinc-400" /> 2
                    </span>
                  </div>
                </div>
              </div>

              {/* Column 2: IN PROGRESS */}
              <div className="rounded-xl bg-[#0C0C0F] border border-zinc-800/80 p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 pb-2 border-b border-zinc-800/70">
                  <span className="flex items-center gap-1.5">
                    <Clock3 className="w-3.5 h-3.5 text-amber-400" />
                    {t("mockBoard.inProgressCol")}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-[10px] text-amber-300">
                    1
                  </span>
                </div>

                {/* Card 2 */}
                <div className="rounded-lg bg-[#141418] border border-blue-500/40 p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      {t("mockBoard.priorityUrgent")}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Live
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-white leading-snug">
                    {t("mockBoard.task2Title")}
                  </h4>
                  <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2 leading-relaxed">
                    {t("mockBoard.task2Desc")}
                  </p>
                  <div className="mt-3 pt-2 border-t border-zinc-800/70 flex items-center justify-between text-[11px] text-zinc-400">
                    <div className="flex items-center -space-x-1.5 rtl:space-x-reverse">
                      <div className="h-6 w-6 rounded-md bg-blue-600 text-[10px] font-semibold text-white flex items-center justify-center border border-[#141418]">
                        MK
                      </div>
                      <div className="h-6 w-6 rounded-md bg-zinc-700 text-[10px] font-semibold text-white flex items-center justify-center border border-[#141418]">
                        HB
                      </div>
                    </div>
                    <span className="flex items-center gap-1 text-[11px] text-blue-400 font-semibold">
                      <MessageSquare className="w-3 h-3 text-blue-400" /> 4
                    </span>
                  </div>
                </div>
              </div>

              {/* Column 3: DONE */}
              <div className="rounded-xl bg-[#0C0C0F] border border-zinc-800/80 p-3 flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 pb-2 border-b border-zinc-800/70">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {t("mockBoard.doneCol")}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-[10px] text-emerald-300">
                    1
                  </span>
                </div>

                {/* Card 3 */}
                <div className="rounded-lg bg-[#141418] border border-zinc-800 p-3.5 opacity-90">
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
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <span className="text-xs font-semibold text-blue-400 bg-blue-500/10 px-3 py-1 rounded-md border border-blue-500/20">
            {t("features.tag")}
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white pt-2 leading-snug">
            {t("features.title")}
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            {t("features.subtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuresList.map((item, idx) => (
            <div
              key={idx}
              className="group rounded-xl bg-[#111114] border border-zinc-800/90 hover:border-zinc-700 p-5 sm:p-6 transition-colors text-start"
            >
              <div className="space-y-3">
                <div className="h-9 w-9 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                  {item.icon}
                </div>
                <h3 className="text-sm sm:text-base font-semibold text-white">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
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
        className="py-16 md:py-24 px-4 sm:px-6 lg:px-8 border-t border-zinc-800/80 bg-[#0C0C0F]"
      >
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
            <span className="text-xs font-semibold text-zinc-300 bg-zinc-900 px-3 py-1 rounded-md border border-zinc-800">
              {t("howItWorks.tag")}
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white pt-2 leading-snug">
              {t("howItWorks.title")}
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {t("howItWorks.subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-start">
            {stepsList.map((step, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#111114] border border-zinc-800/90 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xl font-bold text-blue-400 mb-3 font-mono">
                    {step.step}
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">
                    {step.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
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
        <div className="text-center space-y-3 mb-10">
          <span className="text-xs font-semibold text-zinc-300 bg-zinc-900 px-3 py-1 rounded-md border border-zinc-800">
            {t("faq.tag")}
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white pt-2 leading-snug">
            {t("faq.title")}
          </h2>
          <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
            {t("faq.subtitle")}
          </p>
        </div>

        <div className="space-y-2.5">
          {faqsList.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-xl bg-[#111114] border border-zinc-800/90 overflow-hidden text-start"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:bg-zinc-900/50 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-semibold text-white">
                    {faq.q}
                  </span>
                  <div className="h-6 w-6 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center flex-shrink-0 text-zinc-400">
                    {isOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 text-blue-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </div>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-2 text-xs sm:text-sm text-zinc-300 leading-relaxed border-t border-zinc-800/70">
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
        <div className="rounded-2xl bg-[#111114] border border-zinc-800 p-8 sm:p-12 text-center">
          <div className="max-w-xl mx-auto space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
              {t("cta.title")}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {t("cta.subtitle")}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                href={isAuthenticated ? "/dashboard" : "/register"}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors cursor-pointer"
              >
                <span>
                  {isAuthenticated ? t("hero.viewDashboard") : t("cta.button")}
                </span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </Link>
            </div>

            {!isAuthenticated && (
              <p className="text-xs text-zinc-400 pt-1">
                {t("cta.loginPrompt")}{" "}
                <Link
                  href="/login"
                  className="text-blue-400 hover:underline font-semibold"
                >
                  {t("cta.loginLink")}
                </Link>
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-zinc-800/80 bg-[#09090B] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <div className="flex items-center gap-2.5">
            <div className="h-6 w-6 rounded-md bg-blue-600 flex items-center justify-center text-white">
              <Layers className="h-3.5 w-3.5" />
            </div>
            <span className="font-bold text-white">TaskFlow</span>
            <span className="text-zinc-700">|</span>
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
