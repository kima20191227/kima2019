"""행안부 '지방자치단체 외국인주민 현황 통계표' xlsx → src/data/stats/foreign-residents.json

원본: https://www.mois.go.kr (정책자료 > 통계 > 지방자치단체 외국인주민 현황)
사용: python scripts/stats/convert_mois_foreign_residents.py data-raw/mois/stats2025.xlsx 2025
"""
import json, os, sys
import openpyxl

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')

# 시트 '1-1/1-2'(유형별) 열 번호: 각 항목의 '계' 열
TYPE_COLS = {'total': 3, 'foreignNat': 6, 'worker': 9, 'marriage': 12, 'student': 15,
             'coethnic': 18, 'otherForeign': 21, 'naturalized': 24, 'children': 27}
# 시트 '4-1/4-2'(국적별) 열 번호: 각 국적의 '계' 열 (헤더를 눈으로 대조해 확정)
NAT_COLS = {'중국': 7, '중국(한국계)': 10, '일본': 16, '몽골': 19, '베트남': 25, '필리핀': 28, '태국': 31,
            '인도네시아': 34, '캄보디아': 37, '미얀마': 40, '스리랑카': 58, '파키스탄': 61, '방글라데시': 64,
            '네팔': 67, '우즈베키스탄': 76, '카자흐스탄': 79, '미국': 91, '러시아': 100, '러시아(한국계)': 103}
NAT_CHECK = {'중국': '중국', '중국(한국계)': '중국(한국계)', '베트남': '베트남', '네팔': '네팔', '우즈베키스탄': '우즈베키스탄'}


def sheet(wb, prefix):
    return next(s for s in wb.worksheets if s.title.startswith(prefix))


def num(v):
    return int(v) if isinstance(v, (int, float)) else 0


def read(ws, cols):
    out = []
    for r in ws.iter_rows(min_row=8, values_only=True):
        if not r[0]:
            continue
        out.append((str(r[0]).strip(), r, {k: num(r[c]) if c < len(r) else 0 for k, c in cols.items()}))
    return out


def main(path, year):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    # 헤더 검증: 열 번호가 어긋나면 즉시 실패
    hdr = list(sheet(wb, '4-2').iter_rows(min_row=5, max_row=7, max_col=110, values_only=True))
    for nat, c in NAT_COLS.items():
        label = f'{hdr[0][c]}{hdr[1][c]}'
        assert nat.split('(')[0] in str(label) or nat == '러시아(한국계)' or nat == '중국(한국계)', (nat, c, label)

    # '중구'·'동구'처럼 시도마다 이름이 겹치므로 이름이 아니라 '행 순서'로 두 시트를 짝짓는다
    type_rows = read(sheet(wb, '1-2'), TYPE_COLS)
    nat_rows = read(sheet(wb, '4-2'), NAT_COLS)
    # 원본 4-2 시트의 오타('부천기오정구')는 1-2 시트 이름을 따른다
    assert [n for n, _, _ in type_rows] == [n.replace('부천기오정구', '부천시오정구') for n, _, _ in nat_rows], '1-2와 4-2의 행 순서가 다릅니다'
    sido_names = [r[0] for r in sheet(wb, '1-1').iter_rows(min_row=8, max_col=1, values_only=True) if r[0]]

    def build(i, sido):
        name, r, t = type_rows[i]
        return {'sido': sido, 'name': name, 'pop': num(r[1]), 'total': t['total'],
                'ratio': round(float(r[2]), 2), 'types': {k: v for k, v in t.items() if k != 'total'},
                'nat': {k: v for k, v in nat_rows[i][2].items() if v}}

    sido_rows, sgg_rows = [], []
    cur, last_si = None, None
    for i, (name, _, _) in enumerate(type_rows):
        if name == '전국':
            continue
        if name in sido_names:
            cur = name
            sido_rows.append(build(i, name))
            last_si = None
            continue
        row = build(i, cur)
        if last_si and name.startswith(last_si) and name != last_si:
            row['parent'] = last_si          # 수원시장안구 → parent 수원시
        elif name.endswith('시') or name.endswith('군') or name.endswith('구'):
            last_si = name if name.endswith('시') else None
        sgg_rows.append(row)

    nation = build(next(i for i, (n, _, _) in enumerate(type_rows) if n == '전국'), '전국')
    # 합계 검증: 시도 합 == 전국
    s = sum(x['total'] for x in sido_rows)
    assert s == nation['total'], (s, nation['total'])

    out = {'year': int(year), 'baseDate': f'{year}-11-01', 'nation': nation, 'sido': sido_rows, 'sigungu': sgg_rows}
    dest = os.path.join(ROOT, 'src', 'data', 'stats', 'foreign-residents.json')
    with open(dest, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    # 시도 아래 시군구(구 포함)의 합이 시도 합계와 같은지 확인 (구는 시에 중복 계상되므로 parent 가 있는 행은 제외)
    for sr in sido_rows:
        sub = sum(x['total'] for x in sgg_rows if x['sido'] == sr['name'] and 'parent' not in x)
        assert sub == sr['total'], (sr['name'], sub, sr['total'])
    print('시도', len(sido_rows), '시군구', len(sgg_rows), '전국', nation['total'])


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
