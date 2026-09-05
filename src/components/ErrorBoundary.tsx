import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Bachelor Baithak caught an unhandled error:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <main className="w-screen h-[100dvh] flex flex-col items-center justify-center p-6 bg-[#0c0a09] text-[#eae1da] select-none font-sans text-center">
          <div className="max-w-md p-6 rounded-2xl bg-[#17130f]/90 border border-[#f59e0b]/30 shadow-[0_20px_50px_rgba(0,0,0,0.9)] backdrop-blur-md">
            <h2 className="font-display text-lg font-medium text-[#ffc174] mb-2 tracking-wide">
              Connection Interrupted
            </h2>
            <p className="text-xs text-[#d8c3ad]/80 leading-relaxed mb-4">
              Baithak ka audio ya visual state thoda glitch ho gaya. Refresh karke wapas aa jao.
            </p>
            <button
              onClick={this.handleReload}
              className="px-4 py-2 rounded-full bg-[#f59e0b]/20 hover:bg-[#f59e0b]/35 border border-[#f59e0b]/40 text-[#ffc174] hover:text-white text-xs font-medium tracking-wide transition-all active:scale-95 cursor-pointer shadow-[0_0_12px_rgba(245,158,11,0.25)]"
            >
              Refresh Baithak 🎧
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
