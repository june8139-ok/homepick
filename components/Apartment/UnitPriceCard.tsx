import FloorPriceTable from "./FloorPriceTable";
import { supplyPriceTableUrl } from "../../lib/supplyPriceTableUrl";
import { useId } from "react";
import type {
  Apartment,
  UnitPrice,
  UnitTypePrice,
  FloorPrice,
} from "../../types/apartment";

type Props = {
  apartment: Apartment;
  title?: string;
};

function validPrice(
  value?: number | null
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value > 0
  );
}

function formatPrice(
  value?: number | null
) {
  if (!validPrice(value)) {
    return "";
  }

  const amount = Math.round(value);
  const eok = Math.floor(amount / 10000);
  const manwon = amount % 10000;

  if (eok === 0) {
    return `${amount.toLocaleString("ko-KR")}만원`;
  }

  if (manwon === 0) {
    return `${eok}억원`;
  }

  return `${eok}억 ${manwon.toLocaleString(
    "ko-KR"
  )}만원`;
}

function explicitMinimumOfUnit(
  unit: UnitPrice
) {
  const values = [
    unit.minPrice,
    ...(unit.types ?? []).map(
      (type) => type.minPrice
    ),
  ].filter(validPrice);

  return values.length > 0
    ? Math.min(...values)
    : null;
}

function highestPublishedTopPrice(
  unit: UnitPrice
) {
  const values = [
    unit.maxPrice,
    ...(unit.types ?? []).map(
      (type) => type.maxPrice
    ),
  ].filter(validPrice);

  return values.length > 0
    ? Math.max(...values)
    : null;
}

function unitDisplayPrice(
  unit: UnitPrice,
  privateRental = false
) {
  const explicitMinimum =
    explicitMinimumOfUnit(unit);

  if (validPrice(explicitMinimum)) {
    return {
      value: explicitMinimum,
      label: privateRental
        ? "평형 최저 임대보증금"
        : "평형 최저 분양가",
      text: `${formatPrice(explicitMinimum)}부터`,
      isActualMinimum: true,
    };
  }

  const highestTopPrice =
    highestPublishedTopPrice(unit);

  if (validPrice(highestTopPrice)) {
    return {
      value: highestTopPrice,
      label: privateRental
        ? "평형 최고 임대보증금"
        : "평형 최고 공급가",
      text: formatPrice(highestTopPrice),
      isActualMinimum: false,
    };
  }

  return {
    value: null,
    label: privateRental
      ? "임대보증금"
      : "분양가",
    text: "가격 확인 중",
    isActualMinimum: false,
  };
}

function typePriceText(
  minPrice?: number | null,
  maxPrice?: number | null
) {
  const hasMin = validPrice(minPrice);
  const hasMax = validPrice(maxPrice);

  if (hasMin && hasMax) {
    const minimum = Math.min(
      minPrice,
      maxPrice
    );
    const maximum = Math.max(
      minPrice,
      maxPrice
    );

    if (minimum === maximum) {
      return formatPrice(minimum);
    }

    return `${formatPrice(minimum)} ~ ${formatPrice(
      maximum
    )}`;
  }

  if (hasMin) {
    return `${formatPrice(minPrice)}부터`;
  }

  if (hasMax) {
    return `최고 공급가 ${formatPrice(maxPrice)}`;
  }

  return "가격 확인 중";
}

