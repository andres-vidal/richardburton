"use client";

import { isEqual } from "lodash";
import type { Language } from "modules/publication/model";
import { useTranslations } from "next-intl";
import { FC, useEffect, useRef, useState } from "react";
import Button from "./Button";

/**
 * Says that a text was drafted by machine translation and what to check in it,
 * as `message`, announced as a status. With `onUndo`, it has an Undo draft
 * button that calls it.
 */
const DraftNotice: FC<{ message: string; onUndo?: () => void }> = ({
  message,
  onUndo,
}) => {
  const t = useTranslations("draft");

  return (
    <div className="flex flex-wrap gap-2 justify-between items-center">
      <p role="status" className="flex-1 text-xs text-amber-700 basis-60">
        {message}
      </p>
      {onUndo && (
        <Button
          label={t("undo")}
          variant="outline"
          width="fit"
          size="small"
          onClick={onUndo}
        />
      )}
    </div>
  );
};

/**
 * Remembers the draft last made in each language of a text and what it
 * replaced, so that it can be undone. `value` is the text in each language.
 *
 * `latest` returns the text in a language as it is now. It is `read(language)`
 * when `read` is given, for a caller that knows the text sooner than `value`
 * holds it.
 *
 * `record` takes a language and the draft that is about to replace its text.
 * `isDrafted` returns whether a draft was recorded in a language and not
 * undone. `undoOf` returns a function that passes the replaced text to
 * `restore` and forgets the draft, or undefined when the text has changed
 * since the draft, because undoing it would then lose the change.
 */
function useDrafts<T>({
  value,
  read,
  restore,
}: {
  value: Record<Language, T>;
  read?: (language: Language) => T;
  restore: (language: Language, replaced: T) => void;
}) {
  const [drafts, setDrafts] = useState<
    Partial<Record<Language, { replaced: T; drafted: T }>>
  >({});
  // The text of the last render, for a draft that finishes after the render it
  // was asked for in.
  const rendered = useRef(value);

  useEffect(() => {
    rendered.current = value;
  });

  const latest = (language: Language): T =>
    read ? read(language) : rendered.current[language];

  function record(language: Language, drafted: T) {
    const replaced = latest(language);
    setDrafts((before) => ({ ...before, [language]: { replaced, drafted } }));
  }

  function undoOf(language: Language): (() => void) | undefined {
    const draft = drafts[language];

    return draft && isEqual(value[language], draft.drafted)
      ? () => {
          setDrafts((before) => ({ ...before, [language]: undefined }));
          restore(language, draft.replaced);
        }
      : undefined;
  }

  return {
    latest,
    record,
    undoOf,
    isDrafted: (language: Language) => drafts[language] !== undefined,
  };
}

export default DraftNotice;
export { useDrafts };
