import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-stone-50 text-stone-900">
          <div className="max-w-md w-full rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm space-y-4">
            <AlertTriangle className="w-10 h-10 text-rose-700 mx-auto" />
            <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
            <p className="text-sm text-stone-600">
              We protected your session cleanly. Reload the page to continue editing your invitation.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-900 text-white text-sm font-semibold cursor-pointer hover:bg-rose-800"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Application</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
