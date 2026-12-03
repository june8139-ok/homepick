"use client";

import {
  useId,
  useState,
} from "react";

import type {
  ApartmentConditionHistoryItem,
} from "../../types/apartment";

type Props = {
  items?: ApartmentConditionHistoryItem[];
};

function getDateLabel(
  item: ApartmentConditionHistoryItem
) {
  const date =
    item.date?.trim();

  switch (item.dateType) {
    case "changed":
      return date
        ? `변경일 ${date}`
        : "변경일 확인 필요";

    case "month-only":
      return date
        ? `${date} 기준 확인`
        : "연월 확인 필요";

    case "unknown":
      return "날짜 미확인";

    case "checked":
    default:
      return date
        ? `확인일 ${date}`
        : "확인일 입력 필요";
  }
}

function getContractLabel(
  value?: string
) {
  const labels: Record<string, string> = {
    "fixed-500": "계약금 500만원",
    "fixed-1000": "계약금 1,000만원",
    "ratio-5": "계약금 5%",
    "ratio-10": "계약금 10%",
    unknown: "확인 필요",
  };

  return labels[
    value || "unknown"
  ] ?? value ?? "확인 필요";
}

function getMiddlePaymentLabel(
  value?: string
) {
  const labels: Record<string, string> = {
    free: "중도금 무이자",
    "partial-free": "일부 무이자",
    "interest-deferred": "이자후불제",
    self: "자납",
    unknown: "확인 필요",
  };

  return labels[
    value || "unknown"
  ] ?? value ?? "확인 필요";
}

function getOptionLabel(
  value?: string
) {
  const labels: Record<string, string> = {
    "balcony-and-options-free":
      "발코니+옵션 무상",
    "balcony-free":
      "발코니 무상",
    "some-options-free":
      "일부 옵션 무상",
    paid: "유상",
    unknown: "확인 필요",
  };

  return labels[
    value || "unknown"
  ] ?? value ?? "확인 필요";
}

function getCashBenefitLabel(
  value?: string
) {
  const labels: Record<string, string> = {
    "over-2000":
      "2,000만원 이상",
    "over-1000":
      "1,000만원 이상",
    small: "1,000만원 미만",
    none: "없음",
    unknown: "확인 필요",
  };

  return labels[
    value || "unknown"
  ] ?? value ?? "확인 필요";
}

function getBalanceSupportLabel(
  value?: string
) {
  const labels: Record<string, string> = {
    yes: "지원 있음",
    no: "일반 잔금",
    unknown: "확인 필요",
  };

  return labels[
    value || "unknown"
  ] ?? value ?? "확인 필요";
}

function dateKey(item: ApartmentConditionHistoryItem) {
  if (item.dateType === "unknown") return 0;
  const match = /^(\d{4})[-.](\d{1,2})(?:[-.](\d{1,2}))?$/.exec(item.date?.trim() ?? "");
  if (!match) return 0;
  const [, year, month, day = "0"] = match;
  return Number(year) * 10000 + Number(month) * 100 + Number(day);
}

export default function ConditionHistory({ items = [] }: Props) {
  const [expanded, setExpanded] = useState(false);
  const accordionName = useId();
  if (!items.length) return null;

  const sorted = items.map((item, index) => ({ item, index, date: dateKey(item) }))
    .sort((a, b) => b.date - a.date || b.index - a.index);
  const visible = expanded ? sorted : sorted.slice(0, 3);

  return (
    <div>
      <div className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200">
        {visible.map(({ item, index, date }, position) => (
          <details key={index} name={accordionName} className="group">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-3 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-600 sm:px-4 [&::-webkit-details-marker]:hidden">
              <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-xs font-semibold text-zinc-600">{getDateLabel(item)}</span>
                {position === 0 && date > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">최신</span>
                )}
                <span className="break-keep text-sm font-bold text-[#132238]">{item.title || "조건 변경"}</span>
              </span>
              <span aria-hidden="true" className="shrink-0 text-emerald-700 group-open:rotate-180">⌄</span>
            </summary>
            <div className="border-t border-zinc-100 bg-zinc-50 px-3 py-3 sm:px-4">
              {item.description && (
                <p className="mb-3 whitespace-pre-line break-keep text-sm leading-6 text-zinc-700">{item.description}</p>
              )}
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-5">
                <Info title="계약금" value={getContractLabel(item.contractType)} />
                <Info title="중도금" value={getMiddlePaymentLabel(item.middlePaymentType)} />
                <Info title="발코니/옵션" value={getOptionLabel(item.optionBenefitType)} />
                <Info title="현금혜택" value={getCashBenefitLabel(item.cashBenefitType)} />
                <Info title="잔금지원" value={getBalanceSupportLabel(item.balanceSupport)} />
              </dl>
            </div>
          </details>
        ))}
      </div>

      {items.length > 3 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-zinc-200 px-4 text-sm font-bold text-zinc-700 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          {expanded ? "이전 이력 접기" : `이전 이력 ${items.length - 3}개 더 보기`}
        </button>
      )}
    </div>
  );
}

function Info({ title, value }: { title: string; value: string }) {
  return (
    <div className="text-xs sm:text-sm">
      <dt className="text-zinc-600">{title}</dt>
      <dd className="mt-0.5 font-bold text-[#132238]">{value}</dd>
    </div>
  );
}
