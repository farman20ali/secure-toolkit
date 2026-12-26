import currenciesData from '../../data/currencies.json'

export type UnitCategory =
  | 'temperature'
  | 'data'
  | 'length'
  | 'mass'
  | 'speed'
  | 'time'
  | 'area'
  | 'volume'
  | 'pressure'
  | 'angle'

export interface TemperatureValues {
  celsius: number
  fahrenheit: number
  kelvin: number
  rankine: number
  delisle: number
  newton: number
  reaumur: number
  romer: number
}

export function convertTemperature(value: number, from: keyof TemperatureValues): TemperatureValues {
  let c: number
  switch (from) {
    case 'celsius':
      c = value
      break
    case 'fahrenheit':
      c = ((value - 32) * 5) / 9
      break
    case 'kelvin':
      c = value - 273.15
      break
    case 'rankine':
      c = ((value - 491.67) * 5) / 9
      break
    case 'delisle':
      c = 100 - (value * 2) / 3
      break
    case 'newton':
      c = (value * 100) / 33
      break
    case 'reaumur':
      c = (value * 5) / 4
      break
    case 'romer':
      c = ((value - 7.5) * 40) / 21
      break
  }
  return {
    celsius: c,
    fahrenheit: (c * 9) / 5 + 32,
    kelvin: c + 273.15,
    rankine: ((c + 273.15) * 9) / 5,
    delisle: ((100 - c) * 3) / 2,
    newton: (c * 33) / 100,
    reaumur: (c * 4) / 5,
    romer: (c * 21) / 40 + 7.5,
  }
}

export interface LinearUnit {
  id: string
  label: string
  symbol: string
  factorToBase: number
}

