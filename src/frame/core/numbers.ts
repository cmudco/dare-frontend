const MINUS = '\u2212'

/** Small numbers need more decimals to differ. */
const mostDecimals = (values: number[]) => {
  const largest = Math.max(0, ...values.map(Math.abs))
  if (largest >= 10) return 1
  return largest >= 1 ? 2 : 3
}

const decimalsFor = (values: number[], most = mostDecimals(values)) => {
  const rounded = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: most,
  })
  const decimalsOf = (value: number) =>
    rounded.format(value).split('.')[1]?.length ?? 0
  return Math.max(0, ...values.map(decimalsOf))
}

/** Less than this is what rounding leaves. */
const LEAST_MONEY = 1e-6

/** Whole amounts or cents; below a dollar, two digits of the smallest. */
const decimalsOfMoney = (values: number[]) => {
  const amounts = values.map(Math.abs).filter((amount) => amount >= LEAST_MONEY)
  const [least, largest] = [Math.min(...amounts), Math.max(...amounts)]
  if (largest < 1 && amounts.length) {
    const most = Math.min(6, 1 - Math.floor(Math.log10(least)))
    return Math.max(2, decimalsFor(amounts, most))
  }
  const hasCents = amounts.some((amount) => Math.round(amount * 100) % 100)
  return hasCents && largest < 1000 ? 2 : 0
}

/** All numbers of a drawing share the decimals that its values need. */
export const numberFormatter = (values: number[], unit = '') => {
  const sign = unit.trim()
  const isMoney = /^\p{Currency_Symbol}$/u.test(sign)
  const decimals = (isMoney ? decimalsOfMoney : decimalsFor)(values)
  const amounts = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  const spaced = sign.length > 1 ? ` ${sign}` : sign
  const [before, after] = isMoney ? [sign, ''] : ['', spaced]
  return (value: number) => {
    const amount = amounts.format(Math.abs(value))
    const isNegative = value < 0 && /[1-9]/.test(amount)
    return `${isNegative ? MINUS : ''}${before}${amount}${after}`
  }
}
