"use server";

import { getApartments } from "../../lib/getApartments";
import { isPublicListing } from "../../lib/listingStage";
import type { Apartment } from "../../types/apartment";

export async function getCompareCandidates(
  base: Pick<Apartment, "slug" | "cityName" | "districtName">,
) {
  const apartments = await getApartments();
  return apartments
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
}
