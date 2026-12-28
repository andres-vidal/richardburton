import type { Meta, StoryObj } from "@storybook/react";
import type { Language } from "modules/publication/model";
import type { RichTextValue } from "modules/rich-text";
import { FC, useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { item, link, paragraph } from "test/rich-text-fixtures";
import { editorOf, focusEditor } from "test/slate";
import {
  installFakeTranslator,
  installWaitingTranslator,
  releaseTranslator,
} from "test/translator";

import NotesEditor from "./NotesEditor";

type Notes = Record<Language, RichTextValue | null>;

/**
 * Keeps the notes in state, as a caller does, so an edit or a draft shows in
 * the editor. `onChange` is still called, so the stories can check it.
 */
const Controlled: FC<{
  value: Notes;
  onChange: (language: Language, value: RichTextValue | null) => void;
  errors?: Partial<Record<Language, string>>;
}> = ({ value: initial, onChange, errors }) => {
  const [value, setValue] = useState(initial);

  return (
    <NotesEditor
      value={value}
      errors={errors}
      onChange={(language, next) => {
        setValue((before) => ({ ...before, [language]: next }));
        onChange(language, next);
      }}
    />
  );
};

const meta = {
  title: "Publications/Notes editor",
  component: NotesEditor,
  args: { value: { pt: null, en: null }, onChange: fn() },
  render: (args) => (
    <Controlled
      value={args.value}
      onChange={args.onChange}
      errors={args.errors}
    />
  ),
  decorators: [
    (Story) => (
      <div className="p-6 w-lg max-w-full bg-white rounded-lg border border-gray-200">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "centered" },
} satisfies Meta<typeof NotesEditor>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Returns the tab named `name` in the editor's tab list. */
const tab = (name: string) =>
  within(
    screen.getByRole("tablist", { name: "Language of the notes" }),
  ).getByRole("tab", { name });

/**
 * Notes in both languages. The English tab is selected for a reader of
 * English. The play test reads both tabs.
 */
export const Default: Story = {
  args: {
    value: {
      pt: [paragraph("Um ", { text: "clássico", bold: true }, ".")],
      en: [paragraph("A ", { text: "classic", bold: true }, ".")],
    },
  },
  play: async () => {
    await expect(
      editorOf(await screen.findByRole("textbox", { name: "Notes in English" }))
        .children,
    ).toEqual([paragraph("A ", { text: "classic", bold: true }, ".")]);

    await userEvent.click(tab("Português"));
    await expect(
      editorOf(
        await screen.findByRole("textbox", { name: "Notes in Portuguese" }),
      ).children,
    ).toEqual([paragraph("Um ", { text: "clássico", bold: true }, ".")]);
  },
};

/**
 * In a container of 48rem or wider, the notes in the two languages show side
 * by side, each under the name of its language. The play test checks that
 * both show at once and that there are no tabs.
 */
export const SideBySide: Story = {
  args: Default.args,
  decorators: [
    (Story) => (
      <div className="p-6 w-4xl bg-white rounded-lg border border-gray-200">
        <Story />
      </div>
    ),
  ],
  play: async () => {
    await expect(
      await screen.findByRole("textbox", { name: "Notes in English" }),
    ).toBeVisible();
    await expect(
      await screen.findByRole("textbox", { name: "Notes in Portuguese" }),
    ).toBeVisible();
    await expect(screen.queryByRole("tab")).toBeNull();
  },
};

/** No notes in either language: each tab shows the placeholder. */
export const Empty: Story = {
  play: async () => {
    await expect(
      await screen.findByRole("textbox", { name: "Notes in English" }),
    ).toHaveAccessibleDescription(
      "Shown to everyone on the publication's page.",
    );
  },
};

/**
 * An error with the notes in Portuguese while the English tab shows: the
 * Português tab is shown in red, and the error is under the Portuguese text.
 */
export const WithAnError: Story = {
  args: {
    value: { pt: [paragraph("Uma nota longa demais")], en: null },
    errors: { pt: "This text is too long" },
  },
  play: async () => {
    await expect(tab("Português")).toHaveAttribute("data-state", "invalid");
    await userEvent.click(tab("Português"));
    await expect(
      await screen.findByRole("textbox", { name: "Notes in Portuguese" }),
    ).toHaveAccessibleDescription(/This text is too long/);
  },
};

/**
 * In a browser that can translate, here with the fake Translator API, the
 * English tab drafts its notes from the Portuguese ones. The draft keeps each
 * block, its list and its depth, and drops the bold, the italic and a link
 * that shows other text than its address. The play test drafts and checks the
 * value passed to `onChange`.
 */
export const Drafting: Story = {
  args: {
    value: {
      pt: [
        paragraph("Um ", { text: "clássico", bold: true }, "."),
        item(
          "numbered",
          1,
          "Ver ",
          link("https://archive.org/details/x", "o exemplar"),
          " ou https://archive.org/details/y",
        ),
      ],
      en: null,
    },
  },
  beforeEach: installFakeTranslator,
  play: async ({ args }) => {
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    );

    await waitFor(() =>
      expect(args.onChange).toHaveBeenCalledWith("en", [
        paragraph("[en] Um clássico."),
        item(
          "numbered",
          1,
          "[en] Ver o exemplar ou ",
          link(
            "https://archive.org/details/y",
            "https://archive.org/details/y",
          ),
        ),
      ]),
    );
  },
};

/**
 * A draft into a tab that already has notes asks before it replaces them. The
 * play test cancels and checks that nothing changed, then confirms and checks
 * the draft.
 */
export const ReplacingNotes: Story = {
  args: {
    value: {
      pt: [paragraph("Um clássico.")],
      en: [paragraph("A classic, as a curator wrote it.")],
    },
  },
  beforeEach: installFakeTranslator,
  play: async ({ args }) => {
    const draft = await screen.findByRole("button", {
      name: "Draft the notes from Portuguese",
    });
    const question = { name: "Replace the notes in English?" };

    await userEvent.click(draft);
    await userEvent.click(
      within(await screen.findByRole("dialog", question)).getByRole("button", {
        name: "Cancel",
      }),
    );
    await expect(args.onChange).not.toHaveBeenCalled();

    await userEvent.click(draft);
    await userEvent.click(
      within(await screen.findByRole("dialog", question)).getByRole("button", {
        name: "Replace",
      }),
    );
    await waitFor(() =>
      expect(args.onChange).toHaveBeenCalledWith("en", [
        paragraph("[en] Um clássico."),
      ]),
    );
  },
};

/** Keeps the notes in state, and passes each change on to `onChange`. */
const Kept: FC<{
  value: Notes;
  onChange: (language: Language, value: RichTextValue | null) => void;
}> = ({ value: initial, onChange }) => {
  const [value, setValue] = useState(initial);

  return (
    <NotesEditor
      value={value}
      onChange={(language, next) => {
        setValue((before) => ({ ...before, [language]: next }));
        onChange(language, next);
      }}
    />
  );
};

/**
 * A draft asks to be checked, and can be undone until it is edited. The play
 * test drafts into an empty tab, undoes the draft, and checks that the tab is
 * empty again. It then drafts again and types, after which there is nothing to
 * undo.
 */
export const UndoingADraft: Story = {
  args: { value: { pt: [paragraph("Um clássico.")], en: null } },
  render: (args) => <Kept value={args.value} onChange={args.onChange} />,
  beforeEach: installFakeTranslator,
  play: async ({ args }) => {
    const draft = async () =>
      userEvent.click(
        await screen.findByRole("button", {
          name: "Draft the notes from Portuguese",
        }),
      );

    await draft();
    await expect(await screen.findByRole("status")).toHaveTextContent(
      /Check this draft before saving/,
    );
    await userEvent.click(screen.getByRole("button", { name: "Undo draft" }));
    await expect(args.onChange).toHaveBeenLastCalledWith("en", null);
    await expect(screen.queryByRole("status")).toBeNull();

    await draft();
    await screen.findByRole("button", { name: "Undo draft" });
    await focusEditor(
      await screen.findByRole("textbox", { name: "Notes in English" }),
    );
    await userEvent.keyboard("Revised. ");
    await expect(
      screen.queryByRole("button", { name: "Undo draft" }),
    ).toBeNull();
    await expect(screen.getByRole("status")).toBeVisible();
  },
};

/**
 * Keeps the notes in state, with a button that writes notes in English and
 * leaves the first block of the Portuguese ones out, as edits made while a
 * draft runs do.
 */
const EditedMeanwhile: FC<{
  value: Notes;
  onChange: (language: Language, value: RichTextValue | null) => void;
}> = ({ value: initial, onChange }) => {
  const [value, setValue] = useState(initial);

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() =>
          setValue(({ pt }) => ({
            pt: pt!.slice(1),
            en: [paragraph("Typed by hand.")],
          }))
        }
      >
        Edit both
      </button>
      <NotesEditor value={value} onChange={onChange} />
    </div>
  );
};

