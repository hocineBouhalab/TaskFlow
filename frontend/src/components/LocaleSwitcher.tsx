"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
import { Globe } from "lucide-react";

export default function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  const toggleLocale = () => {
    const nextLocale = locale === "ar" ? "en" : "ar";
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <button
      onClick={toggleLocale}
      type="button"
      className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-300 bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 hover:border-white/20 backdrop-blur-md transition-all duration-200 cursor-pointer shadow-sm hover:shadow"
      title={locale === "ar" ? "Switch to English" : "التحويل إلى العربية"}
    >
      <Globe className="w-3.5 h-3.5 text-indigo-400" />
      <span className="tracking-wide">
        {locale === "ar" ? "English" : "العربية"}
      </span>
      <span className="text-[10px] uppercase font-bold text-slate-400 bg-white/10 px-1.5 py-0.5 rounded">
        {locale === "ar" ? "EN" : "AR"}
      </span>
    </button>
  );
}
