// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearRecentTools,
  getFavorites,
  getRecentTools,
  recordRecentTool,
  toggleFavoriteTool,
} from './toolPreferences'
import { buildSubToolPath, searchSubTools, tools } from '../tools/registry'

describe('toolPreferences', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('toggles favorite tools in order without duplicates', () => {
    expect(getFavorites()).toEqual([])

    expect(toggleFavoriteTool('jwt-tools')).toEqual(['jwt-tools'])
    expect(toggleFavoriteTool('password')).toEqual(['password', 'jwt-tools'])
    expect(getFavorites()).toEqual(['password', 'jwt-tools'])

    // Toggle off
    expect(toggleFavoriteTool('jwt-tools')).toEqual(['password'])
    expect(getFavorites()).toEqual(['password'])
  })

  it('records recent tools up to max 6 and moves repeats to front', () => {
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g']) {
      recordRecentTool(id)
    }
    expect(getRecentTools()).toEqual(['g', 'f', 'e', 'd', 'c', 'b'])

    // Re-visiting 'd' moves it to front without dropping anything else
    recordRecentTool('d')
    expect(getRecentTools()).toEqual(['d', 'g', 'f', 'e', 'c', 'b'])

    clearRecentTools()
    expect(getRecentTools()).toEqual([])
  })
})

describe('sub-tool search and deep links', () => {
  it('builds URL deep-links with tab and optional queryParams', () => {
    const qrTool = tools.find((t) => t.id === 'qr-barcode')
    expect(qrTool).toBeDefined()
    const wifiSub = qrTool!.subTools?.find((s) => s.queryParams === 'type=wifi')
    expect(wifiSub).toBeDefined()

    expect(buildSubToolPath(qrTool!, wifiSub!)).toBe('/tools/qr-barcode?tab=qr-studio&type=wifi')
  })

  it('matches granular sub-tools across multi-tool suites', () => {
    const bcryptMatches = searchSubTools('bcrypt')
    expect(bcryptMatches.some((m) => m.tool.id === 'password' && m.path === '/tools/password?tab=bcrypt')).toBe(true)

    const wifiMatches = searchSubTools('wifi')
    expect(wifiMatches.some((m) => m.tool.id === 'qr-barcode' && m.path === '/tools/qr-barcode?tab=qr-studio&type=wifi')).toBe(true)

    const macMatches = searchSubTools('oui')
    expect(macMatches.some((m) => m.tool.id === 'network-suite' && m.path === '/tools/network-suite?tab=mac')).toBe(true)

    expect(searchSubTools('   ')).toEqual([])
  })
})
