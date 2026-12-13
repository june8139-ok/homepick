import { canAcceptApartmentInquiry } from "../../lib/apartmentInquiryPolicy";
import type { Apartment } from "../../types/apartment";
import {
  getDetailSections,
  needsSubscriptionPriceCard,
  detailHref,
  sectionLabels,
  overviewRows,
  locationRows,
  sectionImages,
  validImage,
} from "../../lib/apartmentPages";
import Link from "next/link";
import Image from "next/image";
import PropertySectionContent from "./PropertySectionContent";
import SubscriptionDetail from "./SubscriptionDetail";
import { getListingStage } from "../../lib/listingStage";
import PropertyConditionSummary from "./PropertyConditionSummary";
import styles from "./PropertyDetailSummary.module.css";
import ReservationCard from "./ReservationCard";
import SubscriptionAlertForm from "./SubscriptionAlertForm";
import ProjectGroupLinks from "./ProjectGroupLinks";
/** 문장을 중간에서 자르지 않고 첫 두 항목까지만 요약합니다. */
function locationPreview(value: string) {
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const selected: string[] = [];
  for (const line of lines.slice(0, 2)) {
    if ([...selected, line].join(" · ").length > 100) break;
    selected.push(line);
  }
  return selected.join(" · ") || "상세 메뉴에서 등록된 내용을 확인하세요.";
}
function PreviewImage({ src, label, href, framed = true }: { src: string; label: string; href: string; framed?: boolean }) {
  return (
    <Link href={href} className={`relative mt-4 block aspect-[16/9] max-h-80 overflow-hidden rounded-xl bg-zinc-50 focus-visible:outline-2 focus-visible:outline-emerald-700 ${framed ? "border border-emerald-100" : ""}`}>
      <Image src={src} alt={label} fill sizes="(max-width: 640px) 90vw, 850px" className="object-contain" />
    </Link>
  );
}

