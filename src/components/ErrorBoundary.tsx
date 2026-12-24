import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#0B0E11] px-4 text-white">
          <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#12161C] p-6 text-center">
            <h1 className="font-display text-lg font-bold text-[#F3BA2F]">
              Something went wrong
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-neutral-300">
              A database or runtime error interrupted this screen. Reload to continue using WR
              Wallet Recovery.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 cursor-pointer rounded-lg bg-[#F3BA2F] px-5 py-2.5 text-xs font-bold text-[#0B0E11] hover:opacity-90"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
