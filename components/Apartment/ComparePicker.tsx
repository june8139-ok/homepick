"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";

type CompareCandidate = { slug: string; name: string; region: string; nearby: boolean };

export default function ComparePicker({ base, candidates }: { base: { slug: string; name: string }; candidates: CompareCandidate[] }) {
  const router = useRouter();
  const searchId = useId();
  const [query, setQuery] = useState("");
  const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "");
  const keyword = normalize(query);
  const nearby = candidates.filter((candidate) => candidate.nearby);
  const results = keyword
    ? candidates.filter((candidate) => normalize(`${candidate.name} ${candidate.region}`).includes(keyword))
    : nearby;

  return (
    <section className="rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
      <p className="text-sm font-bold text-emerald-700">기준 단지</p>
      <p className="mt-1 text-lg font-extrabold">{base.name}</p>
      <label htmlFor={searchId} className="mt-6 block text-sm font-bold">
        비교할 단지 검색
      </label>
      <input
        id={searchId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="단지명 또는 지역"
        className="mt-2 w-full rounded-xl border border-zinc-300 px-4 py-3"
      />
      <h2 className="mt-6 text-sm font-bold">{keyword ? "검색 결과" : "같은 지역 단지"}</h2>
      {results.length ? (
        <ul className="mt-2 divide-y divide-zinc-100">
          {results.slice(0, 8).map((candidate) => (
            <li key={candidate.slug}>
              <button
                type="button"
                onClick={() => router.push(`/compare?${new URLSearchParams({ left: base.slug, right: candidate.slug })}`)}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-2 py-3 text-left hover:bg-emerald-50"
              >
                <span>
                  <span className="block font-bold">{candidate.name}</span>
                  <span className="text-xs text-zinc-600">{candidate.region}</span>
                </span>
                <span className="shrink-0 text-sm font-bold text-emerald-700">비교하기</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" className="mt-3 text-sm text-zinc-600">
          {keyword ? "검색 결과가 없어요." : "같은 지역 단지가 없어요. 단지명이나 지역을 입력해 검색해 보세요."}
        </p>
      )}
    </section>
  );
}
