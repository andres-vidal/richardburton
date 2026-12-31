import type { Meta, StoryObj } from "@storybook/react";
import { expect, fn, userEvent, within } from "storybook/test";

import DraftNotice from "./DraftNotice";

const meta = {
  title: "Components/Draft notice",
  component: DraftNotice,
  args: {
    message:
      "Check this draft before saving. It is a machine translation, and it does not keep bold, italics or the text of links.",
    onUndo: fn(),
  },
  decorators: [
    // White background: the notice sits in the white edit form and dialogs.
    (Story) => (
      <div className="p-6 w-lg max-w-full bg-white rounded-lg border border-gray-200">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof DraftNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A draft that can be undone: what to check, and the button that undoes it.
 * The play test presses the button.
 */
export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("status")).toHaveTextContent(
      /Check this draft/,
    );
    await userEvent.click(canvas.getByRole("button", { name: "Undo draft" }));
    await expect(args.onUndo).toHaveBeenCalledTimes(1);
  },
};

/** A draft that was edited, which cannot be undone: the notice has no button. */
export const Edited: Story = {
  args: { onUndo: undefined },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button")).toBeNull();
  },
};
