"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  detailHref,
  sectionLabels,
  type DetailSection,
} from "../../lib/apartmentPages";
import { JIBNUN_PHONE, JIBNUN_PHONE_HREF } from "../../lib/jibnunContact";
import FavoriteButton from "./FavoriteButton";
export default function PropertyNav({
  slug,
  name,
  region,
  sections,
  showPhone,
  showTabs = true,
}: {
  slug: string;
  name: string;
  region: string;
  sections: DetailSection[];
  showPhone: boolean;
  showTabs?: boolean;
}) {
  const pathname = usePathname();
  const home = detailHref(slug);
  const current = decodeURIComponent(pathname);
  return (
    <div className="property-nav">
      <div className="property-nav-title">
        <div>
          <span>{region}</span>
          <p>
            <Link href={home} className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
              {name}
            </Link>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {showPhone && (
            <a
              href={JIBNUN_PHONE_HREF}
              className="hidden min-h-11 items-center rounded-xl border border-white/30 px-3 text-sm font-semibold text-white hover:bg-white/10 md:inline-flex"
            >
              집눈 대표번호 {JIBNUN_PHONE}
            </a>
          )}
          <FavoriteButton slug={slug} apartmentName={name} />
        </div>
      </div>
      {showTabs && <nav aria-label="단지 상세 메뉴">
        <Link
          href={home}
          aria-current={
            current === decodeURIComponent(home) ? "page" : undefined
          }
        >
          단지홈
        </Link>
        {sections.map((key) => (
          <Link
            key={key}
            href={detailHref(slug, key)}
            aria-current={current.endsWith(`/${key}`) ? "page" : undefined}
          >
            {sectionLabels[key]}
          </Link>
        ))}
      </nav>}
    </div>
  );
}
