import type { Comment, NewCommentField } from "@/lib/api/schemas";

export type SubmittedComment = Comment & { key: string };

export type FieldErrors = Partial<Record<NewCommentField, string[]>>;

export type CommentFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: FieldErrors;
  /** Echoed back on error so the form keeps what the user typed. */
  values?: Partial<Record<NewCommentField, string>>;
  /** Comments sent in this session. jsonplaceholder does not persist them. */
  submitted: SubmittedComment[];
};

export const initialCommentFormState: CommentFormState = { status: "idle", submitted: [] };
