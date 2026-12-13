import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { getApartment } from "../../../lib/getApartment";
import { getDetailPageSections } from "../../../lib/apartmentPages";
import { canAcceptApartmentInquiry } from "../../../lib/apartmentInquiryPolicy";
import { isCompletedListing, isSubscriptionListing } from "../../../lib/listingStage";
import PropertyNav from "../../../components/Apartment/PropertyNav";
export default async function PropertyLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const a = await getApartment((await params).slug);
  if (!a) notFound();
  return (
    <div className="property-site">
      {!isCompletedListing(a) && (
        <PropertyNav
          slug={a.slug}
          name={a.name}
          region={a.cityName || a.region}
          sections={getDetailPageSections(a)}
          showTabs={!isSubscriptionListing(a)}
          showPhone={canAcceptApartmentInquiry(a)}
        />
      )}
      <div className="property-content">{children}</div>
    </div>
  );
}