function UnitTypeDetails({
  unit,
  privateRental = false,
}: {
  unit: UnitPrice;
  privateRental?: boolean;
}) {
  const accordionName = useId();
  const types = unit.types ?? [];
  const groups = new Map<string | number, {
    types: UnitTypePrice[];
    rows: { floor: string; price: number }[];
    priceText: string;
    lines: { line: string; rows: { floor: string; price: number }[] }[];
  }>();

  types.forEach((type, index) => {
    const validRows = (prices: FloorPrice[] = []) => prices.flatMap(({ floor, price }) =>
      floor.trim() && validPrice(price) ? [{ floor: floor.trim(), price }] : []
    );
    const rows = privateRental ? [] : validRows(type.floorPrices);
    const lines = privateRental ? [] : (type.floorPriceGroups ?? []).flatMap(({ line, rows }) => {
      const prices = validRows(rows);
      return line.trim() && prices.length ? [{ line: line.trim(), rows: prices }] : [];
    });
    const amounts = (lines.length ? lines.flatMap(({ rows }) => rows) : rows).map(({ price }) => price);
    const priceText = typePriceText(
      type.minPrice ?? (amounts.length ? Math.min(...amounts) : null),
      type.maxPrice ?? (amounts.length ? Math.max(...amounts) : null)
    );
    const key = !lines.length && rows.length
      ? JSON.stringify([priceText, rows.map(({ floor, price }) => JSON.stringify([floor, price])).sort()])
      : index;
    const group = groups.get(key);
    if (group) group.types.push(type);
    else groups.set(key, { types: [type], rows, lines, priceText });
  });

  if (types.length === 0) {
    return null;
  }

  return (
    <details className="group border-t border-zinc-100">
      <summary
        className="
          flex cursor-pointer list-none
          items-center justify-between gap-2
          px-3 py-2.5 text-xs
          font-extrabold text-zinc-600
          transition hover:bg-zinc-50
          hover:text-zinc-900
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-inset
          focus-visible:ring-emerald-500
          sm:px-5 sm:py-4 sm:text-sm
        "
      >
        <span className="truncate">
          <span className="sm:hidden">
            타입별 가격
          </span>
          <span className="hidden sm:inline">
            타입별 공급가격 보기
          </span>
        </span>

        <span
          className="
            inline-flex h-7 w-7 shrink-0
            items-center justify-center
            rounded-full bg-zinc-100
            text-xs text-zinc-500
            transition duration-200
            group-open:rotate-180
            group-open:bg-emerald-100
            group-open:text-emerald-700
            sm:h-8 sm:w-8 sm:text-base
          "
        >
          ↓
        </span>
      </summary>

      <div className="divide-y divide-zinc-100 border-t border-zinc-100 bg-zinc-50/60">
        {Array.from(groups.values(), ({ types: members, rows, lines, priceText }, index) => {
          const summary = (
            <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <span className="flex flex-wrap items-center gap-2">
                {members.map((type, memberIndex) => (
                  <span key={memberIndex} className="inline-flex items-center gap-1.5 text-xs">
                    <strong className="rounded-lg bg-white px-2 py-1 text-zinc-800 ring-1 ring-zinc-200">
                      {type.typeName}
                    </strong>
                    {typeof type.households === "number" && type.households > 0 && (
                      <span className="text-zinc-600">{type.households.toLocaleString("ko-KR")}세대</span>
                    )}
                  </span>
                ))}
              </span>
              <span className="break-keep text-sm font-bold text-zinc-900">{priceText}</span>
            </span>
          );

          if (!rows.length && !lines.length) {
            return <div key={index} className="px-3 py-3 sm:px-5">{summary}</div>;
          }

          return (
            <details key={index} name={accordionName} className="group/floors">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-3 hover:bg-white focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-600 sm:px-5 [&::-webkit-details-marker]:hidden">
                <span className="block min-w-0 flex-1">
                  {summary}
                  <span className="mt-1 block text-xs font-semibold text-emerald-700">
                    {members.length > 1 ? "공통 층별 가격" : "층별 가격"}
                  </span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-emerald-700 group-open/floors:rotate-180">⌄</span>
              </summary>
              <FloorPriceTable tables={(lines.length ? lines : [{ line: "", rows }]).map((table) => ({
                line: table.line,
                rows: table.rows.map(({ floor, price }) => ({ floor, price: formatPrice(price) })),
              }))} />
            </details>
          );
        })}
      </div>
    </details>
  );
}

function UnitCard({
  unit,
  privateRental = false,
}: {
  unit: UnitPrice;
  privateRental?: boolean;
}) {
  const display = unitDisplayPrice(
    unit,
    privateRental
  );

  return (
    <article
      className="
        min-w-0 overflow-hidden rounded-2xl
        border border-zinc-200 bg-white
        transition duration-200 sm:rounded-3xl
        sm:hover:-translate-y-0.5
        sm:hover:shadow-md
      "
    >
      <div
        className="
          flex min-h-[126px] flex-col
          justify-between gap-3 bg-zinc-50/70
          p-3 sm:min-h-0 sm:flex-row
          sm:items-center sm:gap-4
          sm:border-b sm:border-zinc-100
          sm:p-5
        "
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
          <span
            className="
              inline-flex min-w-14 items-center
              justify-center rounded-xl
              bg-emerald-100 px-3 py-1.5
              text-base font-black text-emerald-800
              sm:min-w-20 sm:rounded-2xl
              sm:px-4 sm:py-2 sm:text-lg
            "
          >
            {unit.area}
          </span>

          {typeof unit.households === "number" &&
            unit.households > 0 && (
              <span
                className="
                  rounded-full bg-white px-2 py-1
                  text-[9px] font-bold text-zinc-500
                  ring-1 ring-zinc-200
                  sm:px-3 sm:py-1.5 sm:text-xs
                "
              >
                {unit.households.toLocaleString(
                  "ko-KR"
                )}
                세대
              </span>
            )}
        </div>

        <div className="min-w-0 sm:text-right">
          <p className="text-[12px] font-semibold text-zinc-400 sm:text-xs">
            {display.label}
          </p>

          <p className="mt-1 break-keep text-base font-black leading-6 text-zinc-900 sm:text-xl sm:leading-7">
            {display.text}
          </p>
        </div>
      </div>

      <UnitTypeDetails
        unit={unit}
        privateRental={privateRental}
      />
    </article>
  );
}

