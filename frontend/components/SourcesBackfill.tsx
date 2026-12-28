"use client";

import Button from "components/Button";
import SourcesEditor from "components/SourcesEditor";
import {
  usePublication,
  usePublicationMarking,
  useGapCount,
  useIsFilled,
  usePublicationSources,
  useVisiblePublication,
} from "modules/publication/hooks";
import {
  GAPS,
  isFilled,
  isNotesGap,
  type Gap,
  type PublicationId,
} from "modules/publication/model";
import type { PublicationIndex } from "modules/publication/store";
import {
  PublicationStoreProvider,
  usePublicationStore,
} from "modules/publication/workspace";
import { update } from "modules/publication/remote";
import {
  discardEdit,
  discardEdits,
  hasUnsavedEdit,
  setSources,
} from "modules/publication/store";
import { Link, useRouter } from "i18n/navigation";
import { useTranslations } from "next-intl";
import { FC, useOptimistic, useState, useTransition } from "react";
import ConfirmationModal from "./ConfirmationModal";
import NotesField from "./NotesField";
import QueueListbox from "./QueueListbox";

/**
 * What a publication's option in the queue shows: a dot that is green when the
 * publication's gap `gap` is filled, and its title. The option of such a
 * publication is named by its title followed by `backfill.filled`.
 *
 * Only what is saved counts, so a source or a note that is still a draft does
 * not turn the dot green.
 */
const QueuedTitle: FC<{ id: PublicationId; gap: Gap }> = ({ id, gap }) => {
  const t = useTranslations("backfill");
  const publication = usePublication(id);
  const filled = useIsFilled(id, gap);

  return (
    <>
      <span
        aria-hidden
        data-filled={filled}
        className="w-2 h-2 bg-gray-300 rounded-full shrink-0 data-[filled=true]:bg-green-500"
      />
      <span className="truncate">{publication?.title}</span>
      {filled && <span className="sr-only">{t("filled", { gap })}</span>}
    </>
  );
};

/**
 * The queue of publications that have the gap `gap`, as a `QueueListbox`. The
 * count beside the heading is the number of publications whose gap is not
 * filled and saved yet, so it drops as they are saved.
 */
export const SourcesQueue: FC<{
  ids: PublicationId[];
  gap: Gap;
  activeId: PublicationId | undefined;
  onSelect: (position: number) => void;
}> = ({ ids, gap, activeId, onSelect }) => {
  const t = useTranslations("backfill");
  const missingCount = useGapCount(gap);

  return (
    <QueueListbox
      heading={t("missing", { gap })}
      count={missingCount}
      label={t("queue", { gap })}
      items={ids}
      itemKey={(id) => id}
      renderOption={(id) => <QueuedTitle id={id} gap={gap} />}
      position={activeId === undefined ? -1 : ids.indexOf(activeId)}
      onSelect={onSelect}
    />
  );
};

/**
 * The pane for the publication `id`: its title, translators and the rest of
 * its record, its place in the queue, and the editor of what `gap` names: a
 * `NotesField` for a gap of notes, and a `SourcesEditor` otherwise. The save
 * button reads Save on the last publication, which has no next one, and Save &
 * next otherwise. It is disabled until the gap is filled (see `isFilled`), and
 * while a save runs, since Skip is the way past a publication whose gap cannot
 * be filled.
 */
export const BackfillStep: FC<{
  id: PublicationId;
  gap: Gap;
  position: number;
  total: number;
  saving: boolean;
  onSave: () => void;
  onSkip: () => void;
}> = ({ id, gap, position, total, saving, onSave, onSkip }) => {
  const t = useTranslations("backfill");
  const common = useTranslations("common");
  const marked = usePublicationMarking();
  const store = usePublicationStore();
  const publication = usePublication(id);
  const edited = useVisiblePublication(id);
  const sources = usePublicationSources(id);

  return (
    <div className="flex flex-col gap-6 p-8 w-full min-h-full">
      {publication && (
        <div className="pb-4 border-b border-gray-200">
          <div className="flex gap-4 justify-between items-baseline">
            <div className="text-xl">
              {publication.title}{" "}
              <span className="text-indigo-500">
                ({marked.value(publication, "authors")})
              </span>
            </div>
            <span className="text-sm text-gray-600 shrink-0 tabular-nums">
              {common("progress", { position: position + 1, total })}
            </span>
          </div>
          <div className="mt-1 text-sm text-gray-600">
            {t("line", {
              originalTitle: publication.originalTitle,
              originalAuthors: marked.value(publication, "originalAuthors"),
              year: publication.year,
              countries: marked.value(publication, "countries"),
              publishers: marked.value(publication, "publishers"),
            })}
          </div>
        </div>
      )}

      {isNotesGap(gap) ? (
        <NotesField id={id} />
      ) : (
        <SourcesEditor
          value={sources}
          onChange={(language, next) => setSources(store, id, language, next)}
        />
      )}

      <div className="flex gap-3 justify-end mt-auto">
        <Button
          label={t("skip")}
          variant="outline"
          width="fit"
          size="medium"
          onClick={onSkip}
        />
        <Button
          label={position === total - 1 ? t("save") : t("saveAndNext")}
          width="fit"
          size="medium"
          loading={saving}
          disabled={!isFilled(edited, gap)}
          onClick={onSave}
        />
      </div>
    </div>
  );
};

/**
 * Renders the queue `ids` beside the editor for the publication at `position`,
 * or an "All caught up" message when `ids` is empty. It holds no state. The
 * editor is keyed by the publication, so each publication gets an editor of
 * its own.
 *
 * The populated view fills the area below the sticky header and scrolls inside
 * its panes, so the page itself does not get a second scrollbar.
 */
