/** Основная и вторая форма: у значка потребности — --need-N (NEED_ORDER) и его светлый тон. */
export function tones(need: boolean | undefined, n: number, main: string, second: string) {
  return need
    ? { main: `var(--need-${n})`, second: `color-mix(in oklch, var(--need-${n}) 45%, white)` }
    : { main, second };
}
