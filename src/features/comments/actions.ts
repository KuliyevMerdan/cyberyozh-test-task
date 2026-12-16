"use server";

import { z } from "zod";

import { createComment } from "@/lib/api/jsonplaceholder";
import { getPost } from "@/lib/api/queries";
import { commentSchema, type NewCommentField, newCommentSchema } from "@/lib/api/schemas";

import type { CommentFormState, SubmittedComment } from "./types";

/** How many comments sent in one visit the form keeps showing. */
const MAX_SUBMITTED = 50;

/*
 * The previous state comes back from the client with every submission, so it is as untrusted
 * as the form fields: keep only well-formed comments and cap the list, so a crafted request
 * cannot make the server echo arbitrary data or an ever-growing payload.
 */
const submittedSchema = z
  .array(commentSchema.extend({ key: z.string().min(1).max(64) }))
  .catch([])
  .transform((list) => list.slice(-(MAX_SUBMITTED - 1)));

function text(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value : "";
}

/**
 * Server Function behind the comment form, used with `useActionState`: the returned state
 * carries the published comment back to the client, which appends it to the list.
 *
 * Everything that reaches a Server Function is untrusted input, including the bound postId and
 * the previous state: both travel through the client. Next.js additionally rejects cross-origin
 * calls by comparing Origin with Host (CSRF protection for Server Actions).
 */
export async function submitComment(
  postId: number,
  previous: CommentFormState,
  formData: FormData,
): Promise<CommentFormState> {
  const submitted: SubmittedComment[] = submittedSchema.parse(previous?.submitted);
  const values: Record<NewCommentField, string> = {
    name: text(formData.get("name")),
    email: text(formData.get("email")),
    body: text(formData.get("body")),
  };

  // Honeypot: the field is hidden from people; a bot that fills it gets a fake success.
  if (text(formData.get("website")) !== "") {
    return { status: "success", message: "Comment published.", submitted };
  }

  const id = z.number().int().positive().safeParse(postId);
  if (!id.success || !(await getPost(id.data))) {
    return { status: "error", message: "This post does not exist.", values, submitted };
  }

  const parsed = newCommentSchema.safeParse(values);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
      submitted,
    };
  }

  try {
    const created = await createComment(id.data, parsed.data);
    return {
      status: "success",
      message: "Comment published.",
      // jsonplaceholder answers id 501 for every new comment: give each one our own key.
      submitted: [...submitted, { ...created, key: crypto.randomUUID() }],
    };
  } catch (error) {
    console.error("[submitComment] upstream failure", error);
    return {
      status: "error",
      message: "We couldn't publish your comment. Please try again.",
      values,
      submitted,
    };
  }
}
