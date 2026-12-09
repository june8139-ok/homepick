import { getCompareCandidates } from "./getCompareCandidates";
import type { Apartment } from "../../types/apartment";
import ComparePicker from "./ComparePicker";

export default async function ApartmentCompareOptions({
  base,
}: {
  base: Pick<Apartment, "slug" | "name" | "cityName" | "districtName">;
}) {
  const candidates = await getCompareCandidates(base).catch(() => null);
  if (!candidates) {
    return <p className="px-2 py-3 text-sm">비교할 단지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>;
  }

  return <ComparePicker base={{ slug: base.slug, name: base.name }} candidates={candidates} />;
}
