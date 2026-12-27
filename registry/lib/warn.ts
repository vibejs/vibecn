/// <reference types="vite/client" />

/** Reports a mistake in the use of a component, in development only. */
export function warn(message: string, ...details: unknown[]): void {
  if (import.meta.env.DEV) console.warn(`[vibecn] ${message}`, ...details);
}
