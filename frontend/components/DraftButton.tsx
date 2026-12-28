"use client";

import type { Language } from "modules/publication/model";
import { canTranslate, translateAll } from "modules/translator";
import { useTranslations } from "next-intl";
import { FC, useEffect, useRef, useState } from "react";
import Button from "./Button";
import ConfirmationModal from "./ConfirmationModal";
import InfoHint from "./InfoHint";
import { useModal } from "./Modal";

/**
 * A button labelled `label` that drafts text in `to` from `texts`, which are
 * in `from`, with the browser's built-in Translator API (see
 * `modules/translator`). The draft is made on the reader's computer, costs
 * nothing, and sends no text to a server.
 *
 * It renders nothing until the browser has said whether it can translate
 * from `from` to `to`. In a browser that cannot, the button is disabled, and
 * an `InfoHint` beside it says which browsers can. It is also disabled while
 * every one of `texts` is blank. A press translates each of `texts` and passes the translations,
 * in the same order, to `onDrafted`.
 *
 * With `replacing`, a press first asks, in a `ConfirmationModal` with that
 * title and message and a Replace button, since the draft takes the place of
 * text already written. Cancelling the question drafts nothing.
 *
 * A draft can take a while, and text can be written in the meantime. When a
 * press did not ask, and `replacing` is set by the time the translations are
 * ready, the same question is asked then. Replace passes the translations to
 * `onDrafted`, and Cancel discards them. `settle` is for a caller that knows of
 * written text later than it is typed. It is called when the translations are
 * ready, makes the caller take in what was typed, and returns whether there is
 * text to replace.
 *
 * The translations always go to the `onDrafted` that was given when the press
 * was made, so it can rely on the `texts` it was given with.
 *
 * While a draft runs, a Cancel draft button beside this one stops it, and
 * nothing is passed on. The focus then goes back to this button. A draft that
 * is still running when the button unmounts is stopped too.
 *
 * While the browser downloads the translation model, the button shows how
 * much of it has arrived, and while it translates, that it is drafting. When
 * the draft fails, a message under the button says so, and `onDrafted` is not
 * called.
 */
const DraftButton: FC<{
  label: string;
  from: Language;
  to: Language;
  texts: string[];
  replacing?: { title: string; message: string };
  settle?: () => boolean;
  onDrafted: (translations: string[]) => void;
}> = ({ label, from, to, texts, replacing, settle, onDrafted }) => {
  const t = useTranslations("draft");
  const confirmation = useModal();
  // Whether the browser can translate the pair, or null until it has said.
  const [available, setAvailable] = useState<boolean | null>(null);
  const [running, setRunning] = useState(false);
  // The share of the model downloaded, from 0 to 1, or null while nothing has
  // been downloaded in this draft.
  const [loaded, setLoaded] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  // The translations that are ready but wait for the question to be answered,
  // with the `onDrafted` of the press that made them, or null when none wait.
  const [held, setHeld] = useState<{
    translations: string[];
    onDrafted: (translations: string[]) => void;
  } | null>(null);
  // Whether the last render had `replacing`, for a draft that finishes after
  // the render it started in.
  const replaces = useRef(Boolean(replacing));

  useEffect(() => {
    replaces.current = Boolean(replacing);
  });

  // Stops the draft that is running, or null before the first draft.
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const button = useRef<HTMLButtonElement>(null);
  // Whether a draft was just stopped, so the button is to take the focus from
  // the Cancel draft button, which goes away. A running button is disabled and
  // cannot take it before the render that follows.
  const stopped = useRef(false);

  useEffect(() => {
    if (stopped.current && !running) {
      stopped.current = false;
      button.current?.focus();
    }
  }, [running]);

  useEffect(() => {
    let current = true;

    canTranslate(from, to).then((can) => {
      if (current) setAvailable(can);
    });

    return () => {
      current = false;
    };
  }, [from, to]);

  // Translates `texts` and passes the translations on. `asked` says whether
  // the person already agreed to replace the text written. Without it, the
  // translations are held and the question is asked when text was written
  // while the draft ran. Nothing is passed on when the draft was
  // stopped.
  async function draft(asked: boolean) {
    confirmation.close();
    setFailed(false);
    setLoaded(null);
    setRunning(true);

    const { signal } = (controller.current = new AbortController());

    try {
      const translations = await translateAll(
        texts,
        from,
        to,
        (share) => !signal.aborted && setLoaded(share),
        signal,
      );

      if (signal.aborted) return;

      // `settle` runs first, since it must run even when `replaces` is set.
      const written = settle?.() || replaces.current;

      if (written && !asked) {
        setHeld({ translations, onDrafted });
        confirmation.open();
      } else {
        onDrafted(translations);
      }
    } catch {
      if (!signal.aborted) setFailed(true);
    } finally {
      // A stopped draft may end after another one has started.
      if (!signal.aborted) setRunning(false);
    }
  }

  // Stops the draft that is running.
  function stop() {
    controller.current?.abort();
    stopped.current = true;
    setRunning(false);
  }

  // Passes on the held translations, which the person agreed to.
  function replace() {
    confirmation.close();
    held?.onDrafted(held.translations);
    setHeld(null);
  }

  // Closes the question, and discards the held translations if there are any.
  function cancel() {
    confirmation.close();
    setHeld(null);
  }

  const shown = !running
    ? label
    : loaded !== null && loaded < 1
      ? t("downloading", { loaded })
      : t("drafting");

  return available === null ? null : (
    <div className="flex flex-col gap-1 items-end">
      <div className="flex flex-wrap gap-1.5 justify-end items-center">
        <Button
          ref={button}
          label={shown}
          variant="outline"
          width="fit"
          size="small"
          loading={running}
          disabled={!available || texts.every((text) => text.trim() === "")}
          onClick={() => (replacing ? confirmation.open() : draft(false))}
        />
        {running && (
          <Button
            label={t("cancel")}
            variant="outline"
            width="fit"
            size="small"
            onClick={stop}
          />
        )}
        {!available && (
          <InfoHint label={t("unavailableLabel")} message={t("unavailable")} />
        )}
      </div>
      {failed && (
        <p role="alert" className="text-xs text-red-700">
          {t("failed")}
        </p>
      )}
      {replacing && (
        <ConfirmationModal
          isOpen={confirmation.isOpen}
          title={replacing.title}
          message={replacing.message}
          confirmLabel={t("replace")}
          onConfirm={held ? replace : () => draft(true)}
          onCancel={cancel}
        />
      )}
    </div>
  );
};

export default DraftButton;
