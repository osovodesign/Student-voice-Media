import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { EditorialLayout } from '@/src/app/layouts/EditorialLayout';
import { MemberLayout } from '@/src/app/layouts/MemberLayout';
import { PublicLayout } from '@/src/app/layouts/PublicLayout';
import { AuthProvider } from '@/src/app/providers/AuthProvider';
import { CampusFilterProvider } from '@/src/app/providers/CampusFilterProvider';
import { TaxonomyProvider } from '@/src/app/providers/TaxonomyProvider';
import { RequireAdmin, RequireAuth, RequireEditor } from '@/src/app/routes/RouteGuards';
import { LoadingSkeleton } from '@/src/components/ui/StateViews';
import { ArticleDetailPage } from '@/src/pages/ArticleDetailPage';
import { HomePage } from '@/src/pages/HomePage';
import {
  CategoryPage,
  InstitutionalPage,
  NotFoundPage,
  PublicProfilePage,
  SearchPage,
} from '@/src/pages/PublicPages';

// Lazy-load secondary, auth, contributor, editorial, and admin workspaces
const LoginPage = lazy(() =>
  import('@/src/pages/AuthPages').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/src/pages/AuthPages').then((m) => ({ default: m.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/src/pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })),
);
const OnboardingPage = lazy(() =>
  import('@/src/pages/OnboardingPage').then((m) => ({ default: m.OnboardingPage })),
);
const DesignSystemPage = lazy(() =>
  import('@/src/pages/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage })),
);

const MemberDashboardPage = lazy(() =>
  import('@/src/pages/MemberPages').then((m) => ({ default: m.MemberDashboardPage })),
);
const MySubmissionsPage = lazy(() =>
  import('@/src/pages/MemberPages').then((m) => ({ default: m.MySubmissionsPage })),
);
const SavedStoriesPage = lazy(() =>
  import('@/src/pages/MemberPages').then((m) => ({ default: m.SavedStoriesPage })),
);
const NotificationsPage = lazy(() =>
  import('@/src/pages/MemberPages').then((m) => ({ default: m.NotificationsPage })),
);
const ProfileSettingsPage = lazy(() =>
  import('@/src/pages/MemberPages').then((m) => ({ default: m.ProfileSettingsPage })),
);
const SubmissionEditorPage = lazy(() =>
  import('@/src/pages/SubmissionEditorPage').then((m) => ({ default: m.SubmissionEditorPage })),
);
const SubmissionDetailPage = lazy(() =>
  import('@/src/pages/SubmissionDetailPage').then((m) => ({ default: m.SubmissionDetailPage })),
);

const EditorialOverviewPage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.EditorialOverviewPage })),
);
const SubmissionQueuePage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.SubmissionQueuePage })),
);
const ArticleManagementPage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.ArticleManagementPage })),
);
const CommentModerationPage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.CommentModerationPage })),
);
const ListingsManagementPage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.ListingsManagementPage })),
);
const AnalyticsPage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.AnalyticsPage })),
);
const UserManagementPage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.UserManagementPage })),
);
const TaxonomyManagementPage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.TaxonomyManagementPage })),
);
const PlatformSettingsPage = lazy(() =>
  import('@/src/pages/EditorialPages').then((m) => ({ default: m.PlatformSettingsPage })),
);
const EditorialArticleEditorPage = lazy(() =>
  import('@/src/pages/EditorialArticleEditorPage').then((m) => ({
    default: m.EditorialArticleEditorPage,
  })),
);
const EditorialReviewPage = lazy(() =>
  import('@/src/pages/EditorialReviewPage').then((m) => ({ default: m.EditorialReviewPage })),
);

function RouteLoadingFallback() {
  return (
    <div className="editorial-container py-12" aria-busy="true" aria-label="Loading page">
      <LoadingSkeleton variant="table" count={4} />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TaxonomyProvider>
          <CampusFilterProvider>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                {/* Public Media Website */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/category/:slug" element={<CategoryPage />} />
                  <Route path="/stories/:slug" element={<ArticleDetailPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/people/:username" element={<PublicProfilePage />} />

                  {/* Auth & Account Onboarding */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/onboarding" element={<OnboardingPage />} />

                  {/* Institutional & Policy Pages */}
                  <Route path="/about" element={<InstitutionalPage pageKey="about" />} />
                  <Route path="/contact" element={<InstitutionalPage pageKey="contact" />} />
                  <Route
                    path="/editorial-policy"
                    element={<InstitutionalPage pageKey="editorial-policy" />}
                  />
                  <Route
                    path="/community-guidelines"
                    element={<InstitutionalPage pageKey="community-guidelines" />}
                  />
                  <Route path="/privacy" element={<InstitutionalPage pageKey="privacy" />} />
                  <Route path="/terms" element={<InstitutionalPage pageKey="terms" />} />

                  {/* Design System Reference */}
                  <Route path="/design-system" element={<DesignSystemPage />} />

                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Protected Member & Contributor Area */}
                <Route
                  path="/account"
                  element={
                    <RequireAuth>
                      <MemberLayout />
                    </RequireAuth>
                  }
                >
                  <Route index element={<MemberDashboardPage />} />
                  <Route path="submissions" element={<MySubmissionsPage />} />
                  <Route path="submissions/new" element={<SubmissionEditorPage />} />
                  <Route path="submissions/:submissionId" element={<SubmissionDetailPage />} />
                  <Route path="submissions/:submissionId/edit" element={<SubmissionEditorPage />} />
                  <Route path="saved" element={<SavedStoriesPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="profile" element={<ProfileSettingsPage />} />
                </Route>

                {/* Protected Editorial Desk */}
                <Route
                  path="/editor"
                  element={
                    <RequireEditor>
                      <EditorialLayout />
                    </RequireEditor>
                  }
                >
                  <Route index element={<EditorialOverviewPage />} />
                  <Route path="submissions" element={<SubmissionQueuePage />} />
                  <Route path="submissions/:submissionId" element={<EditorialReviewPage />} />
                  <Route path="articles" element={<ArticleManagementPage />} />
                  <Route path="articles/new" element={<EditorialArticleEditorPage />} />
                  <Route path="articles/:articleId/edit" element={<EditorialArticleEditorPage />} />
                  <Route path="moderation" element={<CommentModerationPage />} />
                  <Route path="events" element={<ListingsManagementPage kind="events" />} />
                  <Route path="businesses" element={<ListingsManagementPage kind="businesses" />} />
                  <Route path="analytics" element={<AnalyticsPage />} />
                </Route>

                {/* Protected Administration Area */}
                <Route
                  path="/admin"
                  element={
                    <RequireAdmin>
                      <EditorialLayout />
                    </RequireAdmin>
                  }
                >
                  <Route path="users" element={<UserManagementPage />} />
                  <Route path="taxonomy" element={<TaxonomyManagementPage />} />
                  <Route path="settings" element={<PlatformSettingsPage />} />
                </Route>
              </Routes>
            </Suspense>
          </CampusFilterProvider>
        </TaxonomyProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
