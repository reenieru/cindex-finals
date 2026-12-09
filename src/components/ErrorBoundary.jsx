import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    let message = error?.message || 'An unexpected application error occurred.';
    try {
      const parsed = JSON.parse(message);
      if (parsed && parsed.error) {
        message = `Database operation (${parsed.operationType || 'unknown'}) failed on "${parsed.path || 'collection'}": ${parsed.error}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, errorMessage: message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white text-[#0A0A0C] flex items-center justify-center p-6 hud-grid-light">
          <div className="max-w-lg w-full border border-[#0A0A0C]/20 bg-white p-8 hud-chamfer shadow-sm">
            <p className="font-display text-xs tracking-[0.22em] text-[#E10600] uppercase mb-2">
              System Alert
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight mb-3">
              Unable to Complete Request
            </h1>
            <p className="text-sm text-[#555963] leading-relaxed mb-6">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#E10600] text-white text-xs font-display tracking-widest uppercase hover:bg-[#B80500] transition-colors cursor-pointer hud-chamfer-sm"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
