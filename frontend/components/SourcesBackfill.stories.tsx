import type { Meta, StoryObj } from "@storybook/react";
import { store } from "modules/store";
import { Publication, type PublicationId } from "modules/publication/model";
import {
  discardEdit,
  hydrate,
  publicationFamily,
  remember,
  resetAll,
} from "modules/publication/store";
import { ComponentProps, FC, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { paragraph } from "test/rich-text-fixtures";
import { focusEditor } from "test/slate";

import {
  BackfillStep,
  GapChoice,
  SourcesBackfillView,
  SourcesQueue,
} from "./SourcesBackfill";

const publication = (id: number, title: string, sources: string[] = []) => ({
  ...Publication.empty(),
  id,
  title,
  authors: ["Helen Caldwell"],
  originalTitle: "Dom Casmurro",
  originalAuthors: ["Machado de Assis"],
  year: "1953",
  countries: ["US"],
  publishers: ["Noonday Press"],
  sourcesEn: sources,
});

const seedQueue = () => {
  resetAll(store);
  hydrate(store, [
    publication(1, "Dom Casmurro"),
    publication(2, "The Hour of the Star", ["A source"]),
    publication(3, "The Devil to Pay"),
  ]);
};

// The sources backfill is a master-detail: a queue listbox of source-less
// publications alongside the editor for the selected one.
/**
 * Returns the panel of the English sources in `canvas`. The editor is wide
 * enough here to show the lists of both languages, and their inputs and
 * buttons have the same names.
 */
const english = (canvas: ReturnType<typeof within>) =>
  within(canvas.getByRole("tabpanel", { name: "English" }));

const meta = {
  title: "Publications/Sources backfill",
  component: SourcesBackfillView,
  args: {
    ids: [1, 2, 3],
    gap: "sources",
    position: 0,
    saving: false,
    onSelect: fn(),
    onSave: fn(),
    onSkip: fn(),
  },
  beforeEach: () => seedQueue(),
  // White background: the wizard renders on the app's white Layout, so that's its
  // real contrast context (not Storybook's gray canvas).
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-white">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SourcesBackfillView>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Stands in for a successful save without a server. It calls `remember` with
 * the edited row, which makes it the saved copy, as `update()` does. The dots
 * and the count read the saved sources, so they change here and not while
 * typing. */
const persistDraft = (id: PublicationId) =>
  remember(store, store.get(publicationFamily(id)));

/**
 * Recreates the orchestrator's local state around the presentational view, so
 * the story is fully interactive: clicking the queue moves the selection, Skip
 * discards the draft and advances, Save "persists" locally and advances.
 */
const InteractiveView: FC<ComponentProps<typeof SourcesBackfillView>> = ({
  ids = [1, 2, 3],
  gap,
  onSelect,
  onSave,
  onSkip,
}) => {
  const [position, setPosition] = useState(0);
  const advance = () =>
    setPosition((p) => Math.min(p + 1, (ids?.length ?? 1) - 1));
  const currentId = ids?.[position];

  return (
    <SourcesBackfillView
      ids={ids}
      gap={gap}
      position={position}
      saving={false}
      onSelect={(p) => {
        onSelect(p);
        setPosition(p);
      }}
      onSave={() => {
        if (currentId !== undefined) persistDraft(currentId);
        onSave();
        advance();
      }}
      onSkip={() => {
        if (currentId !== undefined) discardEdit(store, currentId);
        onSkip();
        advance();
      }}
    />
  );
};

/** The whole master-detail: the queue listbox next to the editor. */
export const Populated: Story = {
  render: (args) => <InteractiveView {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("listbox")).toBeInTheDocument();
    await expect(canvas.getAllByRole("option")).toHaveLength(3);
    // The queue header counts the still-unsourced entries (2 of the 3 seeded).
    const header = canvas.getByText("Missing sources").closest("header")!;
    await expect(within(header).getByText("2")).toBeInTheDocument();
    // The first publication is selected and shown in the detail pane.
    await expect(canvas.getByText("1 / 3")).toBeInTheDocument();
    await expect(
      canvas.getByRole("option", { name: "Dom Casmurro" }),
    ).toHaveAttribute("aria-selected", "true");
    // Drafting a source does NOT mark the publication sourced — the dot and
    // the count only react to saved sources.
    await userEvent.click(
      english(canvas).getByRole("button", { name: "Add source" }),
    );
    await userEvent.type(
      english(canvas).getByLabelText("Source 1"),
      "A citation",
    );
    await expect(within(header).getByText("2")).toBeInTheDocument();
    await expect(
      canvas.getByRole("option", { name: "Dom Casmurro" }),
    ).toBeInTheDocument();

    // Saving persists the draft: the dot flips, the count drops, and the
    // wizard advances.
    await userEvent.click(canvas.getByRole("button", { name: "Save & next" }));
    await expect(
      canvas.getByRole("option", { name: "Dom Casmurro — sourced" }),
    ).toBeInTheDocument();
    await expect(within(header).getByText("1")).toBeInTheDocument();
    await expect(canvas.getByText("2 / 3")).toBeInTheDocument();

    // The story is interactive: clicking a queue item moves the selection and
    // the detail pane follows.
    await userEvent.click(
      canvas.getByRole("option", { name: "The Devil to Pay" }),
    );
    await expect(
      canvas.getByRole("option", { name: "The Devil to Pay" }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(canvas.getByText("3 / 3")).toBeInTheDocument();
  },
};

/** Nothing left to source. */
export const Empty: Story = {
  args: { ids: [] },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText("All caught up"),
    ).toBeInTheDocument();
  },
};

/**
 * The queue listbox on its own: one tab stop, arrow keys move the selection, a
 * dot marks whether each publication is sourced.
 */
export const Queue: Story = {
  render: (args) => (
    <SourcesQueue
      ids={[1, 2, 3]}
      gap={args.gap}
      activeId={1}
      onSelect={args.onSelect}
    />
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("option")).toHaveLength(3);
    // The header counts only the entries still missing sources (2 of 3 —
    // "The Hour of the Star" is already sourced).
    const header = canvas.getByText("Missing sources").closest("header")!;
    await expect(within(header).getByText("2")).toBeInTheDocument();
    await expect(
      canvas.getByRole("option", { name: "The Hour of the Star — sourced" }),
    ).toBeInTheDocument();

    // Keyboard: focus the listbox (one tab stop) and arrow through the queue.
    const listbox = canvas.getByRole("listbox");
    listbox.focus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(args.onSelect).toHaveBeenCalledWith(1);

    await userEvent.keyboard("{End}");
    await expect(args.onSelect).toHaveBeenCalledWith(2);

    await userEvent.keyboard("{Home}");
    await expect(args.onSelect).toHaveBeenCalledWith(0);
  },
};

