import { useCallback, useRef } from 'react'

// Wraps a handler so it cannot run again while it is still working.
// Stops double taps, double clicks and pressing Enter twice from
// sending the same order, payment or save more than once.
export default function useLock() {
  const busy = useRef(false)
  return useCallback(
    (fn) =>
      async (...args) => {
        if (busy.current) {
          args[0]?.preventDefault?.()
          return
        }
        busy.current = true
        try {
          return await fn(...args)
        } finally {
          busy.current = false
        }
      },
    []
  )
}
