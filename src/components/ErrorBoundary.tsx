import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  errorDetail: string | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    errorDetail: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    let parsedMessage = error.message || 'An unexpected error occurred.';
    let detail: string | null = null;
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed === 'object' && parsed.error) {
        parsedMessage = `Database ${parsed.operationType || 'operation'} blocked: ${parsed.error}`;
        detail = parsed.path ? `Collection path: ${parsed.path}` : null;
      }
    } catch {
      // Non-JSON error message
    }
    return {
      hasError: true,
      errorMessage: parsedMessage,
      errorDetail: detail,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '', errorDetail: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090d16] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#111827] border border-slate-800 rounded-xl p-8">
            <div className="flex items-center gap-3 text-rose-400 mb-4">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-xl font-bold text-slate-100">Ledger Error</h1>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-3">
              {this.state.errorMessage}
            </p>
            {this.state.errorDetail && (
              <p className="text-xs font-mono text-slate-400 bg-[#090d16] border border-slate-800 rounded-lg px-3 py-2 mb-5">
                {this.state.errorDetail}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Ledger
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
