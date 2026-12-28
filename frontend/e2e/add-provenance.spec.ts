import { test, expect } from "./fixtures";
import {
  seedCorpus,
  openPublicationModal,
  inPortuguese,
  CORPUS_SIZE,
  CORPUS_UNSOURCED,
} from "./helpers";

test("the wizard queues only unsourced publications and sources one in both languages, side by side", async ({
  page,
}) => {
  // Seven publications; three already carry a source, so four are queued.
  await seedCorpus(page);

  await page.goto("/admin/publications/sources");

  const queue = page.getByRole("listbox", {
    name: "Publications missing sources",
  });
  await expect(queue.getByRole("option")).toHaveCount(CORPUS_UNSOURCED);
  await expect(page.getByText(/^1 \/ 4$/)).toBeVisible();
  // The three already-sourced works are absent from the queue.
  await expect(
    queue.getByRole("option", { name: /Iraçéma the Honey-Lips/ }),
  ).toHaveCount(0);

  // Mid-queue the action promises to advance…
  await expect(
    page.getByRole("button", { name: "Save & next", exact: true }),
  ).toBeVisible();

  // …but on the last queued publication there is no next, so it's just "Save".
  await queue.getByRole("option", { name: "Barren Lives" }).click();
  const save = page.getByRole("button", { name: "Save", exact: true });
  await expect(save).toBeVisible();

  // The page is wide enough to show the lists of both languages side by
  // side, with no tabs, so both are written without switching between them.
  await expect(page.getByRole("tab")).toHaveCount(0);
  const english = page.getByRole("tabpanel", { name: "English" });
  const portuguese = page.getByRole("tabpanel", { name: "Português" });
  await expect(english.getByText("No sources yet.")).toBeVisible();
  await expect(portuguese.getByText("No sources yet.")).toBeVisible();

  await english.getByRole("button", { name: "Add source" }).click();
  await english
    .getByRole("textbox", { name: "Source 1" })
    .fill("Dimmick, Ralph. Translator's note, 1965.");
  await portuguese.getByRole("button", { name: "Add source" }).click();
  await portuguese
    .getByRole("textbox", { name: "Source 1" })
    .fill("Dimmick, Ralph. Nota do tradutor, 1965.");
  await portuguese.getByRole("button", { name: "Add source" }).click();
  await portuguese
    .getByRole("textbox", { name: "Source 2" })
    .fill("Ramos, Graciliano. Vidas Secas. José Olympio, 1938.");
  // Each list keeps its own sources while the other is written.
  await expect(english.getByRole("textbox")).toHaveCount(1);
  await expect(portuguese.getByRole("textbox")).toHaveCount(2);

  // Drafting alone does not mark it sourced — only a save does.
  await expect(
    queue.getByRole("option", { name: "Barren Lives", exact: true }),
  ).toBeVisible();

  await save.click();

  // It flips to sourced (green dot / "— sourced"), which also decrements the count.
  await expect(
    queue.getByRole("option", { name: /Barren Lives.*sourced/ }),
  ).toBeVisible();

  // Each reader is shown the list of their own language.
  await page.goto("/");
  const dialog = await openPublicationModal(page, "Barren Lives");
  await expect(
    dialog.getByRole("region", { name: "Sources" }).locator("li"),
  ).toHaveText(["Dimmick, Ralph. Translator's note, 1965."]);

  await page.goto(inPortuguese(new URL(page.url()).pathname));
  await expect(
    page.getByRole("region", { name: "Fontes" }).locator("li"),
  ).toHaveText([
    "Dimmick, Ralph. Nota do tradutor, 1965.",
    "Ramos, Graciliano. Vidas Secas. José Olympio, 1938.",
  ]);
});

