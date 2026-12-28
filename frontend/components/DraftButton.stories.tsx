import type { Meta, StoryObj } from "@storybook/react";
import { ComponentProps, FC, useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import {
  installFakeTranslator,
  installWaitingTranslator,
  releaseTranslator,
} from "test/translator";

import DraftButton from "./DraftButton";

const meta = {
  title: "Components/Draft button",
  component: DraftButton,
  args: {
    label: "Draft the notes from Portuguese",
    from: "pt",
    to: "en",
    texts: ["Um clássico do regionalismo.", "Reeditado em 1922."],
    onDrafted: fn(),
  },
  decorators: [
    // White background: the button sits in the white edit form and dialogs.
    (Story) => (
      <div className="p-6 bg-white rounded-lg border border-gray-200">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof DraftButton>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * A browser that can translate: the button names the language it drafts
 * from. The play test presses it, checks that it shows the model downloading
 * and then drafting, and that the translations reach `onDrafted` in order.
 */
export const Default: Story = {
  beforeEach: installFakeTranslator,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    );
    await expect(
      await canvas.findByRole("button", {
        name: /Downloading the translation model/,
      }),
    ).toHaveAttribute("aria-busy", "true");

    await waitFor(() =>
      expect(args.onDrafted).toHaveBeenCalledWith([
        "[en] Um clássico do regionalismo.",
        "[en] Reeditado em 1922.",
      ]),
    );
    await expect(
      canvas.getByRole("button", { name: "Draft the notes from Portuguese" }),
    ).toBeEnabled();
  },
};

/** Nothing to translate: every text is blank, so the button is disabled. */
export const NothingToDraft: Story = {
  beforeEach: installFakeTranslator,
  args: { texts: ["", "  "] },
  play: async ({ canvasElement }) => {
    await expect(
      await within(canvasElement).findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    ).toBeDisabled();
  },
};

/**
 * A draft that would replace text already written asks first. The play test
 * cancels, checks that nothing was drafted, then confirms and checks the
 * draft.
 */
export const Replacing: Story = {
  beforeEach: installFakeTranslator,
  args: {
    replacing: {
      title: "Replace the notes in English?",
      message:
        "The draft takes the place of the notes in English that are here now. You can still edit it before saving.",
    },
  },
  play: async ({ args, canvasElement }) => {
    const button = await within(canvasElement).findByRole("button", {
      name: "Draft the notes from Portuguese",
    });

    await userEvent.click(button);
    await userEvent.click(
      within(
        await screen.findByRole("dialog", {
          name: "Replace the notes in English?",
        }),
      ).getByRole("button", { name: "Cancel" }),
    );
    await expect(args.onDrafted).not.toHaveBeenCalled();

    await userEvent.click(button);
    await userEvent.click(
      within(
        await screen.findByRole("dialog", {
          name: "Replace the notes in English?",
        }),
      ).getByRole("button", { name: "Replace" }),
    );
    await waitFor(() => expect(args.onDrafted).toHaveBeenCalledTimes(1));
  },
};

/**
 * Keeps the text of the tab the draft goes to, in an input, and asks before
 * replacing it only while the input holds text, as an editor does.
 */
const WithATarget: FC<ComponentProps<typeof DraftButton>> = (args) => {
  const [written, setWritten] = useState("");

  return (
    <div className="flex flex-col gap-3 items-end">
      <input
        aria-label="Notes in English"
        value={written}
        onChange={(event) => setWritten(event.target.value)}
        className="px-2 py-1 text-sm rounded border border-gray-300"
      />
      <DraftButton
        {...args}
        replacing={
          written === ""
            ? undefined
            : {
                title: "Replace the notes in English?",
                message:
                  "The draft takes the place of the notes in English that are here now. You can still edit it before saving.",
              }
        }
        onDrafted={(translations) => {
          setWritten(translations.join(" "));
          args.onDrafted(translations);
        }}
      />
    </div>
  );
};

/**
 * Text written in the tab while the draft was being made is not replaced
 * without asking. The play test presses the button while the tab is empty,
 * types in the tab before the model has arrived, and checks that the draft
 * then asks. It cancels and checks that the typed text is kept, then drafts
 * again and replaces it.
 */
export const WrittenMeanwhile: Story = {
  render: (args) => <WithATarget {...args} />,
  beforeEach: installWaitingTranslator,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const target = canvas.getByRole("textbox", { name: "Notes in English" });

    await userEvent.click(
      await canvas.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    );
    await userEvent.type(target, "Typed by hand.");
    releaseTranslator();

    await userEvent.click(
      within(
        await screen.findByRole("dialog", {
          name: "Replace the notes in English?",
        }),
      ).getByRole("button", { name: "Cancel" }),
    );
    await expect(args.onDrafted).not.toHaveBeenCalled();
    await expect(target).toHaveValue("Typed by hand.");

    await userEvent.click(
      await canvas.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    );
    await userEvent.click(
      within(
        await screen.findByRole("dialog", {
          name: "Replace the notes in English?",
        }),
      ).getByRole("button", { name: "Replace" }),
    );
    await waitFor(() => expect(args.onDrafted).toHaveBeenCalledTimes(1));
    await expect(target).toHaveValue(
      "[en] Um clássico do regionalismo. [en] Reeditado em 1922.",
    );
  },
};

/**
 * A draft that fails says so under the button, and passes nothing on. The
 * play test makes the fake translator fail and checks the message.
 */
export const Failed: Story = {
  beforeEach: () => {
    const uninstall = installFakeTranslator();
    const translator = (self as unknown as { Translator: { create: unknown } })
      .Translator;

    translator.create = async () => {
      throw new Error("The model could not be downloaded.");
    };

    return uninstall;
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    );

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "The draft could not be made. Try again.",
    );
    await expect(args.onDrafted).not.toHaveBeenCalled();
  },
};

