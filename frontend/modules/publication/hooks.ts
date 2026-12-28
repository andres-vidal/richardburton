import type { SetStateAction } from "jotai";
import { atom, useAtom, useAtomValue } from "jotai";
import { useLocale, useTranslations } from "next-intl";
import { mapValues } from "lodash";
import { useMemo } from "react";
import { useCountryNaming } from "modules/country-names";
import {
  Publication,
  PublicationId,
  PublicationKey,
  isFilled,
  marking,
} from "./model";
import type { ErrorScope, Gap, Language, Marking } from "./model";
import {
  areRowIdsVisibleAtom,
  attributeVisibleFamily,
  batchNamesAtom,
  errorCodeFamily,
  fieldErrorCodeFamily,
  fieldValueFamily,
  focusedRowIdAtom,
  hiddenAttributesAtom,
  invalidIdsAtom,
  isValidFamily,
  publicationSourcesFamily,
  publicationNotesFamily,
  publicationExcerptsFamily,
  publicationCountAtom,
  publicationFamily,
  publicationIdsAtom,
  savedFamily,
  matchingCountAtom,
  totalIndexCountAtom,
  resemblanceFamily,
  reviewingAtom,
  resemblingCountAtom,
  rowErrorFamily,
  rowNumberFamily,
  uncheckedCountAtom,
  validCountAtom,
  visibleAttributesAtom,
} from "./store";

// The hooks that read the publication store of the nearest
// `PublicationStoreProvider`. Each one reads one atom of `./store`, except
// `useLanguage`, which reads the page's locale. Writes are the actions in
// `./store`, which take the store as their first argument.

/** An atom that always reads undefined, read when there is no row to read. */
const NO_PUBLICATION = atom<Publication | undefined>(undefined);

/** The ids of the rows in the list, in order. */
function usePublicationIds() {
  return useAtomValue(publicationIdsAtom);
}

/** A row as it is being edited, including unsaved edits. */
function useVisiblePublication(id: PublicationId) {
  return useAtomValue(publicationFamily(id));
}

/**
 * Several rows as they are being edited, in the order of `ids`. The rows
 * update as they are edited.
 *
 * The hook builds an atom for `ids`, so pass the same array for as long as the
 * ids are the same.
 */
function useVisiblePublications(ids: PublicationId[]): Publication[] {
  const rows = useMemo(
    () => atom((get) => ids.map((id) => get(publicationFamily(id)))),
    [ids],
  );

  return useAtomValue(rows);
}

/**
 * The saved publication, or null when there is none. Accepts an undefined id.
 */
function usePublication(id: PublicationId | undefined) {
  return (
    useAtomValue(id !== undefined ? savedFamily(id) : NO_PUBLICATION) ?? null
  );
}

/** A single cell's value, including unsaved edits. Each cell has its own atom. */
function usePublicationField<K extends PublicationKey>(
  id: PublicationId,
  key: K,
) {
  return useAtomValue(fieldValueFamily({ id, key })) as Publication[K];
}

/**
 * Returns the language of the page, the language a reader is shown a
 * publication's notes and sources in first (see `preferredLanguage`).
 */
function useLanguage(): Language {
  return useLocale() as Language;
}

/**
 * Returns how a publication reads on this page: in the page's language, with
 * countries named from the `countryNames` catalogue. See `marking`.
 */
function usePublicationMarking(): Marking {
  const locale = useLocale();
  const country = useCountryNaming();

  return marking(locale, country);
}

/**
 * A single cell as the index marked it, or as saved where the search did not
 * match. It reads the saved publication, so an unsaved edit does not show in
 * the read-only table. A row with no saved copy returns an empty string.
 */
function usePublicationMarkedField(id: PublicationId, key: PublicationKey) {
  const publication = useAtomValue(savedFamily(id));
  const marking = usePublicationMarking();

  return publication ? marking.value(publication, key) : "";
}

/** The matching text of each of a saved publication's fields in a search. */
function usePublicationExcerpts(id: PublicationId) {
  return useAtomValue(publicationExcerptsFamily(id));
}

/**
 * A row's sources in each language, including unsaved edits, or an empty list
 * in a language it has none in.
 */
function usePublicationSources(id: PublicationId) {
  return useAtomValue(publicationSourcesFamily(id));
}

/**
 * A row's notes in each language as a rich-text value, including unsaved
 * edits, or null in a language it has none in.
 */
function usePublicationNotes(id: PublicationId) {
  return useAtomValue(publicationNotesFamily(id));
}

/**
 * Whether the saved copy of a publication holds what `gap` names, whatever its
 * unsaved edits hold.
 */
function useIsFilled(id: PublicationId, gap: Gap) {
  return isFilled(useAtomValue(savedFamily(id)), gap);
}

/** The rows something is wrong with, in the order they are shown. */
function useInvalidPublicationIds() {
  return useAtomValue(invalidIdsAtom);
}

/** What is wrong with a row, or null when nothing is (see `rowErrorFamily`). */
function usePublicationError(id: PublicationId) {
  return useAtomValue(rowErrorFamily(id));
}

/**
 * Returns each of `codes` as its sentence, or as the code itself when it has
 * none, under the same keys.
 */
function useErrorSentences<K extends string>(
  codes: Record<K, string>,
): Record<K, string> {
  const t = useTranslations("publicationError");
  return mapValues(codes, (code: string) =>
    code && t.has(code) ? t(code) : code,
  );
}

