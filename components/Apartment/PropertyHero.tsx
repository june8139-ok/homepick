import PropertyCompareDialog from "./PropertyCompareDialog";
import { conditionHistoryId, getApartmentConditionHistory } from "../../lib/apartmentConditionHistory";
import { canAcceptApartmentInquiry } from "../../lib/apartmentInquiryPolicy";
import Image from "next/image";
import PropertyGallery from "./PropertyGallery";
import Link from "next/link";
import type { Apartment } from "../../types/apartment";
import { getHousingRepresentativePrices, getListingCardPrice, getMoveInText, isApplyHomeUnverified } from "../../lib/apartmentDisplay";
import { getListingStage } from "../../lib/listingStage";
import {
  detailHref,
  getDetailSections,
  getDetailPageSections,
  sectionLabels,
  sectionImages,
  validImage,
} from "../../lib/apartmentPages";
import styles from "./PropertyPricePreview.module.css";
import priceStyles from "./PropertyHeroPrice.module.css";
import InquiryActions from "./InquiryActions";
import ApartmentDataTrust from "./ApartmentDataTrust";
export default function PropertyHero({
  apartment: a,
}: {
  apartment: Apartment;
}) {
  const stage = getListingStage(a);
  const first = stage === "firstCome";

  const representativePrice = getListingCardPrice(a, first);
  const price = representativePrice.text;
  const subscription = stage === "subscription";
  const rental = a.housingSupplyType === "privateRental";
  const priceParts = !rental
    ? price.match(/^(\d+(?:\.\d+)?\s*(?:㎡|m²|m2))\s*(.+)$/u)
    : null;
  const reviewed = !isApplyHomeUnverified(a);
  const clean = (value?: string) => {
    const text = value?.trim() || "";
    return ["-", "없음", "정보 없음", "확인 필요"].includes(text) ? "" : text;
  };
  const paymentRows = reviewed && !rental
    ? [
        ["계약금", clean(a.priceDetail?.contractPrice)],
        ["중도금", a.evaluation?.middlePaymentType === "not-applicable" ? "" : clean(a.priceDetail?.middlePayment)],
      ].filter(([, value]) => value)
    : [];
  const condition = reviewed ? clean(a.condition) : "";
  const sections = getDetailPageSections(a);
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const datedUpdates = getDetailSections(a).includes("pricing")
    ? getApartmentConditionHistory(a).flatMap((item) => {
        const date = item.date?.trim().replace(/[./]/g, "-");
        if (!item.title?.trim() || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
        if (item.dateType === "unknown" || item.dateType === "month-only") return [];
        const parsed = new Date(date);
        if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return [];
        return [{ item, date }];
      }).sort((left, right) => left.date.localeCompare(right.date))
    : [];
  const update = datedUpdates.find(({ date }) => date > today) ?? datedUpdates.at(-1);
  const updateLink = update && (
    <Link
      href={`${detailHref(a.slug, sections.includes("pricing") ? "pricing" : undefined)}#${conditionHistoryId}`}
      className="mt-3 flex min-w-0 items-center gap-2 rounded-lg border border-emerald-900/10 bg-emerald-50/60 px-3 py-2 text-sm text-emerald-950 hover:bg-emerald-50"
    >
      <span className="shrink-0 text-xs font-semibold">
        {update.date > today ? "예정" : update.item.dateType === "changed" ? "최근 변경" : "최근 소식"}
      </span>
      <time className="shrink-0 text-xs tabular-nums" dateTime={update.date}>
        {update.date.slice(5).replace("-", ".")}
      </time>
      <span className="min-w-0 flex-1 truncate font-medium">{update.item.title}</span>
      <span aria-hidden="true" className="shrink-0">›</span>
    </Link>
  );
  const typedPrices = rental ? [] : getHousingRepresentativePrices(a);
  const noticeSupply = Number(a.totalSupply ?? a.applyHome?.TOT_SUPLY_HSHLDCO);
  const supplyText = Number.isFinite(noticeSupply) && noticeSupply > 0
    ? `공고 공급 ${noticeSupply.toLocaleString("ko-KR")}세대`
    : "";
  const subscriptionSummary = supplyText
    ? `${a.name}의 이번 모집공고 공급 규모는 ${noticeSupply.toLocaleString("ko-KR")}세대입니다. 청약 일정과 주택형별 공급 물량은 아래에서 확인할 수 있습니다.`
    : "";
  const intro = a.jibnunSummary?.trim() || (subscription ? subscriptionSummary : "");
  const priceLabel = rental ? "임대보증금" : subscription ? representativePrice.label : "분양가";
  const facts = [
    ...(typedPrices.length
      ? typedPrices.map(({ label, text }) => [label, text])
      : [[priceLabel, price]]),
    ["계약조건", a.condition],
    ["입주예정", getMoveInText(a)],
    ["규모", a.projectInfo?.totalHouseholds || a.projectInfo?.scale],
    ...(subscription ? [["공고 공급", supplyText.replace("공고 공급 ", "")]] : []),
  ].filter(([, value]) => Boolean(value));
  const quickLinks = (
    <div className={subscription ? "flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-semibold text-emerald-900 [&_button]:min-h-11 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center" : "property-quick-links items-center"}>
      <PropertyCompareDialog key={a.slug} base={{ slug: a.slug, name: a.name, cityName: a.cityName, districtName: a.districtName }} />
      <Link href="/favorites">관심단지 보기 ♡</Link>
    </div>
  );
  return (
    <section className="property-hero">
      <div className="min-w-0">
        <PropertyGallery
          key={a.slug}
          name={a.name}
          images={[
            ...new Set([a.images.hero, ...a.images.gallery].filter(validImage)),
          ]}
        />
      </div>
      <div className="property-hero-summary">
        <div className={subscription ? "space-y-5" : "property-hero-overview"}>
          <div className={subscription ? "flex flex-wrap items-start justify-between gap-x-6 gap-y-2" : "min-w-0"}>
            <div className="min-w-0">
              <p className="property-status">
              {first
                ? "선착순 분양"
                : stage === "soldOut"
                  ? "분양완료 · 보관 정보"
                  : stage === "subscription"
                    ? a.status || "청약 정보"
                    : "단지 정보"}
              {a.housingSupplyType === "privateRental" ? " · 민간임대" : ""}
            </p>
            <h1>{a.name}</h1>
            <p className="property-address">{a.region}</p>
            {intro && (
              <p className="property-intro">
                {stage === "subscription" ? intro : intro.slice(0, 240)}
                {stage !== "subscription" && intro.length > 240 ? "…" : ""}
              </p>
            )}
            </div>
            {subscription && quickLinks}
          </div>
          <dl className={subscription ? "flex flex-wrap overflow-hidden rounded-xl border border-emerald-950/10 bg-emerald-50/40" : "property-summary-grid"}>
            {facts.map(([label, value]) => (
                <div key={label} className={subscription ? "min-w-[8.5rem] flex-1 px-4 py-3 sm:px-5" : undefined}>
                  <dt className={subscription ? "text-xs font-medium text-emerald-900" : undefined}>{label}</dt>
                  <dd className={subscription ? "mt-1 break-keep text-sm font-semibold text-zinc-950" : undefined}>
                    {label === "분양가" && priceParts ? (
                      <span className={priceStyles.price}>
                        <span className={priceStyles.area}>{priceParts[1]}</span>{" "}
                        <span className={priceStyles.amount}>{priceParts[2]}</span>
                      </span>
                    ) : value}
                  </dd>
                </div>
              ))}
          </dl>
        </div>
        {updateLink}
        {!subscription && quickLinks}
        <div className={subscription ? "mt-4" : "property-hero-footer"}>
          <ApartmentDataTrust apartment={a} />
          {first && canAcceptApartmentInquiry(a) && (
            <InquiryActions apartmentSlug={a.slug} apartmentName={a.name} />
          )}
        </div>
      </div>
      {sections.length > 0 && (
        <nav className="property-page-cards" aria-label="단지 정보 바로가기">
          <h2 className="col-span-full mb-1 mt-4 hidden border-t border-zinc-200 pt-5 text-lg font-bold lg:block">
            단지 정보 더 보기
          </h2>
          {sections.map((key) => (
            <Link key={key} href={detailHref(a.slug, key)}>
              {key === "pricing" ? (
                <div className={`property-page-preview ${styles.preview}`}>
                  <div className={styles.brand}>집눈 · {rental ? "임대조건" : "분양정보"}</div>
                  <div className={styles.label}>{rental ? "임대조건" : "분양가"}</div>
                  <div className={styles.price}>{clean(price) || "가격 확인 중"}</div>
                  <div className={styles.details}>
                    {paymentRows.length > 0 ? paymentRows.map(([label, value]) => (
                      <div className={styles.row} key={label}>
                        <div className={styles.term}>{label}</div>
                        <div className={styles.value}>{value}</div>
                      </div>
                    )) : (
                      <div className={styles.condition}>
                        {condition || "상세 조건을 확인해 주세요"}
                      </div>
                    )}
                  </div>
                </div>
              ) : (sectionImages(a, key)[0] || a.images.hero) ? (
                <div className="property-page-preview">
                  <Image
                    src={sectionImages(a, key)[0] || a.images.hero!}
                    alt={`${a.name} ${sectionLabels[key]} 바로가기`}
                    fill
                    sizes="(max-width:768px) 45vw,280px"
                    quality={88}
                    className={
                      key === "plans" ? "object-contain" : "object-cover"
                    }
                  />
                </div>
              ) : null}
              <span>{rental && key === "pricing" ? "임대·계약조건" : sectionLabels[key]}</span>
              <small>
                {key === "pricing"
                  ? rental ? "보증금과 임대조건 확인" : "가격과 납부조건 확인"
                  : key === "plans"
                    ? "타입별 구조 살펴보기"
                    : key === "overview"
                      ? "규모와 사업정보 확인"
                      : "교통·교육·생활환경"}
              </small>
              <b aria-hidden="true">↗</b>
            </Link>
          ))}
        </nav>
      )}
    </section>
  );
}