export const LINEAR_UNITS: Record<Exclude<UnitCategory, 'temperature'>, LinearUnit[]> = {
  data: [
    { id: 'bit', label: 'Bits', symbol: 'b', factorToBase: 0.125 },
    { id: 'kbit', label: 'Kilobits', symbol: 'Kb', factorToBase: 125 },
    { id: 'mbit', label: 'Megabits', symbol: 'Mb', factorToBase: 125_000 },
    { id: 'gbit', label: 'Gigabits', symbol: 'Gb', factorToBase: 125_000_000 },
    { id: 'byte', label: 'Bytes', symbol: 'B', factorToBase: 1 },
    { id: 'kb', label: 'Kilobytes (SI)', symbol: 'KB', factorToBase: 1e3 },
    { id: 'kib', label: 'Kibibytes (IEC)', symbol: 'KiB', factorToBase: 1024 },
    { id: 'mb', label: 'Megabytes (SI)', symbol: 'MB', factorToBase: 1e6 },
    { id: 'mib', label: 'Mebibytes (IEC)', symbol: 'MiB', factorToBase: 1024 ** 2 },
    { id: 'gb', label: 'Gigabytes (SI)', symbol: 'GB', factorToBase: 1e9 },
    { id: 'gib', label: 'Gibibytes (IEC)', symbol: 'GiB', factorToBase: 1024 ** 3 },
    { id: 'tb', label: 'Terabytes (SI)', symbol: 'TB', factorToBase: 1e12 },
    { id: 'tib', label: 'Tebibytes (IEC)', symbol: 'TiB', factorToBase: 1024 ** 4 },
    { id: 'pb', label: 'Petabytes (SI)', symbol: 'PB', factorToBase: 1e15 },
    { id: 'pib', label: 'Pebibytes (IEC)', symbol: 'PiB', factorToBase: 1024 ** 5 },
  ],
  length: [
    { id: 'nm', label: 'Nanometers', symbol: 'nm', factorToBase: 1e-9 },
    { id: 'um', label: 'Micrometers', symbol: 'µm', factorToBase: 1e-6 },
    { id: 'mm', label: 'Millimeters', symbol: 'mm', factorToBase: 0.001 },
    { id: 'cm', label: 'Centimeters', symbol: 'cm', factorToBase: 0.01 },
    { id: 'dm', label: 'Decimeters', symbol: 'dm', factorToBase: 0.1 },
    { id: 'm', label: 'Meters', symbol: 'm', factorToBase: 1 },
    { id: 'km', label: 'Kilometers', symbol: 'km', factorToBase: 1000 },
    { id: 'in', label: 'Inches', symbol: 'in', factorToBase: 0.0254 },
    { id: 'ft', label: 'Feet', symbol: 'ft', factorToBase: 0.3048 },
    { id: 'yd', label: 'Yards', symbol: 'yd', factorToBase: 0.9144 },
    { id: 'mi', label: 'Miles (Statute)', symbol: 'mi', factorToBase: 1609.344 },
    { id: 'nmi', label: 'Nautical Miles', symbol: 'nmi', factorToBase: 1852 },
    { id: 'ly', label: 'Light-Years', symbol: 'ly', factorToBase: 9.4607304725808e15 },
  ],
  mass: [
    { id: 'ug', label: 'Micrograms', symbol: 'µg', factorToBase: 1e-6 },
    { id: 'mg', label: 'Milligrams', symbol: 'mg', factorToBase: 0.001 },
    { id: 'g', label: 'Grams', symbol: 'g', factorToBase: 1 },
    { id: 'kg', label: 'Kilograms', symbol: 'kg', factorToBase: 1000 },
    { id: 't', label: 'Metric Tons (Tonne)', symbol: 't', factorToBase: 1_000_000 },
    { id: 'oz', label: 'Ounces', symbol: 'oz', factorToBase: 28.349523125 },
    { id: 'lb', label: 'Pounds', symbol: 'lb', factorToBase: 453.59237 },
    { id: 'st', label: 'Stones', symbol: 'st', factorToBase: 6350.29318 },
    { id: 'uston', label: 'US Short Tons', symbol: 'ton', factorToBase: 907_184.74 },
  ],
  speed: [
    { id: 'mps', label: 'Meters / sec', symbol: 'm/s', factorToBase: 1 },
    { id: 'kmh', label: 'Kilometers / hour', symbol: 'km/h', factorToBase: 1 / 3.6 },
    { id: 'mph', label: 'Miles / hour', symbol: 'mph', factorToBase: 0.44704 },
    { id: 'fps', label: 'Feet / sec', symbol: 'ft/s', factorToBase: 0.3048 },
    { id: 'knot', label: 'Knots', symbol: 'kn', factorToBase: 0.514444444 },
    { id: 'mach', label: 'Mach (Sea Level)', symbol: 'Ma', factorToBase: 340.29 },
  ],
  time: [
    { id: 'ns', label: 'Nanoseconds', symbol: 'ns', factorToBase: 1e-9 },
    { id: 'us', label: 'Microseconds', symbol: 'µs', factorToBase: 1e-6 },
    { id: 'ms', label: 'Milliseconds', symbol: 'ms', factorToBase: 0.001 },
    { id: 's', label: 'Seconds', symbol: 's', factorToBase: 1 },
    { id: 'min', label: 'Minutes', symbol: 'min', factorToBase: 60 },
    { id: 'h', label: 'Hours', symbol: 'h', factorToBase: 3600 },
    { id: 'd', label: 'Days (24h)', symbol: 'd', factorToBase: 86400 },
    { id: 'wk', label: 'Weeks', symbol: 'wk', factorToBase: 604800 },
    { id: 'yr', label: 'Years (365d)', symbol: 'yr', factorToBase: 31_536_000 },
  ],
  area: [
    { id: 'mm2', label: 'Square Millimeters', symbol: 'mm²', factorToBase: 1e-6 },
    { id: 'cm2', label: 'Square Centimeters', symbol: 'cm²', factorToBase: 1e-4 },
    { id: 'm2', label: 'Square Meters', symbol: 'm²', factorToBase: 1 },
    { id: 'ha', label: 'Hectares', symbol: 'ha', factorToBase: 10_000 },
    { id: 'km2', label: 'Square Kilometers', symbol: 'km²', factorToBase: 1_000_000 },
    { id: 'in2', label: 'Square Inches', symbol: 'in²', factorToBase: 0.00064516 },
    { id: 'ft2', label: 'Square Feet', symbol: 'ft²', factorToBase: 0.09290304 },
    { id: 'yd2', label: 'Square Yards', symbol: 'yd²', factorToBase: 0.83612736 },
    { id: 'acre', label: 'Acres', symbol: 'ac', factorToBase: 4046.8564224 },
    { id: 'mi2', label: 'Square Miles', symbol: 'mi²', factorToBase: 2_589_988.110336 },
  ],
  volume: [
    { id: 'ml', label: 'Milliliters', symbol: 'mL', factorToBase: 0.001 },
    { id: 'cl', label: 'Centiliters', symbol: 'cL', factorToBase: 0.01 },
    { id: 'l', label: 'Liters', symbol: 'L', factorToBase: 1 },
    { id: 'm3', label: 'Cubic Meters', symbol: 'm³', factorToBase: 1000 },
    { id: 'tsp', label: 'Teaspoons (US)', symbol: 'tsp', factorToBase: 0.00492892 },
    { id: 'tbsp', label: 'Tablespoons (US)', symbol: 'tbsp', factorToBase: 0.0147868 },
    { id: 'floz', label: 'Fluid Ounces (US)', symbol: 'fl oz', factorToBase: 0.0295735 },
    { id: 'cup', label: 'Cups (US)', symbol: 'cup', factorToBase: 0.236588 },
    { id: 'pt', label: 'Pints (US)', symbol: 'pt', factorToBase: 0.473176 },
    { id: 'qt', label: 'Quarts (US)', symbol: 'qt', factorToBase: 0.946353 },
    { id: 'gal', label: 'Gallons (US)', symbol: 'gal', factorToBase: 3.785411784 },
  ],
  pressure: [
    { id: 'pa', label: 'Pascals', symbol: 'Pa', factorToBase: 1 },
    { id: 'hpa', label: 'Hectopascals / mbar', symbol: 'hPa', factorToBase: 100 },
    { id: 'kpa', label: 'Kilopascals', symbol: 'kPa', factorToBase: 1000 },
    { id: 'mpa', label: 'Megapascals', symbol: 'MPa', factorToBase: 1_000_000 },
    { id: 'bar', label: 'Bar', symbol: 'bar', factorToBase: 100_000 },
    { id: 'psi', label: 'Pounds per sq in', symbol: 'psi', factorToBase: 6894.757 },
    { id: 'atm', label: 'Atmospheres', symbol: 'atm', factorToBase: 101_325 },
    { id: 'mmhg', label: 'Millimeters of Mercury', symbol: 'mmHg', factorToBase: 133.322 },
  ],
  angle: [
    { id: 'deg', label: 'Degrees', symbol: '°', factorToBase: 1 },
    { id: 'rad', label: 'Radians', symbol: 'rad', factorToBase: 180 / Math.PI },
    { id: 'grad', label: 'Gradians', symbol: 'gon', factorToBase: 0.9 },
    { id: 'arcmin', label: 'Arcminutes', symbol: '′', factorToBase: 1 / 60 },
    { id: 'arcsec', label: 'Arcseconds', symbol: '″', factorToBase: 1 / 3600 },
    { id: 'turn', label: 'Turns / Revolutions', symbol: 'turn', factorToBase: 360 },
  ],
}