export const SourcesBackfillView: FC<{
  ids: PublicationId[];
  gap: Gap;
  position: number;
  saving: boolean;
  onSelect: (position: number) => void;
  onSave: () => void;
  onSkip: () => void;
}> = ({ ids, gap, position, saving, onSelect, onSave, onSkip }) => {
  const t = useTranslations("backfill");
  const currentId = ids[position];

  return ids.length === 0 ? (
    <div className="flex flex-col gap-4 items-center py-16 text-center">
      <h1 className="text-2xl font-normal">{t("allCaughtUp")}</h1>
      <p className="text-gray-600">{t("allCaughtUpDetail", { gap })}</p>
      <Link href="/" className="anchor">
        {t("backToIndex")}
      </Link>
    </div>
  ) : (
    <div className="flex overflow-hidden my-4 rounded-lg border border-gray-200 h-[calc(100dvh-19rem)]">
      <SourcesQueue
        ids={ids}
        gap={gap}
        activeId={currentId}
        onSelect={onSelect}
      />
      {currentId !== undefined && (
        <div className="overflow-y-auto flex-1">
          <BackfillStep
            key={currentId}
            id={currentId}
            gap={gap}
            position={position}
            total={ids.length}
            saving={saving}
            onSave={onSave}
            onSkip={onSkip}
          />
        </div>
      )}
    </div>
  );
};

/**
 * The choice of what is missing: a button for each gap, of which the one of
 * `gap` is pressed. Under the buttons, a gap of notes says that only
 * publications with notes in the other language are listed. Choosing another
 * gap passes it to `onChoose`.
 */
export const GapChoice: FC<{ gap: Gap; onChoose: (gap: Gap) => void }> = ({
  gap,
  onChoose,
}) => {
  const t = useTranslations("backfill");

  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 items-center mt-4">
      <div role="group" aria-label={t("gaps")} className="flex flex-wrap gap-1">
        {GAPS.map((which) => (
          <Button
            key={which}
            label={t("gap", { gap: which })}
            variant={which === gap ? "primary" : "outline"}
            width="fit"
            size="small"
            aria-pressed={which === gap}
            onClick={() => which !== gap && onChoose(which)}
          />
        ))}
      </div>
      {isNotesGap(gap) && (
        <p className="text-xs text-gray-600">{t("notesGap")}</p>
      )}
    </div>
  );
};

/**
 * The wizard that fills the gap `gap` of the publications in `queue`, read
 * where the page is rendered. It keeps the publications in a store of its own,
 * and opens on the first of them.
 *
 * Choosing another gap navigates to its address, which reads its publications.
 * Navigating drops the edits that are not saved, so it asks first when there
 * are any.
 */
const SourcesBackfill: FC<{ queue: PublicationIndex; gap: Gap }> = ({
  queue,
  gap,
}) => (
  <PublicationStoreProvider index={queue}>
    <Backfill queue={queue} gap={gap} />
  </PublicationStoreProvider>
);

// The body of `SourcesBackfill`: the choice of gap, and the queue under it. The
// queue is keyed by the gap, so each gap starts on its first publication.
const Backfill: FC<{ queue: PublicationIndex; gap: Gap }> = ({
  queue,
  gap,
}) => {
  const t = useTranslations("backfill");
  const router = useRouter();
  const store = usePublicationStore();
  const [, startChoosing] = useTransition();
  const [chosen, setChosen] = useOptimistic(gap);
  // The gap that waits for the question about unsaved edits to be answered.
  const [asking, setAsking] = useState<Gap | null>(null);

  function go(to: Gap) {
    startChoosing(() => {
      setChosen(to);
      router.push(`/admin/publications/sources?missing=${to}`);
    });
  }

  function choose(to: Gap) {
    if (hasUnsavedEdit(store)) setAsking(to);
    else go(to);
  }

  function leave() {
    discardEdits(store);
    setAsking(null);
    if (asking) go(asking);
  }

  return (
    <>
      <GapChoice gap={chosen} onChoose={choose} />
      <Queue key={gap} queue={queue} gap={gap} />
      <ConfirmationModal
        isOpen={asking !== null}
        title={t("leaveTitle")}
        message={t("leaveMessage")}
        confirmLabel={t("leave")}
        onConfirm={leave}
        onCancel={() => setAsking(null)}
      />
    </>
  );
};

// The queue of `Backfill`. It holds the position in the queue. Save sends the
// publication with `update` and moves to the next one when the save succeeds.
// Skip puts the publication back as it was saved and moves on. At the end of
// the queue, both stay on the last publication.
const Queue: FC<{ queue: PublicationIndex; gap: Gap }> = ({ queue, gap }) => {
  const store = usePublicationStore();
  const [position, setPosition] = useState(0);
  const [saving, setSaving] = useState(false);

  const ids = queue.entries.map(({ id }) => id!);
  const currentId = ids[position];

  async function handleSave() {
    if (currentId === undefined) return;
    setSaving(true);
    const saved = await update(store, currentId);
    setSaving(false);
    if (saved) setPosition((p) => Math.min(p + 1, ids.length - 1));
  }

  function handleSkip() {
    if (currentId !== undefined) discardEdit(store, currentId);
    setPosition((p) => Math.min(p + 1, ids.length - 1));
  }

  return (
    <SourcesBackfillView
      ids={ids}
      gap={gap}
      position={position}
      saving={saving}
      onSelect={setPosition}
      onSave={handleSave}
      onSkip={handleSkip}
    />
  );
};

export default SourcesBackfill;
