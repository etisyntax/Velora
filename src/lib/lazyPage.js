import { lazy } from 'react'

// After a new deploy, an open tab can ask for an old page file that no longer
// exists, which leaves a blank screen. When that happens, reload once to pick
// up the new files instead of showing nothing.
export default function lazyPage(load) {
  return lazy(() =>
    load().then(
      (mod) => {
        sessionStorage.removeItem('velora-reloaded')
        return mod
      },
      (err) => {
        if (!sessionStorage.getItem('velora-reloaded')) {
          sessionStorage.setItem('velora-reloaded', '1')
          window.location.reload()
          return new Promise(() => {})
        }
        throw err
      }
    )
  )
}
