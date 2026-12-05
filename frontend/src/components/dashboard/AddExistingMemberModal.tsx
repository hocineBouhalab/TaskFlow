"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { dashboardService } from "@/services/dashboard.service";
import { getApiErrorMessage } from "@/lib/api-client";
import { X, Mail, Shield, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

interface AddExistingMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  workspaceId: string;
}

export default function AddExistingMemberModal({
  isOpen,
  onClose,
  onSuccess,
  workspaceId,
}: AddExistingMemberModalProps) {
  const t = useTranslations("WorkspacePage.addExistingMemberModal");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setEmail("");
    setRole("MEMBER");
    setError(null);
    setSuccess(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await dashboardService.addMemberToWorkspace(workspaceId, {
        email: email.trim(),
        role,
      });
      setSuccess(t("success"));
      setTimeout(() => {
        handleClose();
        onSuccess();
      }, 1200);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t("errorDefault")));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={handleClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-md transition-opacity animate-fadeIn"
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-md rounded-2xl bg-[#0e111a] border border-white/[0.1] p-6 sm:p-8 shadow-2xl shadow-black/80 z-10 animate-smooth-enter">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white tracking-tight">
              {t("title")}
            </h2>
            <p className="text-xs text-slate-400">
              {t("subtitle")}
            </p>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-rose-500/10 p-3 text-xs text-rose-300 border border-rose-500/20">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-300 border border-emerald-500/20">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              {t("emailLabel")}
            </label>
            <div className="relative flex items-center group">
              <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                dir="ltr"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("emailPlaceholder")}
                className="w-full rounded-xl bg-[#08090e] border border-white/[0.08] hover:border-white/[0.14] focus:border-indigo-500 ps-9.5 pe-4 py-2.5 text-sm text-white placeholder-slate-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-left"
              />
            </div>
          </div>

          {/* Role selection */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              {t("roleLabel")}
            </label>
            <div className="relative flex items-center group">
              <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                <Shield className="w-4 h-4" />
              </div>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl bg-[#08090e] border border-white/[0.08] hover:border-white/[0.14] focus:border-indigo-500 ps-9.5 pe-4 py-2.5 text-sm text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 cursor-pointer"
              >
                <option value="MEMBER" className="bg-[#0e111a] text-white">
                  {t("roleMember")}
                </option>
                <option value="PROJECT_MANAGER" className="bg-[#0e111a] text-white">
                  {t("roleManager")}
                </option>
              </select>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors"
            >
              {t("cancel")}
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] font-semibold text-xs text-white shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>{t("submitting")}</span>
                </>
              ) : (
                <span>{t("submit")}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
