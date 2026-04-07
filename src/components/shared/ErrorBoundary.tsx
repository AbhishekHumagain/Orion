import { Component, type ReactNode, type ErrorInfo } from "react";
import { Button } from "@/components/ui/Button";

interface Props  { children: ReactNode; fallback?: ReactNode }
interface State  { hasError: boolean; error?: Error }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center mb-4">
            <span className="text-error text-xl">!</span>
          </div>
          <h3 className="text-sm font-semibold text-slate-900">Something went wrong</h3>
          <p className="mt-1 text-xs text-slate-500 font-mono max-w-sm break-all">
            {this.state.error?.message}
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-4"
            onClick={() => this.setState({ hasError: false })}
          >
            Try again
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
