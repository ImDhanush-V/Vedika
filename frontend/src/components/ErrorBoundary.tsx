import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'

interface ErrorBoundaryProps {
  children: ReactNode
  fallbackTitle?: string
}

interface ErrorBoundaryState {
  hasError: boolean
}

/**
 * Protects the storefront and admin dashboard from blank white screens if any
 * child component throws an unexpected runtime error.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Vedika UI ErrorBoundary caught:', error.message, info.componentStack)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleGoHome = () => {
    this.setState({ hasError: false })
    window.location.assign('/')
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#FAF5EE] px-4 py-16 text-center text-[#191614] dark:bg-[#12100E] dark:text-[#FAF5EE]">
        <div className="max-w-md rounded-2xl border border-[#C69745]/30 bg-white p-8 shadow-sm dark:border-[#C69745]/20 dark:bg-[#1A1715]">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#87322A]/10 text-[#87322A] dark:text-[#F2A69E]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="font-serif text-2xl font-semibold">
            {this.props.fallbackTitle || 'Something unexpected happened'}
          </h1>
          <p className="mt-2 text-sm text-[#5C4E42] dark:text-white/70">
            Your cart and account remain safe. Please refresh this page or return to the homepage.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#87322A] px-5 py-2.5 text-xs font-semibold tracking-wide text-white transition-all duration-150 hover:bg-[#6E251E] active:scale-[0.98]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reload Page
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-[#C69745]/50 px-5 py-2.5 text-xs font-semibold tracking-wide text-[#8A6118] transition-all duration-150 hover:bg-[#FAF5EE] active:scale-[0.98] dark:text-[#E2BE74] dark:hover:bg-white/5"
            >
              <Home className="h-3.5 w-3.5" />
              Return Home
            </button>
          </div>
        </div>
      </div>
    )
  }
}
