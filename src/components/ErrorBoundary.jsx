import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Unexpected UI error:', error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f7f7] px-4">
        <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#171717]">Something went wrong</h1>
          <p className="mt-2 text-sm text-[#666]">
            The page could not be displayed. Your saved content is safe — reload and try again.
          </p>
          {this.state.error?.message && (
            <p className="mt-3 break-words rounded-md bg-[#f7f7f7] px-3 py-2 text-left text-xs text-[#888]">
              {String(this.state.error.message)}
            </p>
          )}
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-md bg-[#e63847] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#c62d3c]"
          >
            Reload page
          </button>
        </div>
      </div>
    );
  }
}
