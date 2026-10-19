import { apiClient } from "@/lib/api-client";
import type { CreateCommentInput } from "@/lib/schemas/comment.schema";

export interface CommentUser {
  id: string;
  name: string;
  email: string;
}

export interface Comment {
  id: string;
  content: string;
  taskId: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user?: CommentUser;
}

export const commentService = {
  createComment: async (data: CreateCommentInput): Promise<Comment> => {
    const response = await apiClient.post<{
      status: string;
      data: { comment: Comment } | Comment;
    }>("/comments/create", data);

    const payload = response.data.data;
    return (payload as any).comment || payload;
  },

  getTaskComments: async (taskId: string): Promise<Comment[]> => {
    const response = await apiClient.get<{
      status: string;
      data: { comments: Comment[] } | Comment[];
    }>(`/comments/task/${taskId}`);

    const payload = response.data.data;
    return (payload as any).comments || payload;
  },

  deleteComment: async (commentId: string): Promise<void> => {
    await apiClient.delete(`/comments/${commentId}`);
  },
};
