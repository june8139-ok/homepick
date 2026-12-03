"use client";
import Image from "next/image";
import { useState } from "react";
export default function PropertyGallery({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  const [index, setIndex] = useState(0);
  const active = Math.min(index, images.length - 1);
  if (!images.length) return null;
  return (
    <div className="property-hero-image">
      <Image
        src={images[active]}
        alt={`${name} 대표·갤러리 이미지 ${active + 1}`}
        fill
        priority
        quality={90}
        sizes="(max-width: 768px) 100vw, (min-width: 1024px) min(100vw, 1240px), 800px"
        className="object-cover lg:object-scale-down"
      />
      <a
        href={images[active]}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute right-3 top-3 hidden rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-zinc-900 shadow-sm lg:inline-flex"
      >
        원본 보기
      </a>
      {images.length > 1 && (
        <div className="property-gallery-controls">
          <button
            type="button"
            aria-label="이전 단지 사진"
            onClick={() =>
              setIndex((active - 1 + images.length) % images.length)
            }
          >
            ←
          </button>
          <span>
            {active + 1} / {images.length}
          </span>
          <button
            type="button"
            aria-label="다음 단지 사진"
            onClick={() => setIndex((active + 1) % images.length)}
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}
