import type { Apartment } from "../../types/apartment";
import { paymentFields, paymentRows } from "../../lib/apartmentPages";
import { isApplyHomeUnverified } from "../../lib/apartmentDisplay";
import UnitPriceCard from "./UnitPriceCard";

const rentalSchedule = [
  ["depositFirst", "계약 시"],
  ["depositRemainder", "나머지 계약금"],
  ["balance", "잔여 보증금"],
] as const;

const saleSchedule = [
  ["depositFirst", "1차 계약금"],
  ["depositRemainder", "나머지 계약금"],
  ["middlePayment", "중도금"],
  ["balance", "잔금"],
] as const;

function Detail({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border border-zinc-200">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-emerald-950 focus-visible:outline-2 focus-visible:outline-emerald-700 [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden="true" className="group-open:rotate-180">⌄</span>
      </summary>
      <div className="border-t border-zinc-100 px-4 py-3 text-sm leading-7 text-zinc-700">{children}</div>
    </details>
  );
}

export default function PropertyPricingDetails({ apartment }: { apartment: Apartment }) {
  const rental = apartment.housingSupplyType === "privateRental";
  const details = apartment.contractDetails?.trim();
  const verified = !isApplyHomeUnverified(apartment);
  const rawRows = new Map(paymentRows(apartment));
  const values = new Map(paymentFields.map(([key, label]) => [key, rawRows.get(label)?.trim()]));
  const detailsLines = rental && details ? details.split(/\r?\n/).map((line) => line.trim()).filter(Boolean) : [];
  const monthlyRows = detailsLines.flatMap((line) => {
    const match = /^(.+?)\s*[:：]\s*보증금\s*(.+?)\s*\+?\s*월세\s*(.+)$/u.exec(line);
    return match ? [{ type: match[1], deposit: match[2], rent: match[3] }] : [];
  });
  const monthly = monthlyRows[0];
  const jeonseIndex = detailsLines.findIndex((line) => /^전세(?:\s*임대)?\s*(?:가능)?$/u.test(line));
  const jeonse = jeonseIndex >= 0 && /^아파트\s+\d/u.test(detailsLines[jeonseIndex + 1] ?? "")
    ? detailsLines[jeonseIndex + 1] : undefined;
  const overview = apartment.priceDetail?.salePrice || apartment.price;
  const paymentCards = (rental ? rentalSchedule : saleSchedule).flatMap(([key, title]) => {
    const value = values.get(key);
    return value ? [{ title, value }] : [];
  });
  const terms = [
    { title: "대출·납부 조건", rows: rental ? [values.get("middlePayment")] : [] },
    { title: "옵션·혜택 및 계약 전 확인사항", rows: [values.get("options"), values.get("benefitConditions"), values.get("cautions")] },
  ];

  return (
    <div className="mt-6 space-y-7 sm:space-y-9">
      {rental && (overview || monthly || jeonse) && (
        <section>
          <h2 className="mb-3 text-xl font-extrabold text-emerald-950 sm:text-2xl">임대료 한눈에 보기</h2>
          {monthly && jeonse ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-6">
                <h3 className="text-sm font-bold text-emerald-900">{monthly.type} 월세형</h3>
                <p className="mt-2 break-keep text-lg font-extrabold text-emerald-950 sm:text-xl">보증금 {monthly.deposit} · 월 {monthly.rent}</p>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-6">
                <h3 className="text-sm font-bold text-emerald-900">아파트 전세형</h3>
                <p className="mt-2 break-keep text-lg font-extrabold text-emerald-950 sm:text-xl">보증금 {jeonse.replace(/^아파트\s+/u, "")}</p>
              </div>
            </div>
          ) : (
            <p className="whitespace-pre-line break-keep rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 text-lg font-bold text-emerald-950">{monthly ? `${monthly.type} · 보증금 ${monthly.deposit} · 월 ${monthly.rent}` : overview || jeonse}</p>
          )}
          {verified && values.get("depositTotal") && (
            <p className="mt-3 rounded-xl bg-zinc-50 px-4 py-3 text-sm font-semibold text-zinc-800">{values.get("depositTotal")}</p>
          )}
        </section>
      )}

      {monthlyRows.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl font-extrabold text-emerald-950">타입별 보증금·월세</h2>
          <dl className="divide-y divide-zinc-200 rounded-xl border border-zinc-200 px-4">
            {monthlyRows.map(({ type, deposit, rent }, index) => (
              <div key={index} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3 text-sm">
                <dt className="font-bold text-zinc-900">{type}</dt>
                <dd className="text-zinc-700">{deposit} · 월 {rent}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <UnitPriceCard apartment={apartment} />

      {(details || (verified && (rawRows.size > 0 || apartment.condition))) && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-emerald-950 sm:text-2xl">계약조건 상세 안내</h2>
          {verified && apartment.condition && (
            <p className="break-keep text-sm font-semibold text-emerald-900">{apartment.condition}</p>
          )}
          {!rental && verified && values.get("depositTotal") && (
            <p className="rounded-xl bg-zinc-50 px-4 py-3 text-sm font-semibold text-zinc-800">
              계약금 총액·비율 · {values.get("depositTotal")}
            </p>
          )}
          {verified && paymentCards.length > 0 && (
            <dl className={`grid gap-px overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-200 ${paymentCards.length > 2 ? rental ? "sm:grid-cols-3" : "sm:grid-cols-2" : "sm:grid-flow-col sm:auto-cols-fr"}`}>
              {paymentCards.map(({ title, value }) => (
                <div key={title} className="bg-emerald-50/60 p-4">
                  <dt className="text-xs font-bold text-emerald-800">{title}</dt>
                  <dd className="mt-1 break-keep text-sm font-bold leading-6 text-emerald-950">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {verified && terms.map(({ title, rows }) => rows.some(Boolean) && (
            <Detail key={title} title={title}>
              {rows.filter(Boolean).map((row, index) => <p key={index} className="whitespace-pre-line break-keep">{row}</p>)}
            </Detail>
          ))}
          {details && <Detail title={rental ? "월세·전세 및 계약조건 원문" : "계약조건 세부 안내"}><p className="whitespace-pre-line break-keep">{details}</p></Detail>}
        </section>
      )}
    </div>
  );
}
