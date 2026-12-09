import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'

// jsdom не реализует matchMedia (нужен для display-mode: standalone) и scrollTo
if (typeof window !== 'undefined') {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        addListener: () => undefined,
        removeListener: () => undefined,
        dispatchEvent: () => false,
      }),
    })
  }
  window.scrollTo = () => undefined
}
