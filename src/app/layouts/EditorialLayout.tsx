import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  CalendarDays,
  FileCheck2,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { Wordmark } from '@/src/components/ui/Wordmark';

const EDITORIAL_ONLY_SECTIONS = [
  {
    heading: 'Editorial Operations',
    items: [
      { to: '/editor', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/editor/submissions', label: 'Submission Queue', icon: Inbox, end: false },
      { to: '/editor/articles', label: 'Articles', icon: FileCheck2, end: false },
      { to: '/editor/moderation', label: 'Comment Moderation', icon: MessageSquareWarning, end: false },
    ],
  },
  {
    heading: 'Community Listings',
    items: [
      { to: '/editor/events', label: 'Events', icon: CalendarDays, end: false },
      { to: '/editor/businesses', label: 'Student Businesses', icon: Briefcase, end: false },
      { to: '/editor/analytics', label: 'Analytics', icon: BarChart3, end: false },
    ],
  },
];

const ADMIN_SECTION = {
  heading: 'Administration',
  items: [
    { to: '/admin/users', label: 'Users & Roles', icon: Users, end: false },
    { to: '/admin/taxonomy', label: 'Categories & Campuses', icon: FolderKanban, end: false },
    { to: '/admin/settings', label: 'Platform Settings', icon: Settings, end: false },
  ],
};

function EditorialNavContent({ isAdmin }: { isAdmin: boolean }) {
  const sections = isAdmin ? [...EDITORIAL_ONLY_SECTIONS, ADMIN_SECTION] : EDITORIAL_ONLY_SECTIONS;

  return (
    <nav aria-label="Editorial and administration navigation" className="space-y-6">
      {sections.map((section) => (
        <div key={section.heading} className="space-y-1.5">
          <p className="px-3 text-[0.75rem] font-semibold tracking-[0.04em] text-[#706C68]">
            {section.heading}
          </p>
          <div className="space-y-0.5">
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `min-h-[40px] flex items-center gap-3 rounded-[5px] px-3 text-[0.875rem] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#702B3A] text-white'
                        : 'text-[#242323] hover:bg-[#E8E1D6]/70'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function EditorialLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { publicProfile, isAdmin, signOutUser } = useAuth();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOutUser();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4ED] text-[#242323]">
      <a
        href="#editorial-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[5px] focus:bg-[#702B3A] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to editorial workspace
      </a>

      <header className="sticky top-0 z-30 border-b border-[#DED8CE] bg-white">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((prev) => !prev)}
              aria-expanded={drawerOpen}
              aria-controls="editorial-mobile-drawer"
              aria-label={drawerOpen ? 'Close editorial menu' : 'Open editorial menu'}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-[5px] text-[#242323] hover:bg-[#E8E1D6]/70 cursor-pointer"
            >
              {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link to="/editor" className="shrink-0">
              <Wordmark variant="compact" />
            </Link>
            <span className="hidden sm:inline text-[#DED8CE]" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-[0.875rem] font-medium text-[#706C68] truncate">
              Editorial Desk · {publicProfile ? `@${publicProfile.username}` : 'SDU'}
            </span>
          </div>

          <div className="flex items-center gap-4 text-[0.875rem] font-medium shrink-0">
            <Link
              to="/account"
              className="hidden sm:inline-flex items-center min-h-[40px] text-[#706C68] hover:text-[#702B3A] whitespace-nowrap"
            >
              Member area
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 min-h-[40px] text-[#242323] hover:text-[#702B3A] whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Public site
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] text-[#706C68] hover:text-[#242323] whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="hidden lg:block w-64 shrink-0 border-r border-[#DED8CE] bg-white p-5">
          <EditorialNavContent isAdmin={isAdmin} />
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#242323]/45"
              aria-hidden="true"
              onClick={() => setDrawerOpen(false)}
            />
            <div
              id="editorial-mobile-drawer"
              className="relative z-10 w-72 max-w-[85vw] bg-white border-r border-[#DED8CE] p-5 overflow-y-auto"
            >
              <div className="mb-6 flex items-center justify-between">
                <Wordmark variant="compact" />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close editorial menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[5px] text-[#706C68] hover:bg-[#E8E1D6]/70 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <EditorialNavContent isAdmin={isAdmin} />
            </div>
          </div>
        )}

        <main id="editorial-main" className="flex-1 min-w-0 p-5 sm:p-8 max-w-6xl">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
