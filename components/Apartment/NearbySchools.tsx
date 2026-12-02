import schoolLocations from "../../data/school-locations.json";

type School = {
  id: string;
  name: string;
  level: string;
  lat: number;
  lng: number;
};

const levels = ["초등학교", "중학교", "고등학교"];
const radiusMeters = 2000;
const radians = Math.PI / 180;

function distanceMeters(lat: number, lng: number, school: School) {
  const deltaLat = (school.lat - lat) * radians;
  const deltaLng = (school.lng - lng) * radians;
  const term = Math.sin(deltaLat / 2) ** 2 +
    Math.cos(lat * radians) * Math.cos(school.lat * radians) * Math.sin(deltaLng / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(Math.min(1, term)));
}

export default function NearbySchools({ lat, lng }: { lat?: number | null; lng?: number | null }) {
  if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng) ||
    lat < 32 || lat > 40 || lng < 124 || lng > 133) return null;

  const nearby = (schoolLocations as School[])
    .map((school) => ({ ...school, distance: distanceMeters(lat, lng, school) }))
    .filter(({ distance }) => distance <= radiusMeters)
    .sort((a, b) => a.distance - b.distance);
  const closest = levels.flatMap((level) => nearby.find((school) => school.level === level) ?? []);
  if (!closest.length) return null;

  return (
    <section className="my-6 rounded-2xl border border-zinc-200 p-4 sm:p-6">
      <h2 className="text-lg font-bold">가까운 학교</h2>
      <ul className="mt-3 divide-y divide-zinc-100">
        {closest.map(({ id, level, name, distance }) => (
          <li key={id} className="flex items-center justify-between gap-3 py-3 text-sm">
            <span><span className="mr-2 text-zinc-600">{level}</span><strong>{name}</strong></span>
            <span className="shrink-0 tabular-nums">{Math.round(distance).toLocaleString("ko-KR")}m</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs leading-5 text-zinc-600">
        반경 2km 이내 학교급별 가장 가까운 학교입니다. 거리는 단지 좌표 기준 직선거리이며,
        배정 학교는 통학구역에서 확인해 주세요.
      </p>
      <a href="https://www.data.go.kr/data/15021148/standard.do" className="mt-2 inline-block text-xs underline">
        출처: 전국초중등학교위치표준데이터
      </a>
    </section>
  );
}
