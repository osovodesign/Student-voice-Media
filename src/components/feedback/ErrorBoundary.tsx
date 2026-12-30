import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/StateViews';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'An unexpected error interrupted this screen.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error?.toLowerCase().includes('permission')) {
        message = 'This action was blocked by Firestore security permissions.';
      }
    } catch {
      if (error.message && error.message.length < 180) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F4ED] flex items-center justify-center p-6">
          <div className="max-w-lg w-full space-y-4">
            <ErrorState
              title="Something interrupted Student Voice Media"
              description={this.state.message}
              onRetry={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              retryLabel="Reload homepage"
            />
            <div className="flex justify-center">
              <Button
                variant="tertiary"
                size="sm"
                onClick={() => this.setState({ hasError: false, message: '' })}
              >
                Dismiss and retry view
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
