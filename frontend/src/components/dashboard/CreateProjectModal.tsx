"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  CreateProjectInput,
  createProjectSchema,
} from "@/lib/schemas/project.schema";
import { projectService } from "@/services/project.service";
import { getApiErrorMessage } from "@/lib/api-client";
import { X, FolderKanban, AlignLeft, AlertCircle, Loader2 } from "lucide-react";

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  workspaceId: string;
}

export default function CreateProjectModal({
  isOpen,
  onClose,
  onSuccess,
  workspaceId,
}: CreateProjectModalProps) {
  const t = useTranslations("WorkspacePage.createProjectModal");
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: "",
      description: "",
      workspaceId: workspaceId,
    },
  });

  if (!isOpen) return null;

  const handleClose = () => {
    reset();
    setServerError(null);
    onClose();
  };

  const onSubmit = async (data: CreateProjectInput) => {
    setIsLoading(true);
    setServerError(null);
    try {
      await projectService.createProject({
        ...data,
        workspaceId,
      });
      reset();
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setServerError(getApiErrorMessage(err, t("errorDefault")));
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
      <div className="relative w-full max-w-lg rounded-2xl bg-[#0e111a] border border-white/[0.1] p-6 sm:p-8 shadow-2xl shadow-black/80 z-10 animate-smooth-enter">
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
        {serverError && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-rose-500/10 p-3 text-xs text-rose-300 border border-rose-500/20">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Hidden workspaceId */}
          <input type="hidden" {...register("workspaceId")} value={workspaceId} />

          {/* Project Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              {t("nameLabel")}
            </label>
            <div className="relative flex items-center group">
              <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                <FolderKanban className="w-4 h-4" />
              </div>
              <input
                type="text"
                {...register("name")}
                placeholder={t("namePlaceholder")}
                className={`w-full rounded-xl bg-[#08090e] border ${
                  errors.name
                    ? "border-rose-500/60 focus:border-rose-500"
                    : "border-white/[0.08] hover:border-white/[0.14] focus:border-indigo-500"
                } ps-9.5 pe-4 py-2.5 text-sm text-white placeholder-slate-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20`}
              />
            </div>
            {errors.name && (
              <p className="text-[11px] text-rose-400 pt-0.5">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-300">
              {t("descriptionLabel")}
            </label>
            <div className="relative flex items-start group">
              <div className="pointer-events-none absolute top-3 start-0 flex items-center ps-3 text-slate-500 group-focus-within:text-indigo-400 transition-colors">
                <AlignLeft className="w-4 h-4" />
              </div>
              <textarea
                rows={3}
                {...register("description")}
                placeholder={t("descriptionPlaceholder")}
                className={`w-full rounded-xl bg-[#08090e] border ${
                  errors.description
                    ? "border-rose-500/60 focus:border-rose-500"
                    : "border-white/[0.08] hover:border-white/[0.14] focus:border-indigo-500"
                } ps-9.5 pe-4 py-2.5 text-sm text-white placeholder-slate-600 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none`}
              />
            </div>
            {errors.description && (
              <p className="text-[11px] text-rose-400 pt-0.5">
                {errors.description.message}
              </p>
            )}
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
