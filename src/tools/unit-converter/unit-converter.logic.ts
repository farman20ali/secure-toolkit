export type UnitCategory = 'temperature' | 'data' | 'length' | 'mass' | 'speed'

export interface TemperatureValues {
  celsius: number
  fahrenheit: number
  kelvin: number
  rankine: number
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
  }
  return {
    celsius: c,
    fahrenheit: (c * 9) / 5 + 32,
    kelvin: c + 273.15,
    rankine: ((c + 273.15) * 9) / 5,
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
    { id: 'byte', label: 'Bytes', symbol: 'B', factorToBase: 1 },
    { id: 'kb', label: 'Kilobytes (SI)', symbol: 'KB', factorToBase: 1e3 },
    { id: 'kib', label: 'Kibibytes (IEC)', symbol: 'KiB', factorToBase: 1024 },
    { id: 'mb', label: 'Megabytes (SI)', symbol: 'MB', factorToBase: 1e6 },
    { id: 'mib', label: 'Mebibytes (IEC)', symbol: 'MiB', factorToBase: 1024 ** 2 },
    { id: 'gb', label: 'Gigabytes (SI)', symbol: 'GB', factorToBase: 1e9 },
    { id: 'gib', label: 'Gibibytes (IEC)', symbol: 'GiB', factorToBase: 1024 ** 3 },
    { id: 'tb', label: 'Terabytes (SI)', symbol: 'TB', factorToBase: 1e12 },
    { id: 'tib', label: 'Tebibytes (IEC)', symbol: 'TiB', factorToBase: 1024 ** 4 },
  ],
  length: [
    { id: 'mm', label: 'Millimeters', symbol: 'mm', factorToBase: 0.001 },
    { id: 'cm', label: 'Centimeters', symbol: 'cm', factorToBase: 0.01 },
    { id: 'm', label: 'Meters', symbol: 'm', factorToBase: 1 },
    { id: 'km', label: 'Kilometers', symbol: 'km', factorToBase: 1000 },
    { id: 'in', label: 'Inches', symbol: 'in', factorToBase: 0.0254 },
    { id: 'ft', label: 'Feet', symbol: 'ft', factorToBase: 0.3048 },
    { id: 'yd', label: 'Yards', symbol: 'yd', factorToBase: 0.9144 },
    { id: 'mi', label: 'Miles', symbol: 'mi', factorToBase: 1609.344 },
  ],
  mass: [
    { id: 'mg', label: 'Milligrams', symbol: 'mg', factorToBase: 0.001 },
    { id: 'g', label: 'Grams', symbol: 'g', factorToBase: 1 },
    { id: 'kg', label: 'Kilograms', symbol: 'kg', factorToBase: 1000 },
    { id: 'oz', label: 'Ounces', symbol: 'oz', factorToBase: 28.349523125 },
    { id: 'lb', label: 'Pounds', symbol: 'lb', factorToBase: 453.59237 },
    { id: 't', label: 'Metric Tons', symbol: 't', factorToBase: 1_000_000 },
  ],
  speed: [
    { id: 'mps', label: 'Meters / sec', symbol: 'm/s', factorToBase: 1 },
    { id: 'kmh', label: 'Kilometers / hour', symbol: 'km/h', factorToBase: 1 / 3.6 },
    { id: 'mph', label: 'Miles / hour', symbol: 'mph', factorToBase: 0.44704 },
    { id: 'knot', label: 'Knots', symbol: 'kn', factorToBase: 0.514444444 },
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
