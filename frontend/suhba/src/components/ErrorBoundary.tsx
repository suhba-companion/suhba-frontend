import { Component, ReactNode } from 'react'
import { ErrorFallback } from './ErrorFallback'

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(error: Error): void {
    if (import.meta.env.DEV) {
      console.error('[ErrorBoundary]', error)
    }
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback ?? <ErrorFallback />
    }
    return this.props.children
  }
}
