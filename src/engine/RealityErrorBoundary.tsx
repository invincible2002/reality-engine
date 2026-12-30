"use client";

import React, { Component, type ErrorInfo, type ReactNode } from "react";

interface RealityErrorBoundaryProps {
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

interface RealityErrorBoundaryState {
  readonly hasError: boolean;
  readonly message: string | null;
}

/**
 * Isolates runtime Three.js / WebGL rendering errors so the rest of the application
 * and navigation HUD remain responsive.
 */
export class RealityErrorBoundary extends Component<
  RealityErrorBoundaryProps,
  RealityErrorBoundaryState
> {
  override state: RealityErrorBoundaryState = {
    hasError: false,
    message: null,
  };

  static getDerivedStateFromError(error: Error): RealityErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Unexpected 3D rendering error.",
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("RealityCanvas render error:", error, info.componentStack);
  }

  private readonly handleReset = () => {
    this.setState({ hasError: false, message: null });
  };

  override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          role="alert"
          className="flex h-full w-full flex-col items-center justify-center gap-4 bg-slate-950 p-8 text-center text-slate-100"
        >
          <h2 className="text-lg font-semibold">3D Viewport Unavailable</h2>
          <p className="max-w-md text-sm text-slate-400">
            {this.state.message ?? "A rendering error occurred while displaying this world."}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="rounded-lg border border-sky-400/50 bg-sky-500/15 px-4 py-2 text-sm font-medium text-sky-200 transition-colors hover:bg-sky-500/25 focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:outline-none"
          >
            Retry 3D View
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
