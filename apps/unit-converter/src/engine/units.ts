// SPDX-License-Identifier: MIT. Copyright (c) 2026 David H. Silver / Lacuna. See LICENSE at the repository root.

export type CategoryId =
  | 'length'
  | 'mass'
  | 'temperature'
  | 'volume'
  | 'area'
  | 'speed'
  | 'time'
  | 'data'
  | 'pressure'
  | 'energy'
  | 'power'
  | 'angle'

export interface UnitDef {
  id: string
  label: string
  symbol: string
  toBase: (v: number) => number
  fromBase: (v: number) => number
}

export interface CategoryDef {
  id: CategoryId
  label: string
  units: UnitDef[]
}

const linear = (id: string, label: string, symbol: string, factor: number): UnitDef => ({
  id,
  label,
  symbol,
  toBase: (v) => v * factor,
  fromBase: (v) => v / factor,
})

export const CATEGORIES: CategoryDef[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      linear('m', 'Meter', 'm', 1),
      linear('km', 'Kilometer', 'km', 1000),
      linear('cm', 'Centimeter', 'cm', 0.01),
      linear('mm', 'Millimeter', 'mm', 0.001),
      linear('mi', 'Mile', 'mi', 1609.344),
      linear('yd', 'Yard', 'yd', 0.9144),
      linear('ft', 'Foot', 'ft', 0.3048),
      linear('in', 'Inch', 'in', 0.0254),
      linear('nmi', 'Nautical Mile', 'nmi', 1852),
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    units: [
      linear('kg', 'Kilogram', 'kg', 1),
      linear('g', 'Gram', 'g', 0.001),
      linear('mg', 'Milligram', 'mg', 0.000001),
      linear('t', 'Metric Ton', 't', 1000),
      linear('lb', 'Pound', 'lb', 0.45359237),
      linear('oz', 'Ounce', 'oz', 0.028349523125),
      linear('st', 'Stone', 'st', 6.35029318),
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    units: [
      { id: 'c', label: 'Celsius', symbol: '°C', toBase: (v) => v, fromBase: (v) => v },
      { id: 'f', label: 'Fahrenheit', symbol: '°F', toBase: (v) => (v - 32) * (5 / 9), fromBase: (v) => v * (9 / 5) + 32 },
      { id: 'k', label: 'Kelvin', symbol: 'K', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
      { id: 'r', label: 'Rankine', symbol: '°R', toBase: (v) => (v - 491.67) * (5 / 9), fromBase: (v) => (v + 273.15) * (9 / 5) },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    units: [
      linear('l', 'Liter', 'L', 1),
      linear('ml', 'Milliliter', 'mL', 0.001),
      linear('m3', 'Cubic Meter', 'm³', 1000),
      linear('gal', 'US Gallon', 'gal', 3.785411784),
      linear('qt', 'US Quart', 'qt', 0.946352946),
      linear('pt', 'US Pint', 'pt', 0.473176473),
      linear('cup', 'US Cup', 'cup', 0.2365882365),
      linear('floz', 'US Fluid Ounce', 'fl oz', 0.0295735295625),
    ],
  },
  {
    id: 'area',
    label: 'Area',
    units: [
      linear('m2', 'Square Meter', 'm²', 1),
      linear('km2', 'Square Kilometer', 'km²', 1_000_000),
      linear('ha', 'Hectare', 'ha', 10_000),
      linear('acre', 'Acre', 'ac', 4046.8564224),
      linear('ft2', 'Square Foot', 'ft²', 0.09290304),
      linear('in2', 'Square Inch', 'in²', 0.00064516),
      linear('mi2', 'Square Mile', 'mi²', 2_589_988.110336),
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    units: [
      linear('mps', 'Meters / sec', 'm/s', 1),
      linear('kph', 'Kilometers / hr', 'km/h', 1 / 3.6),
      linear('mph', 'Miles / hr', 'mph', 0.44704),
      linear('kn', 'Knots', 'kn', 1852 / 3600),
      linear('mach', 'Mach (sea level)', 'Ma', 340.29),
    ],
  },
  {
    id: 'time',
    label: 'Time',
    units: [
      linear('s', 'Second', 's', 1),
      linear('ms', 'Millisecond', 'ms', 0.001),
      linear('min', 'Minute', 'min', 60),
      linear('h', 'Hour', 'h', 3600),
      linear('d', 'Day', 'd', 86400),
      linear('wk', 'Week', 'wk', 604800),
      linear('yr', 'Year (365d)', 'yr', 31_536_000),
    ],
  },
  {
    id: 'data',
    label: 'Data Storage',
    units: [
      linear('b', 'Byte', 'B', 1),
      linear('bit', 'Bit', 'bit', 0.125),
      linear('kb', 'Kilobyte (SI 10³)', 'KB', 1000),
      linear('kib', 'Kibibyte (IEC 2¹⁰)', 'KiB', 1024),
      linear('mb', 'Megabyte (SI 10⁶)', 'MB', 1_000_000),
      linear('mib', 'Mebibyte (IEC 2²⁰)', 'MiB', 1_048_576),
      linear('gb', 'Gigabyte (SI 10⁹)', 'GB', 1_000_000_000),
      linear('gib', 'Gibibyte (IEC 2³⁰)', 'GiB', 1_073_741_824),
      linear('tb', 'Terabyte (SI 10¹²)', 'TB', 1_000_000_000_000),
    ],
  },
  {
    id: 'pressure',
    label: 'Pressure',
    units: [
      linear('pa', 'Pascal', 'Pa', 1),
      linear('kpa', 'Kilopascal', 'kPa', 1000),
      linear('bar', 'Bar', 'bar', 100_000),
      linear('atm', 'Atmosphere', 'atm', 101_325),
      linear('psi', 'PSI', 'psi', 6894.757293168),
      linear('mmhg', 'Torr / mmHg', 'mmHg', 133.322368421),
    ],
  },
  {
    id: 'energy',
    label: 'Energy',
    units: [
      linear('j', 'Joule', 'J', 1),
      linear('kj', 'Kilojoule', 'kJ', 1000),
      linear('cal', 'Calorie', 'cal', 4.184),
      linear('kcal', 'Kilocalorie', 'kcal', 4184),
      linear('wh', 'Watt-hour', 'Wh', 3600),
      linear('kwh', 'Kilowatt-hour', 'kWh', 3_600_000),
      linear('btu', 'BTU', 'BTU', 1055.05585),
    ],
  },
  {
    id: 'power',
    label: 'Power',
    units: [
      linear('w', 'Watt', 'W', 1),
      linear('kw', 'Kilowatt', 'kW', 1000),
      linear('mw', 'Megawatt', 'MW', 1_000_000),
      linear('hp', 'Horsepower', 'hp', 745.699872),
    ],
  },
  {
    id: 'angle',
    label: 'Angle',
    units: [
      linear('deg', 'Degree', '°', 1),
      linear('rad', 'Radian', 'rad', 180 / Math.PI),
      linear('grad', 'Gradian', 'gon', 0.9),
      linear('turn', 'Turn', 'tr', 360),
    ],
  },
]

export function formatNum(v: number): string {
  if (!Number.isFinite(v)) return '—'
  if (Math.abs(v) >= 1e9 || (Math.abs(v) > 0 && Math.abs(v) < 1e-5)) {
    return v.toExponential(5)
  }
  return Number(v.toPrecision(8)).toString()
}

export function convertUnit(categoryId: CategoryId, value: number, fromId: string, toId: string): number {
  const cat = CATEGORIES.find((c) => c.id === categoryId) ?? CATEGORIES[0]!
  const from = cat.units.find((u) => u.id === fromId) ?? cat.units[0]!
  const to = cat.units.find((u) => u.id === toId) ?? cat.units[1] ?? cat.units[0]!
  return to.fromBase(from.toBase(value))
}
