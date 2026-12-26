import type { AnswerWords, AskRecords } from "@listbud/agent";
import { initI18n, type Language } from "@listbud/i18n";
import { builtInCategories } from "@listbud/ledger";
import { createSampleHousehold } from "@listbud/mocks";

export const TODAY = "2026-12-25";
const sample = createSampleHousehold({ seed: 1, today: TODAY });

/** What Ask gets: the sample household, with the words and the category names of one language. */
export async function askSample(language: Language): Promise<{ words: AnswerWords; records: AskRecords }> {
  const i18n = await initI18n(language);
  const name = i18n.getFixedT(language, ["common", "categories"] as const);
  return {
    words: { t: i18n.getFixedT(language, "ask"), language, today: TODAY },
    records: {
      ...sample,
      periods: sample.billPeriods,
      today: TODAY,
      categories: builtInCategories.map(({ id, kind, nameKey }) => ({ id, kind, name: name(nameKey) })),
    },
  };
}
