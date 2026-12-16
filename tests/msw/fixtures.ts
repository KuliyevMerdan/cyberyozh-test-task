import type { Comment, Post } from "@/lib/api/schemas";

/** Deterministic stand-in for jsonplaceholder's 100 posts and 5 comments per post. */
export const fixturePosts: Post[] = Array.from({ length: 100 }, (_, index) => {
  const id = index + 1;
  return {
    userId: Math.ceil(id / 10),
    id,
    title: `Post title ${id}`,
    body: `Body of post ${id}.\nSecond line of post ${id}.`,
  };
});

export const fixtureComments: Comment[] = fixturePosts.flatMap((post) =>
  Array.from({ length: 5 }, (_, index) => {
    const id = (post.id - 1) * 5 + index + 1;
    return {
      postId: post.id,
      id,
      name: `Comment ${id}`,
      email: `user${id}@example.com`,
      body: `Comment body ${id}`,
    };
  }),
);
