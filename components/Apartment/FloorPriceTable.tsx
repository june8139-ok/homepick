"use client";

import { useState } from "react";

type Table = {
  line: string;
  rows: { floor: string; price: string }[];
};

export default function FloorPriceTable({ tables }: { tables: Table[] }) {
  const [selected, setSelected] = useState(0);
  const table = tables[selected] ?? tables[0];
  if (!table) return null;

  return (
    <div className="mx-3 mb-3 space-y-2 sm:mx-5">
      {table.line && (
        <label className="block min-w-0 text-xs font-semibold text-zinc-700">
          동·호 선택
          <select
            className="mt-1 block min-h-11 w-full min-w-0 truncate rounded-lg border border-zinc-300 bg-white px-2 text-sm focus-visible:outline-2 focus-visible:outline-emerald-600"
            value={tables[selected] ? selected : 0}
            onChange={(event) => setSelected(Number(event.target.value))}
          >
            {tables.map(({ line }, index) => <option key={index} value={index}>{line}</option>)}
          </select>
          <span className="mt-1 block break-keep text-zinc-600">{table.line}</span>
        </label>
      )}
      <dl className="divide-y divide-zinc-200 rounded-lg bg-white px-3 text-sm">
        {table.rows.map(({ floor, price }, index) => (
          <div key={index} className="flex justify-between gap-3 py-2">
            <dt>{floor}</dt>
            <dd className="font-bold">{price}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
