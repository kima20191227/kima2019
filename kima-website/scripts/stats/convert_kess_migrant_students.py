"""교육통계서비스(KESS) '유초중등 행정구역별 부모출신국가별 이주배경 학생수(2012-2026)' xlsx
→ src/data/stats/migrant-students.json

원본: https://kess.kedi.re.kr (교육통계 > 시도별 행정구별 유형별 부모국적별 다문화학생)
사용: python scripts/stats/convert_kess_migrant_students.py data-raw/kess/multi.xlsx
주의: 시도마다 '소계' 행이 따로 있어 전체를 그냥 더하면 2배가 된다 → 행정구역이 '소계'인 행은 시도 합계로만 쓴다.
"""
import json, os, re, sys
from collections import defaultdict
import openpyxl

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SIDO_FULL = {'서울': '서울특별시', '부산': '부산광역시', '대구': '대구광역시', '인천': '인천광역시', '광주': '광주광역시',
             '대전': '대전광역시', '울산': '울산광역시', '세종': '세종특별자치시', '경기': '경기도', '강원': '강원특별자치도',
             '충북': '충청북도', '충남': '충청남도', '전북': '전북특별자치도', '전남': '전라남도', '경북': '경상북도',
             '경남': '경상남도', '제주': '제주특별자치도'}
LEVEL = {'초등학교': 'elementary', '중학교': 'middle', '고등학교': 'high', '각종학교': 'other'}


def num(v):
    return int(v) if isinstance(v, (int, float)) else 0


def main(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb.worksheets[0]
    head_names = None
    years = defaultdict(lambda: defaultdict(int))              # 연도 → 학제 → 합
    latest_year = 0
    store = []                                                  # 최신연도 행 보관
    rows = ws.iter_rows(values_only=True)
    for i, r in enumerate(rows):
        if r and r[3] == '학제':
            pass
        if r and '일본' in [str(x) for x in r[:20] if x] and head_names is None:
            head_names = {j: re.sub(r'\s*\([^)]*년[^)]*\)', '', str(v)).replace('\n', '').strip() for j, v in enumerate(r) if v and 7 <= j <= 84}
            continue
        if not r or not isinstance(r[0], int):
            continue
        y, sido, gu, lv = r[0], r[1], r[2], (r[3] or '').strip()
        if lv not in LEVEL:
            continue
        if gu != '소계':
            years[y][LEVEL[lv]] += num(r[4])
        latest_year = max(latest_year, y)
        if y >= 2025:
            store.append(r)
    trend = []
    for y in sorted(years):
        d = years[y]
        trend.append({'year': y, 'total': sum(d.values()), **{k: d[k] for k in LEVEL.values()}})
    # 합계 검증(2025년 교육부 발표 202,208명)
    t25 = next(t for t in trend if t['year'] == 2025)
    assert t25['total'] == 202208, t25

    cur = [r for r in store if r[0] == latest_year]
    sido, sgg, nat = {}, [], defaultdict(int)
    for r in cur:
        s = SIDO_FULL[r[1]]
        lv = LEVEL[r[3].strip()]
        if r[2] == '소계':
            e = sido.setdefault(s, {'name': s, 'total': 0, 'elementary': 0, 'middle': 0, 'high': 0, 'other': 0})
            e[lv] += num(r[4]); e['total'] += num(r[4])
            continue
        for j, nm in head_names.items():
            if (j - 4) % 3 == 0:
                nat[nm] += num(r[j])
    by = defaultdict(lambda: defaultdict(int))
    for r in cur:
        if r[2] != '소계':
            by[(SIDO_FULL[r[1]], r[2])][LEVEL[r[3].strip()]] += num(r[4])
    for (s, g), d in by.items():
        sgg.append({'sido': s, 'name': g, 'total': sum(d.values())})
    # 이름이 겹치는 항목(예: 러시아·중앙아시아)은 합산됨. 0명 국적 제외, 항목 중 '이주배경 학생 전체'는 제외
    nat.pop('이주배경 학생 전체', None)
    nat = {k: v for k, v in nat.items() if v}
    nat = dict(sorted(nat.items(), key=lambda kv: -kv[1]))
    total_latest = trend[-1]['total']
    assert sum(e['total'] for e in sido.values()) == total_latest, (sum(e['total'] for e in sido.values()), total_latest)
    out = {'baseDate': f'{latest_year}-04-01', 'year': latest_year, 'trend': trend,
           'sido': sorted(sido.values(), key=lambda e: -e['total']),
           'sigungu': sorted(sgg, key=lambda e: -e['total']), 'nat': nat}
    dest = os.path.join(ROOT, 'src', 'data', 'stats', 'migrant-students.json')
    with open(dest, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(latest_year, total_latest, len(sido), len(sgg), list(nat.items())[:6])


if __name__ == '__main__':
    main(sys.argv[1])
