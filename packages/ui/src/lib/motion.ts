/** The same values as --duration-* and --ease-out-soft in tokens.css. A test compares them. Seconds, as Motion wants. */
export const easeOutSoft = [0.22, 1, 0.36, 1] as const;

export const transition = {
  /** A press or a chip. */
  fast: { duration: 0.12, ease: easeOutSoft },
  /** A status, or a row that is added. */
  base: { duration: 0.2, ease: easeOutSoft },
  /** A side panel, or an amount that counts. */
  slow: { duration: 0.3, ease: easeOutSoft },
} as const;

export const instant = { duration: 0 } as const;