/** On the final publication there is no "next" — the action is just Save. */
export const LastStep: Story = {
  render: (args) => (
    <BackfillStep
      id={1}
      gap={args.gap}
      position={11}
      total={12}
      saving={false}
      onSave={args.onSave}
      onSkip={args.onSkip}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("12 / 12")).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
  },
};

/**
 * The detail pane: identifying context and progress. "Save & next" is disabled
 * until a source is written (Skip moves past a publication you can't source).
 */
export const Step: Story = {
  render: (args) => (
    <BackfillStep
      id={1}
      gap={args.gap}
      position={0}
      total={12}
      saving={false}
      onSave={args.onSave}
      onSkip={args.onSkip}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Dom Casmurro")).toBeInTheDocument();
    await expect(canvas.getByText("1 / 12")).toBeInTheDocument();

    const save = canvas.getByRole("button", { name: "Save & next" });
    await expect(save).toBeDisabled();

    await userEvent.click(
      english(canvas).getByRole("button", { name: "Add source" }),
    );
    await expect(save).toBeDisabled();
    await userEvent.type(
      english(canvas).getByLabelText("Source 1"),
      "Caldwell, Helen. Introduction to Dom Casmurro.",
    );
    await expect(save).toBeEnabled();
  },
};

/**
 * The sources missing in one language: a publication with sources only in
 * Portuguese is missing them in English. The play test checks that "Save &
 * next" stays disabled with the Portuguese source it has, and is enabled by an
 * English one.
 */
export const MissingInOneLanguage: Story = {
  args: { gap: "sourcesEn", ids: [1] },
  beforeEach: () => {
    resetAll(store);
    hydrate(store, [
      {
        ...publication(1, "Dom Casmurro"),
        sourcesPt: ["Caldwell, Helen. Introdução, 1953."],
      },
      publication(2, "The Devil to Pay"),
    ]);
  },
  render: (args) => (
    <BackfillStep
      id={1}
      gap={args.gap}
      position={0}
      total={2}
      saving={false}
      onSave={args.onSave}
      onSkip={args.onSkip}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const save = canvas.getByRole("button", { name: "Save & next" });

    await expect(save).toBeDisabled();
    await userEvent.click(
      english(canvas).getByRole("button", { name: "Add source" }),
    );
    await userEvent.type(
      english(canvas).getByLabelText("Source 1"),
      "Caldwell, Helen. Introduction, 1953.",
    );
    await expect(save).toBeEnabled();
  },
};

/**
 * The notes missing in one language: the pane has the notes field, with the
 * notes in the other language to write them from. The play test writes the
 * English notes, which enables "Save & next".
 */
export const MissingNotes: Story = {
  args: { gap: "notesEn", ids: [1] },
  beforeEach: () => {
    resetAll(store);
    hydrate(store, [
      {
        ...publication(1, "Dom Casmurro"),
        notesPt: [paragraph("A primeira tradução inglesa.")],
        notesEn: null,
      },
      publication(2, "The Devil to Pay"),
    ]);
  },
  render: MissingInOneLanguage.render,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const save = canvas.getByRole("button", { name: "Save & next" });

    await expect(save).toBeDisabled();
    await expect(
      await canvas.findByText("A primeira tradução inglesa."),
    ).toBeVisible();
    await focusEditor(
      await canvas.findByRole("textbox", { name: "Notes in English" }),
    );
    await userEvent.keyboard("The first English translation.");
    await waitFor(() => expect(save).toBeEnabled());
  },
};

/**
 * The choice of what is missing. The play test chooses the notes missing in
 * English, and checks that the pressed gap, chosen again, does nothing.
 */
export const Gaps: StoryObj<typeof GapChoice> = {
  args: { gap: "notesPt", onChoose: fn() },
  render: (args) => (
    <div className="p-4">
      <GapChoice {...args} />
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const current = canvas.getByRole("button", {
      name: "Notes only in English",
    });

    await expect(current).toHaveAttribute("aria-pressed", "true");
    await expect(
      canvas.getByText(/Only publications with notes in the other language/),
    ).toBeVisible();
    await userEvent.click(current);
    await expect(args.onChoose).not.toHaveBeenCalled();

    await userEvent.click(
      canvas.getByRole("button", { name: "Notes only in Portuguese" }),
    );
    await expect(args.onChoose).toHaveBeenCalledWith("notesEn");
  },
};