/**
 * A browser without the Translator API, such as Firefox or Safari: the button
 * is disabled, and a hint beside it says which browsers can draft. The play
 * test checks the button and reads the hint.
 */
export const WithoutTheTranslatorApi: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    ).toBeDisabled();

    await userEvent.hover(
      canvas.getByRole("button", { name: "About drafting in this browser" }),
    );
    await expect(
      await screen.findByText(
        "This browser cannot draft a translation. Chrome and Edge on a computer can, at no cost.",
      ),
    ).toBeVisible();
  },
};

/** The button, and a button that closes it, as a dialog closes on Cancel. */
const UntilClosed: FC<ComponentProps<typeof DraftButton>> = (args) => {
  const [open, setOpen] = useState(true);

  return open ? (
    <div className="flex gap-3 items-center">
      <button type="button" onClick={() => setOpen(false)}>
        Close
      </button>
      <DraftButton {...args} />
    </div>
  ) : (
    <p>Closed</p>
  );
};

/**
 * A draft whose button is closed before the translations are ready is
 * discarded. The play test presses the button, closes it, lets the translator
 * finish, and checks that `onDrafted` is not called.
 */
export const ClosedMeanwhile: Story = {
  render: (args) => <UntilClosed {...args} />,
  beforeEach: installWaitingTranslator,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Close" }));
    releaseTranslator();

    // The fake reports the download in two steps of 100 ms each.
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expect(canvas.getByText("Closed")).toBeVisible();
    await expect(args.onDrafted).not.toHaveBeenCalled();
  },
};

/**
 * A draft can be stopped while it runs, as when the model takes long to
 * download. The play test cancels a draft before the translator is ready,
 * checks that the button can be pressed again and has the focus, and lets the
 * translator finish. The stopped draft is not passed on, and the next one is.
 */
export const Cancelled: Story = {
  beforeEach: installWaitingTranslator,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const name = "Draft the notes from Portuguese";

    await userEvent.click(await canvas.findByRole("button", { name }));
    await userEvent.click(canvas.getByRole("button", { name: "Cancel draft" }));

    const button = canvas.getByRole("button", { name });
    await expect(button).toBeEnabled();
    await expect(button).toHaveFocus();
    await expect(canvas.queryByRole("alert")).toBeNull();

    releaseTranslator();
    // The fake reports the download in two steps of 100 ms each.
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expect(args.onDrafted).not.toHaveBeenCalled();

    await userEvent.click(button);
    await waitFor(() => expect(args.onDrafted).toHaveBeenCalledTimes(1));
    await expect(
      canvas.queryByRole("button", { name: "Cancel draft" }),
    ).toBeNull();
  },
};
