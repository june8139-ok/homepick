"""Convert the official school location CSV to the compact dataset used by Jibnun."""
import argparse
import csv
import io
import json
import math
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("csv_path", type=Path)
args = parser.parse_args()
raw = args.csv_path.read_bytes()
try:
    source = raw.decode("utf-8-sig")
except UnicodeDecodeError:
    source = raw.decode("cp949")

reader = csv.DictReader(io.StringIO(source))
required = {"학교ID", "학교명", "학교급구분", "운영상태", "위도", "경도"}
if not required.issubset(reader.fieldnames or []):
    parser.error("전국초중등학교위치표준데이터 CSV 열 이름을 확인해 주세요.")

schools = {}
for row in reader:
    school_id, name, level, status = (row[key].strip() for key in ("학교ID", "학교명", "학교급구분", "운영상태"))
    if not school_id or not name or status != "운영" or level not in {"초등학교", "중학교", "고등학교"}:
        continue
    try:
        lat, lng = float(row["위도"]), float(row["경도"])
    except (ValueError, TypeError):
        continue
    if math.isfinite(lat) and math.isfinite(lng) and 32 <= lat <= 40 and 124 <= lng <= 133:
        schools[school_id] = {"id": school_id, "name": name, "level": level, "lat": lat, "lng": lng}

if not schools:
    parser.error("운영 중이며 유효한 좌표가 있는 학교를 찾지 못했습니다.")

output = Path(__file__).resolve().parents[1] / "data" / "school-locations.json"
output.write_text(json.dumps(list(schools.values()), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
print(f"{len(schools)}개 학교를 저장했습니다.")
