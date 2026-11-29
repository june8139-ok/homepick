import { getApartments } from "../../lib/getApartments";
import { isPublicListing } from "../../lib/listingStage";
import type { Apartment } from "../../types/apartment";
import ComparePicker from "./ComparePicker";

export default async function ApartmentCompareOptions({
  base,
}: {
  base: Pick<Apartment, "slug" | "name" | "cityName" | "districtName">;
}) {
  const apartments = await getApartments().catch(() => null);
  if (!apartments) {
    return <p className="px-2 py-3 text-sm">비교할 단지를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.</p>;
  }

  const candidates = apartments
    .filter((apartment) => apartment.slug && apartment.slug !== base.slug && isPublicListing(apartment))
    .map((apartment) => ({
      slug: apartment.slug,
      name: apartment.name,
      region: apartment.region,
      nearby: Boolean(base.cityName && apartment.cityName === base.cityName),
      sameDistrict: Boolean(base.cityName && base.districtName &&
        apartment.cityName === base.cityName && apartment.districtName === base.districtName),
    }))
    .sort((left, right) => Number(right.sameDistrict) - Number(left.sameDistrict) ||
      Number(right.nearby) - Number(left.nearby));
  return <ComparePicker base={{ slug: base.slug, name: base.name }} candidates={candidates} />;
}
