"""data-raw/moj/stay/*.xlsx(법무부 체류외국인 원본표) → src/data/stats/stay-monthly.json"""
import json, os, re, glob
import openpyxl

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
SHORT = range(4, 9)    # B1,B2,C1,C3,C4
KEY_VISA = {'E9': '비전문취업(E-9)', 'H2': '방문취업(H-2)', 'F4': '재외동포(F-4)', 'F5': '영주(F-5)',
            'F6': '결혼이민(F-6)', 'D2': '유학(D-2)', 'D4': '일반연수(D-4)', 'E7': '특정활동(E-7)',
            'E8': '계절근로(E-8)', 'F2': '거주(F-2)'}
ALIAS = {'타이': '태국', '러시아(연방)': '러시아', '한국계러시아인': '고려인(러시아)'}
TOP = ['중국', '한국계중국인', '베트남', '태국', '미국', '우즈베키스탄', '일본', '네팔', '인도네시아', '필리핀',
       '캄보디아', '몽골', '러시아', '미얀마', '스리랑카', '방글라데시', '파키스탄', '카자흐스탄', '고려인(러시아)']


def n(v):
    return int(v) if isinstance(v, (int, float)) else 0


def parse(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    ws = wb.worksheets[0]
    rows = list(ws.iter_rows(values_only=True))
    hdr = next(i for i, r in enumerate(rows) if r[0] in ('대륙', '대륙명'))
    head = rows[hdr]
    code_idx = {}
    for i, h in enumerate(head):
        m = re.match(r'([A-Z]\d+)\(', str(h or ''))
        if m:
            code_idx[m.group(1)] = i
    total = None
    by_nat = {}
    for r in rows[hdr + 1:]:
        if r[0] == '총합계':
            total = r
        elif r[2] == '총계' and r[1] not in ('총계', None):
            name = str(r[1]).strip()
            by_nat[ALIAS.get(name, name)] = n(r[3])
    if total is None:
        raise ValueError('총합계 행 없음: ' + path)
    short = sum(n(total[i]) for i in SHORT)
    return {
        'total': n(total[3]),
        'short': short,
        'long': n(total[3]) - short,
        'visa': {c: n(total[code_idx[c]]) for c in KEY_VISA if c in code_idx},
        'nat': {k: by_nat[k] for k in TOP if k in by_nat},
    }


def main():
    months = {}
    for p in sorted(glob.glob(os.path.join(ROOT, 'data-raw', 'moj', 'stay', '*.xlsx'))):
        ym = os.path.basename(p)[:-5]
        try:
            months[ym] = parse(p)
        except Exception as e:  # 깨진 첨부(예: 2025-08)는 건너뛴다
            print('건너뜀', ym, type(e).__name__)
    last = sorted(months)[-1]
    out = {
        'source': '법무부 출입국·외국인정책 통계월보 — 체류외국인 원본 통계표',
        'sourceUrl': 'https://www.immigration.go.kr/immigration/1570/subview.do',
        'latest': last,
        'visaLabels': KEY_VISA,
        'months': months,
    }
    dest = os.path.join(ROOT, 'src', 'data', 'stats', 'stay-monthly.json')
    with open(dest, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
    print(len(months), '개월', last, months[last]['total'])


if __name__ == '__main__':
    main()