export default function PropertyHomeContent({ a }: { a: Apartment }) {
  const stage = getListingStage(a);
  const canInquire = canAcceptApartmentInquiry(a);
  const sections = getDetailSections(a);
  if (stage === "subscription") {
    return (
      <>
        <SubscriptionDetail
          apartment={a}
          overview={sections.includes("overview") && (
            <section id="overview" className="mt-8 scroll-mt-32 border-t border-zinc-200 pt-6">
              <h2 className={styles.heading}>{a.name} 사업개요</h2>
              <PropertySectionContent a={a} section="overview" />
            </section>
          )}
        />
        {sections.filter((section) => section !== "overview").map((section) => (
          <section key={section} id={section} className={`${styles.panel} scroll-mt-32`}>
            <h2 className={styles.heading}>{a.name} {section === "pricing" && !needsSubscriptionPriceCard(a) ? "계약조건" : sectionLabels[section]}</h2>
            <PropertySectionContent a={a} section={section} />
          </section>
        ))}
        <ProjectGroupLinks apartment={a} />
        {canInquire && (
          <section id="inquiry" tabIndex={-1} className="property-home-inquiry">
            <SubscriptionAlertForm
              apartmentName={a.name}
              apartmentSlug={a.slug}
              leadType={a.leadType || "schedule"}
            />
          </section>
        )}
      </>
    );
  }
  const overview = sections.includes("overview")
    ? overviewRows(a).filter(([label]) => ["사업지 위치", "건축 규모", "총 세대수", "이번 공고 공급 세대수", "주차", "입주예정"].includes(label))
    : [];
  const overviewImage = sections.includes("overview") ? sectionImages(a, "overview")[0] : undefined;
  const availablePlans = sections.includes("plans")
    ? a.images.floorPlans.filter((plan) => validImage(plan.url))
    : [];
  const firstPlan = availablePlans[0];
  const areaOf = (name: string) => name.trim().match(/^(?:전용\s*)?(\d+)/u)?.[1];
  const firstArea = firstPlan ? areaOf(firstPlan.name) : undefined;
  const otherPlans = availablePlans.filter((plan) => plan !== firstPlan && plan.url !== firstPlan?.url);
  const secondPlan = otherPlans.find((plan) => {
    const area = areaOf(plan.name);
    return area !== undefined && firstArea !== undefined && area !== firstArea;
  }) ?? otherPlans[0];
  const representativePlans = firstPlan ? secondPlan ? [firstPlan, secondPlan] : [firstPlan] : [];
  const location = sections.includes("location")
    ? locationRows(a)
        .filter(([label]) => ["교통", "교육·통학", "생활 편의"].includes(label))
        .map(([label, value]) => [label, locationPreview(value)])
    : [];
  return (
    <>
      {stage === "soldOut" && (
        <p className="property-source">
          분양이 완료된 단지입니다. 보관된 분양 당시 자료로 현재 모집 조건과
          다를 수 있습니다.
        </p>
      )}
      {sections.includes("pricing") && (
        <>
          <PropertyConditionSummary apartment={a} compact />
          <Link className={styles.more} href={detailHref(a.slug, "pricing")}>
            {a.housingSupplyType === "privateRental" ? "임대·계약조건" : "평형별 분양가·계약조건"} 자세히 보기 <span aria-hidden="true">→</span>
          </Link>
        </>
      )}
      {(overview.length > 0 || overviewImage) && (
        <section className={styles.panel}>
          <p className={styles.eyebrow}>집눈 · 단지 기본정보</p>
          <h2 className={styles.heading}>{a.name} 사업개요</h2>
          <div className={overviewImage && overview.length ? "lg:grid lg:grid-cols-2 lg:items-start lg:gap-6" : undefined}>
            {overviewImage && (
              <PreviewImage src={overviewImage} label={`${a.name} 사업개요 자료`} href={detailHref(a.slug, "overview")} />
            )}
            {overview.length > 0 && <dl className={styles.facts}>
              {overview.map(([label, value]) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>}
          </div>
          <Link className={styles.more} href={detailHref(a.slug, "overview")}>
            사업개요 자세히 보기 <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}
      {representativePlans.length > 0 && (
        <section className={styles.panel}>
          <h2 className={styles.heading}>대표 평면도</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {representativePlans.map((plan) => (
              <div key={plan.url} className="min-w-0 rounded-xl border border-emerald-100 bg-zinc-50 p-3 sm:p-4">
                <h3 className="text-lg font-extrabold text-emerald-950 sm:text-xl">
                  {plan.name.trim() || "평면도"}
                </h3>
                <PreviewImage
                  framed={false}
                  src={plan.url}
                  label={`${a.name} ${plan.name} 평면도`}
                  href={detailHref(a.slug, "plans")}
                />
              </div>
            ))}
          </div>
          <Link className={styles.more} href={detailHref(a.slug, "plans")}>
            타입별 평면도 보기 <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}
      {location.length > 0 && (
        <section className={styles.panel}>
          <p className={styles.eyebrow}>집눈 · 주변 환경</p>
          <h2 className={styles.heading}>입지 핵심 요약</h2>
          <dl className={styles.facts}>
            {location.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <p className={styles.note}>등록된 주요 항목 일부를 요약했습니다. 전체 내용과 예정·계획 사항은 상세 안내에서 확인하세요.</p>
          <Link className={styles.more} href={detailHref(a.slug, "location")}>
            입지환경 자료 보기 <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}
      <SubscriptionDetail apartment={a} archived />
      <ProjectGroupLinks apartment={a} />
      {!getDetailSections(a).length && (
        <p className="property-source">
          세부 자료를 확인 중입니다. 등록된 정보가 준비되면 상세 메뉴가
          표시됩니다.
        </p>
      )}
      {getDetailSections(a).length > 0 && (
        <p className="property-home-help">
          자세한{" "}
          {getDetailSections(a)
            .map((k) => sectionLabels[k])
            .join(" · ")}{" "}
          정보는 위 메뉴에서 확인하세요.{" "}
          <Link href={detailHref(a.slug, getDetailSections(a)[0])}>
            상세 정보 보기 →
          </Link>
        </p>
      )}
      {canInquire && (
        <section id="inquiry" tabIndex={-1} className="property-home-inquiry">
          <ReservationCard
              apartmentName={a.name}
              apartmentSlug={a.slug}
              floorPlanNames={[
                ...new Set(a.images.floorPlans.map((p) => p.name)),
              ]}
          />
        </section>
      )}
    </>
  );
}
