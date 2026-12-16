"use client";

import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";
import { type FormEvent, type ReactNode, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { COMMENT_LIMITS, type NewCommentField, newCommentSchema } from "@/lib/api/schemas";
import { cn } from "@/lib/utils";

import { CommentItem } from "./comment-item";
import type { CommentFormState, FieldErrors } from "./types";

type CommentFormProps = {
  action: (formData: FormData) => void;
  state: CommentFormState;
  isPending: boolean;
};

const FIELD_ORDER: NewCommentField[] = ["name", "email", "body"];

export function CommentForm({ action, state, isPending }: CommentFormProps) {
  // Client-side errors come from the same zod schema the server uses: instant feedback, no
  // round trip, and an invalid form never reaches the action (so React doesn't reset it).
  const [clientErrors, setClientErrors] = useState<FieldErrors | null>(null);
  const errors: FieldErrors =
    clientErrors ?? (state.status === "error" ? state.fieldErrors : undefined) ?? {};

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const result = newCommentSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (result.success) {
      setClientErrors(null);
      return;
    }
    event.preventDefault();
    const fieldErrors = z.flattenError(result.error).fieldErrors;
    setClientErrors(fieldErrors);
    const firstInvalid = FIELD_ORDER.find((field) => fieldErrors[field]?.length);
    const element = firstInvalid ? form.elements.namedItem(firstInvalid) : null;
    if (element instanceof HTMLElement) element.focus();
  }

  function clearError(field: NewCommentField) {
    setClientErrors((current) => {
      if (!current?.[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  /** Wires an input to its error message for assistive tech. */
  function fieldProps(field: NewCommentField) {
    const invalid = Boolean(errors[field]?.length);
    return {
      id: field,
      name: field,
      defaultValue: state.values?.[field],
      onChange: () => clearError(field),
      "aria-invalid": invalid || undefined,
      "aria-describedby": invalid ? `${field}-error` : undefined,
    };
  }

  const hasClientErrors = Boolean(clientErrors && Object.keys(clientErrors).length);

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="text-lg">Leave a comment</h2>
        </CardTitle>
        <CardDescription>
          JSONPlaceholder accepts comments but doesn&apos;t store them, so yours stays on this page
          until you reload it.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          action={action}
          onSubmit={handleSubmit}
          noValidate
          className="relative space-y-4"
          data-testid="comment-form"
        >
          <PendingComment />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field field="name" label="Name" error={errors.name?.[0]}>
              <Input
                {...fieldProps("name")}
                autoComplete="name"
                required
                minLength={COMMENT_LIMITS.name.min}
                maxLength={COMMENT_LIMITS.name.max}
              />
            </Field>
            <Field field="email" label="Email" error={errors.email?.[0]}>
              <Input
                {...fieldProps("email")}
                type="email"
                autoComplete="email"
                required
                maxLength={COMMENT_LIMITS.email.max}
              />
            </Field>
          </div>

          <Field field="body" label="Comment" error={errors.body?.[0]}>
            <Textarea
              {...fieldProps("body")}
              required
              rows={4}
              minLength={COMMENT_LIMITS.body.min}
              maxLength={COMMENT_LIMITS.body.max}
            />
          </Field>

          {/* Honeypot: invisible to people and assistive tech, tempting for naive bots. */}
          <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
            <label htmlFor="website">Website</label>
            <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>

          <noscript>
            <p className="text-sm text-muted-foreground">
              Posting a comment needs JavaScript. Reading works without it.
            </p>
          </noscript>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <FormStatus
              message={
                hasClientErrors
                  ? "Please fix the highlighted fields."
                  : isPending
                    ? undefined
                    : state.message
              }
              isError={hasClientErrors || state.status === "error"}
            />
            <SubmitButton />
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Field({
  field,
  label,
  error,
  children,
}: {
  field: NewCommentField;
  label: string;
  error: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={field}>{label}</Label>
      {children}
      {error && (
        <p id={`${field}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Optimistic preview: while the action runs, show the comment that is being sent. */
function PendingComment() {
  const { pending, data } = useFormStatus();
  if (!pending || !data) return null;
  return (
    <CommentItem
      name={String(data.get("name") ?? "")}
      email={String(data.get("email") ?? "")}
      body={String(data.get("body") ?? "")}
      variant="pending"
    />
  );
}

const subscribeNever = () => () => {};

/**
 * Disabled until hydration. The comments page is static, and jsonplaceholder doesn't store
 * comments, so a plain HTML form post could not show the result: Next.js answers it with the
 * cached page. With JavaScript the action result comes back to the client and joins the list.
 */
function SubmitButton() {
  const { pending } = useFormStatus();
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  return (
    <Button type="submit" disabled={pending || !hydrated} className="sm:min-w-36">
      {pending && <Loader2 aria-hidden className="animate-spin" />}
      {pending ? "Sending…" : "Post comment"}
    </Button>
  );
}

function FormStatus({ message, isError }: { message: string | undefined; isError: boolean }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        "flex min-h-9 flex-1 items-center gap-2 text-sm",
        isError ? "text-destructive" : "text-foreground",
      )}
      data-testid="comment-form-status"
    >
      {message && (
        <>
          {isError ? (
            <CircleAlert aria-hidden className="size-4 shrink-0" />
          ) : (
            <CircleCheck aria-hidden className="size-4 shrink-0 text-primary" />
          )}
          {message}
        </>
      )}
    </p>
  );
}
