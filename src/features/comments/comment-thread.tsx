"use client";

import { useActionState } from "react";

import type { Comment } from "@/lib/api/schemas";

import { submitComment } from "./actions";
import { CommentForm } from "./comment-form";
import { CommentItem } from "./comment-item";
import { initialCommentFormState } from "./types";

type CommentThreadProps = {
  postId: number;
  comments: Comment[];
};

/** The list and the form share one action state: a published comment joins the list at once. */
export function CommentThread({ postId, comments }: CommentThreadProps) {
  const [state, formAction, isPending] = useActionState(
    submitComment.bind(null, postId),
    initialCommentFormState,
  );
  const count = comments.length + state.submitted.length;

  return (
    <section aria-labelledby="comments-heading" className="space-y-6">
      <h2 id="comments-heading" className="text-xl font-semibold tracking-tight">
        {count} {count === 1 ? "comment" : "comments"}
      </h2>

      {count === 0 && <p className="text-muted-foreground">No comments yet. Be the first!</p>}

      <ol className="space-y-3" data-testid="comment-list">
        {comments.map((comment) => (
          <li key={comment.id}>
            <CommentItem name={comment.name} email={comment.email} body={comment.body} />
          </li>
        ))}
        {state.submitted.map((comment) => (
          <li key={comment.key}>
            <CommentItem
              name={comment.name}
              email={comment.email}
              body={comment.body}
              variant="new"
            />
          </li>
        ))}
      </ol>

      <CommentForm action={formAction} state={state} isPending={isPending} />
    </section>
  );
}
