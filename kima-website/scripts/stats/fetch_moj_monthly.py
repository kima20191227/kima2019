"""법무부 출입국·외국인정책 통계월보 게시물에서 '체류외국인 원본 통계표' xlsx를 내려받는다.

사용: python scripts/stats/fetch_moj_monthly.py [개월수=36]
결과: data-raw/moj/stay/YYYY-MM.xlsx   (data-raw는 .gitignore 대상)
"""
import html, os, re, subprocess, sys

BASE = 'https://www.immigration.go.kr'
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'data-raw', 'moj', 'stay')
UA = 'Mozilla/5.0'


def get(url: str) -> bytes:
    return subprocess.run(['curl', '-sL', '-m', '60', '-A', UA, url], capture_output=True).stdout


def clean(s: str) -> str:
    return re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', s))).strip()


def main() -> None:
    months = int(sys.argv[1]) if len(sys.argv) > 1 else 36
    os.makedirs(OUT, exist_ok=True)
    posts: dict[str, str] = {}
    for page in range(1, 20):
        t = get(f'{BASE}/bbs/immigration/227/artclList.do?page={page}').decode('utf-8', 'ignore')
        for m in re.finditer(r'href="/bbs/immigration/227/(\d+)/artclView.do"[^>]*>(.*?)</a>', t, re.S):
            title = clean(m.group(2))
            mm = re.match(r'(\d{4})년 (\d{1,2})월 출입국외국인정책 통계월보', title)
            if mm:
                posts[f'{mm.group(1)}-{int(mm.group(2)):02d}'] = m.group(1)
        if len(posts) >= months:
            break
    for ym in sorted(posts)[-months:]:
        dest = os.path.join(OUT, f'{ym}.xlsx')
        if os.path.exists(dest):
            continue
        t = get(f'{BASE}/bbs/immigration/227/{posts[ym]}/artclView.do').decode('utf-8', 'ignore')
        # 첨부 목록: 다운로드 링크 다음에 파일명이 나온다
        found = None
        for m in re.finditer(r'href="(/bbs/immigration/227/\d+/download\.do)"[^>]*>(.*?)(?=href=|</ul>|$)', t, re.S):
            name = clean(m.group(2))
            if '체류외국인' in name and '.xls' in name:
                found = m.group(1)
                break
        if not found:
            print(ym, '체류외국인 원본표 첨부를 찾지 못함')
            continue
        with open(dest, 'wb') as f:
            f.write(get(BASE + found))
        print(ym, 'ok', os.path.getsize(dest))


if __name__ == '__main__':
    main()
