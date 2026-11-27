"""NOAA ERDDAP CSV를 브라우저에서 읽는 고도 배열로 변환한다."""
import csv
import sys
from pathlib import Path


with open(sys.argv[1], encoding="utf-8", newline="") as file:
    reader = csv.reader(file)
    next(reader)  # 열 이름
    next(reader)  # 단위
    heights = [round(float(height)) for latitude, longitude, height in reader]

output = Path(__file__).with_name("elevation-data.js")
with output.open("w", encoding="utf-8", newline="\n") as file:
    file.write("// NOAA NCEI ETOPO 2022. 단위: m. 남쪽에서 북쪽, 0도에서 동쪽 순서.\n")
    file.write("const HEIGHT_COLS = 720;\nconst HEIGHT_ROWS = 360;\nconst HEIGHTS = [\n")
    for i in range(0, len(heights), 24):
        file.write("  " + ", ".join(map(str, heights[i:i + 24])) + ",\n")
    file.write("];\n")