export default function UnitPriceCard({
  apartment,
  title,
}: Props) {
  const privateRental =
    apartment.housingSupplyType === "privateRental";

  const displayTitle =
    title ??
    (privateRental
      ? "평형별 임대보증금"
      : "평형별 분양가");

  const info = apartment.priceInfo;
  const units = info?.units ?? [];
  const average = info?.averagePricePerPyeong;
  const tableUrl = supplyPriceTableUrl(info?.supplyPriceTableUrl);
  const tableLink = tableUrl && (
    <a
      href={tableUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-emerald-200 px-3 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 sm:px-4"
    >
      <span>동·층별 공급금액표 보러가기</span>
      <span className="shrink-0 text-xs">새 탭 ↗</span>
    </a>
  );

  const hasStructuredPrice =
    units.length > 0 ||
    validPrice(average);

  if (!hasStructuredPrice) {
    return (
      <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-7">
        <p className="text-xs font-bold text-emerald-600 sm:text-sm">
          PRICE
        </p>

        <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
          {displayTitle}
        </h2>

        <div className="mt-4 rounded-xl border border-zinc-100 bg-zinc-50 p-4 sm:mt-5 sm:rounded-2xl sm:p-5">
          <p className="text-[10px] font-semibold text-zinc-500 sm:text-xs">
            {privateRental
              ? "임대보증금"
              : "분양가"}
          </p>

          <p className="mt-1 break-keep text-lg font-black text-zinc-900 sm:mt-2 sm:text-xl">
            {apartment.price ||
              apartment.priceDetail?.salePrice ||
              "가격 확인 중"}
          </p>
        </div>

        {tableLink && <div className="mt-3">{tableLink}</div>}

        <p className="mt-3 text-[10px] leading-5 text-zinc-400 sm:mt-4 sm:text-xs">
          {privateRental
            ? "임대보증금과 월 임대료는 계약조건을 함께 확인해주세요."
            : "평형별 가격과 적용 계약조건을 확인해주세요."}
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-7">
      <div>
        <p className="text-xs font-bold text-emerald-600 sm:text-sm">
          PRICE
        </p>

        <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
          {displayTitle}
        </h2>

        <p className="mt-1 break-keep text-xs leading-5 text-zinc-500 sm:mt-2 sm:text-sm sm:leading-6">
          {privateRental
            ? "등록된 임대보증금 기준입니다. 월 임대료와 전세형 조건은 계약조건을 함께 확인해주세요."
            : "등록된 최저가 또는 최고 공급가 기준입니다. 각 평형을 펼치면 타입별 가격을 확인할 수 있습니다."}
        </p>
      </div>

      {units.length > 0 && (
        <div
          className="
            mt-5 grid grid-cols-1 gap-3
            sm:grid-cols-2 sm:gap-4
            lg:mt-7 lg:grid-cols-2 lg:gap-5
          "
        >
          {units.map((unit, index) => (
            <UnitCard
              key={`${unit.area}-${index}`}
              unit={unit}
              privateRental={privateRental}
            />
          ))}
        </div>
      )}

      <div className="mt-4 grid gap-3 sm:mt-6">
        {!privateRental &&
          (validPrice(average) ||
            apartment.priceDetail?.pricePerPyeong) && (
            <div className="min-w-0 rounded-xl bg-zinc-50 p-3 sm:rounded-2xl sm:p-4">
              <p className="text-[10px] font-semibold text-zinc-500 sm:text-xs">
                평균 평당가
              </p>

              <p className="mt-1 break-keep text-xs font-black leading-5 text-zinc-900 sm:mt-2 sm:text-base sm:leading-6">
                {validPrice(average)
                  ? `${Math.round(average).toLocaleString(
                      "ko-KR"
                    )}만원`
                  : apartment.priceDetail?.pricePerPyeong ||
                    "확인 중"}
              </p>
            </div>
          )}

        {tableLink}

        <div className="min-w-0 rounded-xl bg-blue-50 p-3 sm:rounded-2xl sm:p-4">
          <p className="text-[10px] font-semibold text-blue-700 sm:text-xs">
            가격 기준
          </p>

          <p className="mt-1 line-clamp-3 break-keep text-[10px] font-bold leading-4 text-blue-900/80 sm:mt-2 sm:text-sm sm:leading-6">
            {(privateRental &&
            info?.note?.includes("청약홈")
              ? ""
              : info?.note) ||
              (privateRental
                ? "등록된 임대보증금 기준이며 월 임대료는 별도입니다. 최신 임대조건을 확인해주세요."
                : "등록된 공급금액 기준입니다. 계약 전 모집공고와 최신 안내를 확인해주세요.")}
          </p>
        </div>
      </div>
    </section>
  );
}