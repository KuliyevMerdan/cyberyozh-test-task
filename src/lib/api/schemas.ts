import { z } from "zod";

/*
 * Runtime contracts for jsonplaceholder. A third-party API is an untrusted boundary:
 * TypeScript types alone would only describe what we hope arrives, zod checks it.
 */

export const postSchema = z.object({
  userId: z.number().int(),
  id: z.number().int().positive(),
  title: z.string(),
  body: z.string(),
});
export type Post = z.infer<typeof postSchema>;

export const commentSchema = z.object({
  // POST /posts/{id}/comments echoes postId from the URL as a string ("3"), GET returns a number.
  postId: z.coerce.number().int().positive(),
  id: z.number().int(),
  name: z.string(),
  email: z.string(),
  body: z.string(),
});
export type Comment = z.infer<typeof commentSchema>;

export const COMMENT_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 254 },
  body: { min: 5, max: 1000 },
} as const;

/** What the comment form sends. The same schema validates on the client and on the server. */
export const newCommentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(COMMENT_LIMITS.name.min, `Name must be at least ${COMMENT_LIMITS.name.min} characters`)
    .max(COMMENT_LIMITS.name.max, `Name must be at most ${COMMENT_LIMITS.name.max} characters`),
  email: z
    .string()
    .trim()
    .max(COMMENT_LIMITS.email.max, "Email is too long")
    .pipe(z.email("Enter a valid email")),
  body: z
    .string()
    .trim()
    .min(COMMENT_LIMITS.body.min, `Comment must be at least ${COMMENT_LIMITS.body.min} characters`)
    .max(COMMENT_LIMITS.body.max, `Comment must be at most ${COMMENT_LIMITS.body.max} characters`),
});
export type NewComment = z.infer<typeof newCommentSchema>;
export type NewCommentField = keyof NewComment;
