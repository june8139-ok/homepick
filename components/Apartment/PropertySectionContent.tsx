import NearbySchools from "./NearbySchools";
import { conditionHistoryId, getApartmentConditionHistory } from "../../lib/apartmentConditionHistory";
import Image from "next/image";
import type { Apartment } from "../../types/apartment";
import {
  overviewRows,
  paymentRows,
  needsSubscriptionPriceCard,
  locationRows,
  sectionImages,
  validImage,
  type DetailSection,
} from "../../lib/apartmentPages";
import PropertyPlanBrowser from "./PropertyPlanBrowser";
import PropertyConditionSummary from "./PropertyConditionSummary";
import PropertyPricingDetails from "./PropertyRentalPricing";
import UnitPriceCard from "./UnitPriceCard";
import PriceConditionCard from "./PriceConditionCard";
import { getListingStage } from "../../lib/listingStage";
import { isApplyHomeUnverified } from "../../lib/apartmentDisplay";
import ConditionHistory from "./ConditionHistory";

export function SectionPictures({
  images,
  label,
}: {
  images: string[];
  label: string;
}) {
  return (
    <>
      {images.filter(validImage).map((src, i) => (
        <figure className="property-figure" key={src + i}>
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${label} ${i + 1} 크게 보기`}
          >
            <Image
              src={src}
              alt={`${label} ${i + 1}`}
              width={1600}
              height={1200}
              sizes="(max-width:768px) 100vw,1000px"
              quality={88}
              className="h-auto w-full object-contain"
            />
          </a>
          <figcaption>
            {label}
            {images.length > 1 ? ` · ${i + 1}` : ""} — 누르면 원본 보기
          </figcaption>
        </figure>
      ))}
    </>
  );
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="property-overview-facts">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function LocationCards({ rows }: { rows: [string, string][] }) {
  const cards = rows
    .map(([label, value]) => ({
      label: label.trim(),
      lines: value
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    }))
    .filter(({ lines }) => lines.length > 0);

  if (!cards.length) return null;

  const orderedCards = [
    ...cards.filter(
      ({ label }) => label !== "개발계획" && label !== "확인사항",
    ),
    ...cards.filter(({ label }) => label === "개발계획"),
    ...cards.filter(({ label }) => label === "확인사항"),
  ];

  return (
    <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
      {orderedCards.map(({ label, lines }, index) => (
        <section
          key={`${label}-${index}`}
          className={`min-w-0 rounded-xl border border-[#d8e4df] px-5 py-4 md:px-6 md:py-5 ${
            label === "개발계획"
              ? "bg-[#f2f7f4] md:col-span-2"
              : label === "확인사항"
                ? "bg-slate-50 md:col-span-2"
                : "bg-white"
          }`}
        >
          <h2 className="text-lg font-bold leading-snug text-[#103f36]">
            {label}
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700 marker:text-[#59766a] md:text-base">
            {lines.map((line, lineIndex) => (
              <li key={lineIndex} className="break-words">
                {line}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function PropertySectionContent({
  a,
  section,
}: {
  a: Apartment;
  section: DetailSection;
}) {
  const content = a.detailPages?.[section] || {};
  const subscription = getListingStage(a) === "subscription";
  const showPriceCard = !subscription || needsSubscriptionPriceCard(a);
  const payment = subscription ? paymentRows(a) : [];
  const history = getApartmentConditionHistory(a);
  const overviewImages = section === "overview" ? sectionImages(a, section) : [];

  return (
    <>
      {section === "overview" && (
        <>
          <SectionPictures
            images={overviewImages.slice(0, 1)}
            label={`${a.name} 사업개요 자료`}
          />
          <Facts rows={overviewRows(a)} />
          <SectionPictures
            images={overviewImages.slice(1)}
            label={`${a.name} 추가 사업개요 자료`}
          />
        </>
      )}

      {section === "pricing" && (
        <>
          {showPriceCard && <p className="property-section-lead">
            {a.housingSupplyType === "privateRental"
              ? "임대보증금·월세 및 임대조건을 확인하세요."
              : "등록된 평형별 가격과 현재 계약조건을 확인하세요."}
          </p>}
          {a.listingStage === "soldOut" && (
            <p className="property-source">
              분양완료 단지의 보관 자료입니다. 아래 조건은 현재 모집 조건이
              아닙니다.
            </p>
          )}
          {subscription ? (
            <>
              {showPriceCard && <UnitPriceCard apartment={a} />}
              {payment.length > 0 ? (
                <Facts rows={payment} />
              ) : a.condition && (
                <p className="property-section-lead">{a.condition}</p>
              )}
              {a.contractDetails && (
                <p className="property-section-lead whitespace-pre-line">{a.contractDetails}</p>
              )}
            </>
          ) : (a.housingSupplyType === "privateRental" ||
            (getListingStage(a) === "firstCome" && !isApplyHomeUnverified(a))) ? (
            <PropertyPricingDetails apartment={a} />
          ) : (
            <>
              <PropertyConditionSummary apartment={a} />
              <PriceConditionCard apartment={a} />
              {a.contractDetails && (
                <section className="property-prose">
                  <h2>계약조건 상세 안내</h2>
                  <p>{a.contractDetails}</p>
                </section>
              )}
            </>
          )}
          <SectionPictures
            images={sectionImages(a, section)}
            label={`${a.name} 가격·계약조건 자료`}
          />
          {history.length > 0 && (
            <section id={conditionHistoryId} className="property-detail-block scroll-mt-32">
              <h2>조건 변경·확인 이력</h2>
              <ConditionHistory items={history} />
            </section>
          )}
        </>
      )}

      {section === "plans" && (
        <>
          <PropertyPlanBrowser
            key={a.slug}
            name={a.name}
            plans={a.images.floorPlans.filter((p) => validImage(p.url))}
            units={a.priceInfo?.units || []}
            details={content.unitDetails || {}}
          />
          {a.images.community.length > 0 && (
            <section className="property-detail-block">
              <h2>커뮤니티·공용시설</h2>
              <SectionPictures
                images={a.images.community}
                label={`${a.name} 커뮤니티·공용시설`}
              />
            </section>
          )}
        </>
      )}

      {section === "location" && (
        <>
          {a.region && <p className="property-section-lead">{a.region}</p>}
          <SectionPictures
            images={sectionImages(a, section)}
            label={`${a.name} 입지·주변 환경`}
          />
          <LocationCards rows={locationRows(a)} />
          <NearbySchools lat={a.latitude} lng={a.longitude} />
        </>
      )}

      {content.body && (
        <section className="property-prose">
          <h2>추가 안내</h2>
          {content.body.split(/\n\s*\n/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      )}

      {(content.source || content.checkedAt) && (
        <p className="property-source">
          {content.source && `자료 출처: ${content.source}`}
          {content.checkedAt && ` · 최근 확인: ${content.checkedAt}`}
        </p>
      )}
    </>
  );
}