test("skipping a publication discards its edits and moves on", async ({
  page,
}) => {
  await seedCorpus(page);
  await page.goto("/admin/publications/sources");

  const queue = page.getByRole("listbox", {
    name: "Publications missing sources",
  });
  await expect(page.getByText(/^1 \/ 4$/)).toBeVisible();

  // Draft a source but skip instead of saving.
  const english = page.getByRole("tabpanel", { name: "English" });
  await english.getByRole("button", { name: "Add source" }).click();
  await english
    .getByRole("textbox", { name: "Source 1" })
    .fill("A draft that should not survive the skip");
  await page.getByRole("button", { name: "Skip" }).click();

  // The wizard advanced, and the skipped publication stayed unsourced.
  await expect(page.getByText(/^2 \/ 4$/)).toBeVisible();
  await expect(
    queue.getByRole("option", { name: "Dom Casmurro", exact: true }),
  ).toBeVisible();

  // Coming back to it, the drafted source is gone.
  await queue
    .getByRole("option", { name: "Dom Casmurro", exact: true })
    .click();
  await expect(
    page
      .getByRole("tabpanel", { name: "English" })
      .getByText("No sources yet."),
  ).toBeVisible();
});

test("the wizard finds what each language lacks, drafts it from the other, and asks before it drops an edit", async ({
  page,
}) => {
  await seedCorpus(page);
  await page.goto("/admin/publications/sources");

  const options = page.getByRole("listbox").getByRole("option");
  const gap = (name: string) =>
    page.getByRole("group", { name: "What is missing" }).getByRole("button", {
      name,
    });
  const english = page.getByRole("tabpanel", { name: "English" });
  const portuguese = page.getByRole("tabpanel", { name: "Português" });
  await expect(options).toHaveCount(CORPUS_UNSOURCED);

  // The corpus's sources are all in English, so every publication is missing
  // them in Portuguese, also the three that the first queue leaves out.
  await gap("No sources in Portuguese").click();
  await expect(page).toHaveURL(/missing=sourcesPt$/);
  await expect(options).toHaveCount(CORPUS_SIZE);

  // One of the three has its Portuguese list drafted from the English one.
  const save = page.getByRole("button", { name: /^Save/ });
  await options.filter({ hasText: "The Hour of the Star" }).click();
  await expect(english.getByRole("textbox", { name: "Source 1" })).toHaveValue(
    "Pontiero, Giovanni. Afterword.",
  );
  await expect(save).toBeDisabled();
  await portuguese
    .getByRole("button", { name: "Draft the sources from English" })
    .click();
  await expect(
    portuguese.getByRole("textbox", { name: "Source 1" }),
  ).toHaveValue("[pt] Pontiero, Giovanni. Afterword.");
  await save.click();
  await expect(
    page.getByRole("option", { name: /The Hour of the Star.*sourced/ }),
  ).toBeVisible();

  // A source typed and not saved is kept when leaving is cancelled, and is
  // lost when it is not.
  await options.filter({ hasText: "Barren Lives" }).click();
  await portuguese.getByRole("button", { name: "Add source" }).click();
  await page.keyboard.type("Nota do tradutor.");
  await gap("Notes only in Portuguese").click();
  const question = page.getByRole("dialog", { name: "Leave without saving?" });
  await question.getByRole("button", { name: "Cancel" }).click();
  await expect(
    portuguese.getByRole("textbox", { name: "Source 1" }),
  ).toHaveValue("Nota do tradutor.");
  await gap("Notes only in Portuguese").click();
  await question.getByRole("button", { name: "Leave" }).click();

  // No publication has notes, so none lacks them in one language only.
  await expect(page.getByText("All caught up")).toBeVisible();

  // Once one has notes in Portuguese, it is queued for its English ones.
  await page.goto("/");
  const dialog = await openPublicationModal(page, "Barren Lives");
  await dialog.getByRole("button", { name: "Edit" }).click();
  await dialog
    .getByRole("tablist", { name: "Language of the notes" })
    .getByRole("tab", { name: "Português" })
    .click();
  await dialog.getByRole("textbox", { name: "Notes in Portuguese" }).click();
  await page.keyboard.type("Romance de 1938.");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("button", { name: "Edit" })).toBeVisible();

  await page.goto("/admin/publications/sources?missing=notesEn");
  await expect(options).toHaveText(["Barren Lives"]);
  await page
    .getByRole("button", { name: "Draft the notes from Portuguese" })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Notes in English" }),
  ).toContainText("[en] Romance de 1938.");
  await save.click();
  await expect(
    page.getByRole("option", { name: /Barren Lives.*with notes/ }),
  ).toBeVisible();

  // Read again, the queue is empty: nothing is left to translate.
  await page.reload();
  await expect(page.getByText("All caught up")).toBeVisible();
});
