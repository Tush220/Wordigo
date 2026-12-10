import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Something went unexpectedly wrong.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Wordigo ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAF9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4">
            <div className="text-5xl">🐿️</div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              Kiko hit a tiny bump!
            </h1>
            <p className="text-sm text-slate-600">
              Don’t worry — your learning stars are safely saved on this device. Tap below to jump right back in.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[48px] px-6 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-display font-bold text-sm"
            >
              Restart Adventure
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