/**
 * A draft has the blocks the other language had when the draft was asked for.
 * The play test drafts, removes a block of the Portuguese notes and writes
 * English ones before the translations are ready, agrees to replace them, and
 * checks that the draft holds every block that was translated, each with its
 * own type.
 */
export const SourceEditedMeanwhile: Story = {
  args: {
    value: {
      pt: [
        paragraph("Um clássico."),
        item("bulleted", 0, "Reeditado em 1922"),
        paragraph("Esgotado."),
      ],
      en: null,
    },
  },
  render: (args) => (
    <EditedMeanwhile value={args.value} onChange={args.onChange} />
  ),
  beforeEach: installWaitingTranslator,
  play: async ({ args }) => {
    await userEvent.click(
      await screen.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Edit both" }));
    releaseTranslator();

    await userEvent.click(
      within(
        await screen.findByRole("dialog", {
          name: "Replace the notes in English?",
        }),
      ).getByRole("button", { name: "Replace" }),
    );
    await waitFor(() =>
      expect(args.onChange).toHaveBeenCalledWith("en", [
        paragraph("[en] Um clássico."),
        item("bulleted", 0, "[en] Reeditado em 1922"),
        paragraph("[en] Esgotado."),
      ]),
    );
  },
};

/**
 * A browser without the Translator API: the draft button is disabled, with a
 * hint beside it, and both languages can still be edited.
 */
export const WithoutTheTranslatorApi: Story = {
  args: { value: { pt: [paragraph("Um clássico.")], en: null } },
  play: async () => {
    await screen.findByRole("textbox", { name: "Notes in English" });

    await expect(
      await screen.findByRole("button", {
        name: "Draft the notes from Portuguese",
      }),
    ).toBeDisabled();
    await expect(
      screen.getByRole("button", { name: "About drafting in this browser" }),
    ).toBeVisible();
  },
};
