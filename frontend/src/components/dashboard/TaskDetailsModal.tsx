"use client";

import { useEffect, useState, useRef } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Task, TaskPriority, TaskStatus } from "@/services/task.service";
import { commentService, Comment } from "@/services/comments.service";
import { getApiErrorMessage } from "@/lib/api-client";
import { getSocket } from "@/lib/socket";
import useAuthStore from "@/stores/auth.store";
import {
  X,
  MessageSquare,
  Calendar,
  Clock,
  Trash2,
  Send,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Circle,
  Clock3,
  ClipboardCheck,
  Flag,
  FileText,
} from "lucide-react";

interface TaskDetailsModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  userWorkspaceRole?: string;
}

export default function TaskDetailsModal({
  task,
  isOpen,
  onClose,
  userWorkspaceRole,
}: TaskDetailsModalProps) {
  if (!isOpen || !task) return null;

  return (
    <TaskDetailsContent
      key={task.id}
      task={task}
      onClose={onClose}
      userWorkspaceRole={userWorkspaceRole}
    />
  );
}

function TaskDetailsContent({
  task,
  onClose,
  userWorkspaceRole,
}: {
  task: Task;
  onClose: () => void;
  userWorkspaceRole?: string;
}) {
  const t = useTranslations("ProjectPage.taskDetailsModal");
  const tp = useTranslations("ProjectPage.priorities");
  const tc = useTranslations("ProjectPage.columns");
  const locale = useLocale();
  const { user } = useAuthStore();

  const [comments, setComments] = useState<Comment[]>([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [isPosting, setIsPosting] = useState(false);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const commentsEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Comments & Listen to Sockets
  useEffect(() => {
    let isMounted = true;

    commentService
      .getTaskComments(task.id)
      .then((data) => {
        if (isMounted) {
          setComments(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error("Failed to load comments", err);
        }
      })
      .finally(() => {
        if (isMounted) setLoadingComments(false);
      });

    // Real-time socket listener
    const socket = getSocket();

    const handleCommentCreated = ({ comment }: { comment: Comment }) => {
      if (comment.taskId === task.id) {
        setComments((prev) => {
          if (prev.some((c) => c.id === comment.id)) return prev;
          return [...prev, comment];
        });
        setTimeout(() => {
          commentsEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    };

    const handleCommentDeleted = ({ commentId }: { commentId: string }) => {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    };

    socket.on("comment_created", handleCommentCreated);
    socket.on("comment_deleted", handleCommentDeleted);

    return () => {
      isMounted = false;
      socket.off("comment_created", handleCommentCreated);
      socket.off("comment_deleted", handleCommentDeleted);
    };
  }, [task.id]);

  // Priority badge styling
  const priorityConfig: Record<
    TaskPriority,
    { label: string; bg: string; text: string; border: string }
  > = {
    URGENT: {
      label: tp("urgent"),
      bg: "bg-red-500/10",
      text: "text-red-400",
      border: "border-red-500/20",
    },
    HIGH: {
      label: tp("high"),
      bg: "bg-rose-500/10",
      text: "text-rose-400",
      border: "border-rose-500/20",
    },
    MEDIUM: {
      label: tp("medium"),
      bg: "bg-amber-500/10",
      text: "text-amber-400",
      border: "border-amber-500/20",
    },
    LOW: {
      label: tp("low"),
      bg: "bg-emerald-500/10",
      text: "text-emerald-400",
      border: "border-emerald-500/20",
    },
  };

  const statusConfig: Record<
    TaskStatus,
    { label: string; icon: React.ReactNode; color: string }
  > = {
    TODO: {
      label: tc("todo"),
      icon: <Circle className="w-3.5 h-3.5 text-sky-400" />,
      color: "text-sky-300 bg-sky-500/10 border-sky-500/20",
    },
    IN_PROGRESS: {
      label: tc("inProgress"),
      icon: <Clock3 className="w-3.5 h-3.5 text-amber-400" />,
      color: "text-amber-300 bg-amber-500/10 border-amber-500/20",
    },
    IN_REVIEW: {
      label: tc("inReview"),
      icon: <ClipboardCheck className="w-3.5 h-3.5 text-violet-400" />,
      color: "text-violet-300 bg-violet-500/10 border-violet-500/20",
    },
    DONE: {
      label: tc("done"),
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
      color: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
    },
  };

  const pConfig = priorityConfig[task.priority] || priorityConfig.MEDIUM;
  const sConfig = statusConfig[task.status] || statusConfig.TODO;

  // Due date & Overdue check
  const isOverdue =
    task.dueDate &&
    task.status !== "DONE" &&
    new Date(task.dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  const formattedDueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString(
        locale === "ar" ? "ar-EG" : "en-US",
        { month: "short", day: "numeric", year: "numeric" },
      )
    : null;

  const formattedCreatedAt = new Date(task.createdAt).toLocaleDateString(
    locale === "ar" ? "ar-EG" : "en-US",
    { month: "short", day: "numeric", year: "numeric" },
  );

  // Send Comment handler
  const handleSendComment = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newComment.trim() || isPosting) return;

    const content = newComment.trim();
    setIsPosting(true);
    setError(null);

    try {
      const created = await commentService.createComment({
        taskId: task.id,
        content,
      });

      // Optimistic update if socket hasn't arrived yet
      setComments((prev) => {
        if (prev.some((c) => c.id === created.id)) return prev;
        return [
          ...prev,
          {
            ...created,
            user: created.user || {
              id: user?.id || "",
              name: user?.name || user?.username || "You",
              email: user?.email || "",
            },
          },
        ];
      });

      setNewComment("");
      setTimeout(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "فشل إرسال التعليق"));
    } finally {
      setIsPosting(false);
    }
  };

  // Delete Comment handler
  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm(t("deleteCommentConfirm"))) return;

    setDeletingCommentId(commentId);
    try {
      await commentService.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err: unknown) {
      alert(getApiErrorMessage(err, "فشل حذف التعليق"));
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSendComment();
    }
  };

  const isWorkspaceAdmin =
    userWorkspaceRole === "WORKSPACE_ADMIN" ||
    userWorkspaceRole === "PROJECT_MANAGER";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-3xl rounded-2xl bg-[#0c0e17] border border-white/10 p-5 sm:p-7 shadow-2xl shadow-black/90 backdrop-blur-2xl z-10 animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Status Badge */}
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${sConfig.color}`}
            >
              {sConfig.icon}
              <span>{sConfig.label}</span>
            </span>

            {/* Priority Badge */}
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${pConfig.bg} ${pConfig.text} ${pConfig.border}`}
            >
              <Flag className="w-3 h-3 me-1" />
              <span>{pConfig.label}</span>
            </span>

            {/* Due date badge */}
            {formattedDueDate && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                  isOverdue
                    ? "bg-rose-500/10 text-rose-400 border-rose-500/25"
                    : "bg-white/[0.04] text-slate-300 border-white/[0.08]"
                }`}
              >
                <Calendar className="w-3 h-3 text-indigo-400" />
                <span>
                  {t("dueDate")}: {formattedDueDate}
                </span>
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer flex-shrink-0"
            title={t("close")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto pr-1 py-4 space-y-6">
          {/* Task Title */}
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug">
              {task.title}
            </h2>
          </div>

          {/* Description Section */}
          <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
            <h4 className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-indigo-400" />
              <span>{t("description")}</span>
            </h4>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
              {task.description || (
                <span className="text-slate-500 italic">
                  {t("noDescription")}
                </span>
              )}
            </p>
          </div>

          {/* Metadata Grid (Assignee, Creator, CreatedAt) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Assignee Card */}
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white uppercase shadow-sm flex-shrink-0">
                {task.assignee ? task.assignee.name.charAt(0) : "?"}
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] text-slate-400 font-medium">
                  {t("assignee")}
                </span>
                <span className="block text-xs font-semibold text-white truncate">
                  {task.assignee ? task.assignee.name : "غير معيّن"}
                </span>
              </div>
            </div>

            {/* Creator Card */}
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center gap-3">
              <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-xs font-bold text-white uppercase shadow-sm flex-shrink-0">
                {task.creator ? task.creator.name.charAt(0) : "U"}
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] text-slate-400 font-medium">
                  {t("creator")}
                </span>
                <span className="block text-xs font-semibold text-white truncate">
                  {task.creator ? task.creator.name : "عضو"}
                </span>
              </div>
            </div>

            {/* Created At Card */}
            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-indigo-400 flex-shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[11px] text-slate-400 font-medium">
                  {t("createdAt")}
                </span>
                <span className="block text-xs font-semibold text-white truncate">
                  {formattedCreatedAt}
                </span>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="pt-2 border-t border-white/[0.06]" />

          {/* Comments Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-400" />
                <span>{t("commentsTitle")}</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                  {comments.length}
                </span>
              </h3>
            </div>

            {/* Comments Feed */}
            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {loadingComments ? (
                <div className="flex items-center justify-center py-8 gap-2 text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>جاري تحميل التعليقات...</span>
                </div>
              ) : comments.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-white/[0.08] text-center text-xs text-slate-500">
                  {t("noComments")}
                </div>
              ) : (
                comments.map((comment) => {
                  const isAuthor = comment.userId === user?.id;
                  const canDelete = isAuthor || isWorkspaceAdmin;

                  const commentDate = new Date(
                    comment.createdAt,
                  ).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <div
                      key={comment.id}
                      className="group p-3.5 rounded-xl bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] transition-colors flex items-start gap-3"
                    >
                      {/* Avatar */}
                      <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-600 flex items-center justify-center text-[11px] font-bold text-white uppercase shadow-sm flex-shrink-0">
                        {comment.user?.name ? comment.user.name.charAt(0) : "U"}
                      </div>

                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-200">
                              {comment.user?.name || "عضو فريق"}
                            </span>
                            <span className="text-[10px] text-slate-500">
                              {commentDate}
                            </span>
                          </div>

                          {canDelete && (
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              disabled={deletingCommentId === comment.id}
                              className="text-slate-500 hover:text-rose-400 p-1 rounded-md hover:bg-rose-500/10 transition-colors opacity-0 group-hover:opacity-100 disabled:opacity-50 cursor-pointer"
                              title={t("deleteComment")}
                            >
                              {deletingCommentId === comment.id ? (
                                <Loader2 className="w-3 h-3 animate-spin text-rose-400" />
                              ) : (
                                <Trash2 className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {comment.content}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={commentsEndRef} />
            </div>

            {/* Error message */}
            {error && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* New Comment Input Box */}
            <form onSubmit={handleSendComment} className="relative mt-2">
              <textarea
                rows={2}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t("commentPlaceholder")}
                className="w-full px-3.5 py-2.5 pr-24 rtl:pr-3.5 rtl:pl-24 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none"
              />

              <div className="absolute right-2.5 rtl:right-auto rtl:left-2.5 bottom-2.5">
                <button
                  type="submit"
                  disabled={!newComment.trim() || isPosting}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition-all duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {isPosting ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>{t("sendingComment")}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3 h-3 rtl:rotate-180" />
                      <span>{t("sendComment")}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
