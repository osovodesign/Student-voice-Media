import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PenSquare,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { Wordmark } from '@/src/components/ui/Wordmark';

const MEMBER_NAV_ITEMS = [
  { to: '/account', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/account/submissions', label: 'My Submissions', icon: FileText, end: false },
  { to: '/account/saved', label: 'Saved Stories', icon: Bookmark, end: true },
  { to: '/account/notifications', label: 'Notifications', icon: Bell, end: true },
  { to: '/account/profile', label: 'Profile & Settings', icon: User, end: true },
];

export function MemberLayout() {
  const [navOpen, setNavOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { publicProfile, isEditor, signOutUser } = useAuth();

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOutUser();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4ED] text-[#242323]">
      <a
        href="#member-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[5px] focus:bg-[#702B3A] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to member content
      </a>

      <header className="sticky top-0 z-30 border-b border-[#DED8CE] bg-white">
        <div className="editorial-container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Link to="/" aria-label="Student Voice Media — Public Edition" className="shrink-0">
              <Wordmark variant="compact" />
            </Link>
            <span className="hidden sm:inline text-[#DED8CE]" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-[0.875rem] font-medium text-[#706C68] truncate">
              {publicProfile ? `@${publicProfile.username}` : 'Member Account'}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-2.5 text-[0.875rem] font-medium text-[#242323] hover:text-[#702B3A] transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Public site
            </Link>
            <ButtonLink
              to="/account/submissions/new"
              variant="primary"
              size="sm"
              className="hidden sm:inline-flex"
            >
              Submit a story
            </ButtonLink>
            <button
              type="button"
              onClick={() => setNavOpen((prev) => !prev)}
              aria-expanded={navOpen}
              aria-controls="member-mobile-nav"
              aria-label={navOpen ? 'Close member menu' : 'Open member menu'}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-[5px] text-[#242323] hover:bg-[#E8E1D6]/70 cursor-pointer"
            >
              {navOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {navOpen && (
          <div id="member-mobile-nav" className="lg:hidden border-t border-[#DED8CE] bg-white">
            <div className="editorial-container py-4 space-y-3">
              <ButtonLink to="/account/submissions/new" variant="primary" size="sm" fullWidth>
                <span className="inline-flex items-center gap-2">
                  <PenSquare className="h-4 w-4" aria-hidden="true" />
                  Submit a story
                </span>
              </ButtonLink>
              <nav aria-label="Member mobile navigation" className="space-y-1">
                {MEMBER_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `min-h-[44px] flex items-center gap-3 rounded-[5px] px-3 text-[0.9375rem] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#E8E1D6]/80 text-[#702B3A]'
                            : 'text-[#242323] hover:bg-[#F7F4ED]'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
              <div className="border-t border-[#DED8CE] pt-3 flex flex-wrap items-center justify-between gap-2 text-[0.875rem]">
                <Link to="/" className="text-[#706C68] hover:text-[#702B3A]">
                  Public site
                </Link>
                {isEditor && (
                  <Link to="/editor" className="font-medium text-[#702B3A] hover:underline">
                    Editorial desk
                  </Link>
                )}
                <Button variant="tertiary" size="sm" onClick={() => void handleSignOut()}>
                  Sign out
                </Button>
              </div>
            </div>
          </div>
        )}
      </header>

      <div className="editorial-container flex-1 py-8 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside className="hidden lg:block lg:col-span-3 space-y-5">
            <ButtonLink to="/account/submissions/new" variant="primary" fullWidth>
              <span className="inline-flex items-center gap-2">
                <PenSquare className="h-4 w-4" aria-hidden="true" />
                Submit a story
              </span>
            </ButtonLink>

            <nav aria-label="Member navigation" className="space-y-1">
              {MEMBER_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `min-h-[42px] flex items-center gap-3 rounded-[5px] px-3 text-[0.9375rem] font-medium transition-colors ${
                        isActive
                          ? 'bg-white text-[#702B3A] border border-[#DED8CE]'
                          : 'text-[#242323] hover:bg-[#E8E1D6]/60'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="border-t border-[#DED8CE] pt-4 space-y-3 text-[0.875rem]">
              {isEditor && (
                <div>
                  <Link to="/editor" className="font-semibold text-[#702B3A] hover:underline">
                    Open Editorial Desk
                  </Link>
                </div>
              )}
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-2 text-[#706C68] hover:text-[#242323] cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>

          <main id="member-main" className="lg:col-span-9 min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
