// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CommentForm } from "./comment-form";
import { type CommentFormState, initialCommentFormState } from "./types";

function setup(state: CommentFormState = initialCommentFormState) {
  const action = vi.fn<(formData: FormData) => void>();
  render(<CommentForm action={action} state={state} isPending={false} />);
  return { action, user: userEvent.setup() };
}

describe("CommentForm", () => {
  it("shows schema errors on submit and does not call the action", async () => {
    const { action, user } = setup();

    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(action).not.toHaveBeenCalled();
    expect(screen.getByText("Name must be at least 2 characters")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(
      "Name must be at least 2 characters",
    );
    expect(screen.getByLabelText("Name")).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Please fix the highlighted fields.");
  });

  it("clears a field's error as soon as the user edits it", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    await user.type(screen.getByLabelText("Name"), "Ada");

    expect(screen.queryByText("Name must be at least 2 characters")).not.toBeInTheDocument();
    expect(screen.getByText("Enter a valid email")).toBeInTheDocument();
  });

  it("calls the action with the form data when valid", async () => {
    const { action, user } = setup();

    await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
    await user.type(screen.getByLabelText("Email"), "ada@example.com");
    await user.type(screen.getByLabelText("Comment"), "Analytical engines are neat.");
    await user.click(screen.getByRole("button", { name: "Post comment" }));

    expect(action).toHaveBeenCalledOnce();
    const data = action.mock.calls[0]?.[0];
    expect(Object.fromEntries(data ?? [])).toMatchObject({
      name: "Ada Lovelace",
      email: "ada@example.com",
      body: "Analytical engines are neat.",
      website: "",
    });
  });

  it("restores typed values and shows server errors from the action state", () => {
    setup({
      status: "error",
      message: "We couldn't publish your comment. Please try again.",
      values: { name: "Ada", email: "ada@example.com", body: "Kept text" },
      submitted: [],
    });

    expect(screen.getByLabelText("Comment")).toHaveValue("Kept text");
    expect(screen.getByRole("status")).toHaveTextContent("couldn't publish");
  });
});
