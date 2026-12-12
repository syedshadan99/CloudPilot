import { describe, expect, it } from 'vitest'
import { chooseSplashMode, type SplashConditions } from './splashMode'

const firstVisit: SplashConditions = {
  search: '',
  seenBefore: false,
  seenThisSession: false,
  reducedMotion: false,
  canRun3D: true,
}

describe('chooseSplashMode', () => {
  it('plays the full version on a first visit', () => {
    expect(chooseSplashMode(firstVisit)).toBe('full')
  })

  it('plays the light version when 3D would run badly', () => {
    expect(chooseSplashMode({ ...firstVisit, canRun3D: false })).toBe('lite')
  })

  it('plays the short version on later visits', () => {
    expect(chooseSplashMode({ ...firstVisit, seenBefore: true })).toBe('short')
  })

  it('does not play again in the same session', () => {
    expect(chooseSplashMode({ ...firstVisit, seenBefore: true, seenThisSession: true })).toBe('none')
  })

  it('never animates for people who ask for reduced motion', () => {
    expect(chooseSplashMode({ ...firstVisit, reducedMotion: true })).toBe('still')
    expect(chooseSplashMode({ ...firstVisit, reducedMotion: true, seenBefore: true })).toBe('still')
  })

  it('lets the address choose a version, for presentations', () => {
    const seen = { ...firstVisit, seenBefore: true, seenThisSession: true }
    expect(chooseSplashMode({ ...seen, search: '?splash=full' })).toBe('full')
    expect(chooseSplashMode({ ...seen, search: '?a=1&splash=lite' })).toBe('lite')
  })

  it('ignores unknown values in the address', () => {
    expect(chooseSplashMode({ ...firstVisit, search: '?splash=banana' })).toBe('full')
  })
})