/** Returns an error code's sentence, or the code itself when it has none. */
function useErrorSentence(code: string): string {
  return useErrorSentences({ code }).code;
}

/**
 * Returns what is wrong with a row as a whole, in words. A code with no
 * sentence in the `publicationError` messages is returned as the code.
 */
function usePublicationErrorDescription(id: PublicationId) {
  return useErrorSentence(useAtomValue(errorCodeFamily(id)));
}

/**
 * Returns what is wrong with one field of a row, an attribute, or the notes or
 * the sources in one language, in words.
 */
function usePublicationFieldError(id: PublicationId, key: ErrorScope) {
  return useErrorSentence(useAtomValue(fieldErrorCodeFamily({ id, key })));
}

/**
 * Returns what is wrong with a row's field in each language, in words, given
 * the field `keys` names in each language, such as `NOTES_KEYS`. A language
 * whose field has no error has an empty string.
 */
function usePublicationFieldErrors(
  id: PublicationId,
  keys: Record<Language, ErrorScope>,
): Record<Language, string> {
  return useErrorSentences({
    pt: useAtomValue(fieldErrorCodeFamily({ id, key: keys.pt })),
    en: useAtomValue(fieldErrorCodeFamily({ id, key: keys.en })),
  });
}

/** Whether nothing is wrong with a row. */
function useIsPublicationValid(id: PublicationId) {
  return useAtomValue(isValidFamily(id));
}

/** Whether a row holds the focus. */
function useIsPublicationFocused(id: PublicationId) {
  return id === useAtomValue(focusedRowIdAtom);
}

/**
 * The row's position in the list, counting from one, or 0 when it is not in
 * the list.
 */
function usePublicationRowNumber(id: PublicationId) {
  return useAtomValue(rowNumberFamily(id));
}

/** The number of rows in the list. */
function usePublicationCount() {
  return useAtomValue(publicationCountAtom);
}

/** The number of rows nothing is wrong with. */
function useValidPublicationCount() {
  return useAtomValue(validCountAtom);
}

/** How many rows have no validation result for their current content. */
function useUncheckedPublicationCount() {
  return useAtomValue(uncheckedCountAtom);
}

/**
 * Returns what this row resembles, or null when it resembles nothing or its
 * last result no longer matches the row.
 */
function usePublicationResemblance(id: PublicationId) {
  return useAtomValue(resemblanceFamily(id));
}

/**
 * Returns `{ startAt }` while the resemblance review is open, where `startAt` is
 * the row it opened on, or undefined when it opened at the start of the queue.
 * Returns null when the review is closed.
 */
function useReviewing() {
  return useAtomValue(reviewingAtom);
}

/** Returns how many rows resemble something. */
function useResemblingPublicationCount() {
  return useAtomValue(resemblingCountAtom);
}

/**
 * How many rows in the list have the gap `gap` in their saved copy. A row whose
 * gap is filled but not saved still counts.
 */
function useGapCount(gap: Gap) {
  const count = useMemo(
    () =>
      atom(
        (get) =>
          get(publicationIdsAtom)?.filter(
            (id) => !isFilled(get(savedFamily(id)), gap),
          ).length ?? 0,
      ),
    [gap],
  );

  return useAtomValue(count);
}

/** How many publications the database holds, or null before the index says. */
function usePublicationIndexCount() {
  return useAtomValue(totalIndexCountAtom);
}

/** How many publications answered the current query, across every page. */
function useMatchingCount() {
  return useAtomValue(matchingCountAtom);
}

/** The attributes whose columns are shown. */
function useVisibleAttributes() {
  return useAtomValue(visibleAttributesAtom);
}

/** The attributes whose columns are hidden. */
function useHiddenAttributes() {
  return useAtomValue(hiddenAttributesAtom);
}

/** Whether an attribute's column is shown. */
function useIsAttributeVisible(key: PublicationKey) {
  return useAtomValue(attributeVisibleFamily(key));
}

/** Whether rows show their numbers, and a function that changes it. */
function useAreRowIdsVisible(): [
  boolean,
  (update: SetStateAction<boolean>) => void,
] {
  return useAtom(areRowIdsVisibleAtom);
}

/** The names the batch would enter, by kind. */
const useBatchNames = () => useAtomValue(batchNamesAtom);

export {
  usePublicationCount,
  usePublicationIds,
  useAreRowIdsVisible,
  useBatchNames,
  useErrorSentences,
  useIsFilled,
  useHiddenAttributes,
  useIsAttributeVisible,
  useInvalidPublicationIds,
  useIsPublicationFocused,
  useIsPublicationValid,
  usePublication,
  usePublicationError,
  usePublicationErrorDescription,
  usePublicationField,
  usePublicationFieldError,
  usePublicationFieldErrors,
  useLanguage,
  useMatchingCount,
  usePublicationIndexCount,
  usePublicationSources,
  usePublicationNotes,
  usePublicationExcerpts,
  usePublicationMarkedField,
  usePublicationMarking,
  useGapCount,
  usePublicationResemblance,
  useResemblingPublicationCount,
  useReviewing,
  usePublicationRowNumber,
  useUncheckedPublicationCount,
  useValidPublicationCount,
  useVisibleAttributes,
  useVisiblePublication,
  useVisiblePublications,
};
