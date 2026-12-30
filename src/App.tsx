/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppRouter } from '@/src/app/routes/AppRouter';
import { ErrorBoundary } from '@/src/components/feedback/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <AppRouter />
    </ErrorBoundary>
  );
}
