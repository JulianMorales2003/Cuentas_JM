import type { InputHTMLAttributes } from 'react'

/** Campo de valor que admite sumas: 11900+5300 */
export function AmountInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input inputMode="text" autoComplete="off" placeholder="0 o 11900+5300" {...props} />
}
