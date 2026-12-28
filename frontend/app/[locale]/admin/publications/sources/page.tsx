import { readMissing } from "app/publications/read";
import AdminPage from "components/AdminPage";
import SourcesBackfill from "components/SourcesBackfill";
import { GAPS } from "modules/publication/model";
import { getTranslations } from "next-intl/server";

import { admitEditors } from "../../guard";

/**
 * Renders the publications that have a gap with `SourcesBackfill`, which steps
 * through them to fill it. The `missing` search parameter names the gap (see
 * `Gap`). Without it, or with a name that is not a gap, the publications are
 * the ones that cite no source in either language.
 */
export default async function SourcesBackfillPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await admitEditors();

  const { missing } = await searchParams;
  const gap = GAPS.find((name) => name === missing) ?? "sources";

  const [t, queue] = await Promise.all([
    getTranslations("admin"),
    readMissing(gap),
  ]);

  return (
    <AdminPage
      title={t("sourcesTitle")}
      description={t("sourcesPage")}
      content={<SourcesBackfill queue={queue} gap={gap} />}
    />
  );
}
