import { describe, it, expect } from 'vitest'
import { convertDriveUrl, DRIVE_SIZE } from '@/lib/utils'

const ID = '1AbCdEfGhIjK'

describe('convertDriveUrl', () => {
  it('기본 너비는 4096 (상세·확대 보기용)', () => {
    expect(convertDriveUrl(`https://drive.google.com/file/d/${ID}/view?usp=sharing`)).toBe(
      `https://drive.google.com/thumbnail?id=${ID}&sz=w4096`,
    )
  })

  it('너비를 지정하면 그 크기로 변환한다', () => {
    expect(convertDriveUrl(`https://drive.google.com/file/d/${ID}/view`, DRIVE_SIZE.thumb)).toBe(
      `https://drive.google.com/thumbnail?id=${ID}&sz=w800`,
    )
    expect(convertDriveUrl(`https://drive.google.com/open?id=${ID}`, DRIVE_SIZE.icon)).toBe(
      `https://drive.google.com/thumbnail?id=${ID}&sz=w256`,
    )
  })

  it('이미 4096 으로 저장된 썸네일 주소도 지정한 너비로 다시 맞춘다', () => {
    expect(
      convertDriveUrl(`https://drive.google.com/thumbnail?id=${ID}&sz=w4096`, DRIVE_SIZE.small),
    ).toBe(`https://drive.google.com/thumbnail?id=${ID}&sz=w400`)
  })

  it('드라이브가 아닌 주소와 빈 문자열은 그대로 둔다', () => {
    expect(convertDriveUrl('https://example.com/a.jpg', DRIVE_SIZE.thumb)).toBe('https://example.com/a.jpg')
    expect(convertDriveUrl('  ', DRIVE_SIZE.thumb)).toBe('')
  })

  it('카드용 프리셋은 상세용 기본값보다 작다', () => {
    expect(DRIVE_SIZE.icon).toBeLessThan(DRIVE_SIZE.small)
    expect(DRIVE_SIZE.small).toBeLessThan(DRIVE_SIZE.thumb)
    expect(DRIVE_SIZE.thumb).toBeLessThan(4096)
  })
})
