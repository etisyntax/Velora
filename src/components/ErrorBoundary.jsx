import { Component } from 'react'

// If a page crashes, show a way out instead of a blank screen
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
        <div className="kicker text-muted">Something went wrong</div>
        <h1 className="display mt-3 text-[40px] leading-none">This page didn't load</h1>
        <p className="mt-4 max-w-sm text-muted">It's usually a weak connection or a fresh update to the site. Reloading fixes it.</p>
        <button className="btn-accent mt-8" onClick={() => window.location.reload()}>Reload page</button>
      </div>
    )
  }
}
