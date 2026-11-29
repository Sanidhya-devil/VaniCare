import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('VaniCare UI ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    try {
      localStorage.removeItem('vanicare_user');
    } catch {}
    if (typeof window !== 'undefined') {
      window.location.href = window.location.pathname + '?view=split';
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface flex items-center justify-center p-6 text-on-surface">
          <div className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-3xl p-8 shadow-xl text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-error-container text-error flex items-center justify-center">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h2 className="text-title-lg font-bold">VaniCare Interface Recovered</h2>
            <p className="text-body-sm text-on-surface-variant">
              An unexpected render issue was safely intercepted:
            </p>
            <div className="w-full p-3 rounded-xl bg-surface-container font-mono text-label-xs text-error text-left overflow-x-auto max-h-32">
              {this.state.error?.message || 'Unknown render error'}
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-on-primary font-bold shadow-md hover:opacity-90 active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload Workspace</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