export function convertLinearUnits(
  category: Exclude<UnitCategory, 'temperature'>,
  value: number,
  fromId: string,
): Record<string, number> {
  const units = LINEAR_UNITS[category]
  const source = units.find((u) => u.id === fromId)
  if (!source) throw new Error(`Unknown unit "${fromId}"`)
  const baseValue = value * source.factorToBase
  const out: Record<string, number> = {}
  for (const unit of units) {
    out[unit.id] = baseValue / unit.factorToBase
  }
  return out
}

export interface CurrencyCountryEntry {
  country: string
  countryCode: string
  currencyCode: string
  currencyName: string
  symbol: string
  usdRate: number
}

export const CURRENCY_COUNTRY_LOV: CurrencyCountryEntry[] =
  currenciesData as CurrencyCountryEntry[]

export function getUniqueCurrencyList(
  liveRates?: Record<string, number>,
): { code: string; name: string; symbol: string; usdRate: number; countries: string[] }[] {
  const map = new Map<
    string,
    { code: string; name: string; symbol: string; usdRate: number; countries: string[] }
  >()
  for (const row of CURRENCY_COUNTRY_LOV) {
    const existing = map.get(row.currencyCode)
    const rate = liveRates?.[row.currencyCode] ?? row.usdRate
    if (existing) {
      existing.countries.push(row.country)
      existing.usdRate = rate
    } else {
      map.set(row.currencyCode, {
        code: row.currencyCode,
        name: row.currencyName,
        symbol: row.symbol,
        usdRate: rate,
        countries: [row.country],
      })
    }
  }
  return Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code))
}

export function convertCurrencyAmount(
  amount: number,
  fromCode: string,
  toCode: string,
  ratesVsUsd: Record<string, number>,
): number {
  const fromRate = ratesVsUsd[fromCode]
  const toRate = ratesVsUsd[toCode]
  if (!fromRate || !toRate || !Number.isFinite(amount)) return 0
  return (amount / fromRate) * toRate
}
