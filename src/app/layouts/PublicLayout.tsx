import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Search, User, X } from 'lucide-react';
import { BRAND, INITIAL_UNIVERSITY } from '@/src/app/config/constants';
import { useAuth } from '@/src/app/providers/AuthProvider';
import { useTaxonomy } from '@/src/app/providers/TaxonomyProvider';
import { Button, ButtonLink } from '@/src/components/ui/Button';
import { Wordmark } from '@/src/components/ui/Wordmark';

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { categories } = useTaxonomy();
  const { isSignedIn, publicProfile, isEditor, signOutUser } = useAuth();

  const navCategories = categories.filter((c) => c.status === 'active');

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileMenuOpen]);

  const handleSignOut = async () => {
    await signOutUser();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4ED] text-[#242323]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[5px] focus:bg-[#702B3A] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-[#DED8CE] bg-[#F7F4ED]/95 backdrop-blur-sm">
        <div className="editorial-container flex h-16 items-center justify-between gap-6">
          <Link
            to="/"
            aria-label={`${BRAND.name} — Home`}
            className="inline-flex items-center min-h-[40px] shrink-0"
          >
            <span className="hidden sm:inline">
              <Wordmark variant="primary" />
            </span>
            <span className="sm:hidden">
              <Wordmark variant="compact" />
            </span>
          </Link>

          <nav
            aria-label="Primary categories"
            className="hidden xl:flex items-center gap-6 text-[0.875rem] font-medium"
          >
            {navCategories.map((category) => (
              <NavLink
                key={category.id}
                to={`/category/${category.slug}`}
                className={({ isActive }) =>
                  `py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#702B3A] text-[#702B3A]'
                      : 'border-transparent text-[#242323] hover:text-[#702B3A]'
                  }`
                }
              >
                {category.shortLabel}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/search"
              aria-label="Search stories, topics and people"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[5px] text-[#242323] hover:bg-[#E8E1D6]/70 hover:text-[#702B3A] transition-colors"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </Link>

            {isSignedIn ? (
              <Link
                to="/account"
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[40px] px-2.5 text-[0.875rem] font-medium text-[#242323] hover:text-[#702B3A] transition-colors whitespace-nowrap shrink-0"
              >
                <User className="h-4 w-4" aria-hidden="true" />
                <span>{publicProfile ? `@${publicProfile.username}` : 'Account'}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center min-h-[40px] px-2.5 text-[0.875rem] font-medium text-[#242323] hover:text-[#702B3A] transition-colors whitespace-nowrap shrink-0"
              >
                Sign in
              </Link>
            )}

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
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="public-mobile-nav"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="xl:hidden inline-flex h-10 w-10 items-center justify-center rounded-[5px] text-[#242323] hover:bg-[#E8E1D6]/70 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div id="public-mobile-nav" className="xl:hidden border-t border-[#DED8CE] bg-white">
            <div className="editorial-container py-5 space-y-5">
              <nav aria-label="Mobile navigation" className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    `min-h-[44px] flex items-center rounded-[5px] px-3 text-[0.9375rem] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#E8E1D6]/70 text-[#702B3A]'
                        : 'text-[#242323] hover:bg-[#F7F4ED]'
                    }`
                  }
                >
                  Home
                </NavLink>
                {navCategories.map((category) => (
                  <NavLink
                    key={category.id}
                    to={`/category/${category.slug}`}
                    className={({ isActive }) =>
                      `min-h-[44px] flex items-center rounded-[5px] px-3 text-[0.9375rem] font-medium transition-colors ${
                        isActive
                          ? 'bg-[#E8E1D6]/70 text-[#702B3A]'
                          : 'text-[#242323] hover:bg-[#F7F4ED]'
                      }`
                    }
                  >
                    {category.name}
                  </NavLink>
                ))}
              </nav>

              <div className="border-t border-[#DED8CE] pt-4 flex flex-wrap items-center gap-3">
                <ButtonLink to="/account/submissions/new" variant="primary" size="sm">
                  Submit a story
                </ButtonLink>
                {isSignedIn ? (
                  <>
                    <ButtonLink to="/account" variant="secondary" size="sm">
                      {publicProfile ? `@${publicProfile.username}` : 'My Account'}
                    </ButtonLink>
                    <Button variant="tertiary" size="sm" onClick={() => void handleSignOut()}>
                      <span className="inline-flex items-center gap-1.5">
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Sign out
                      </span>
                    </Button>
                  </>
                ) : (
                  <>
                    <ButtonLink to="/login" variant="secondary" size="sm">
                      Sign in
                    </ButtonLink>
                    <ButtonLink to="/register" variant="tertiary" size="sm">
                      Create account
                    </ButtonLink>
                  </>
                )}
              </div>

              <div className="border-t border-[#DED8CE] pt-4 flex flex-wrap gap-x-5 gap-y-2 text-[0.8125rem] text-[#706C68]">
                {isEditor && (
                  <Link to="/editor" className="font-medium text-[#702B3A] hover:underline">
                    Editorial desk
                  </Link>
                )}
                <Link to="/about" className="hover:text-[#702B3A]">
                  About SVM
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-20 bg-[#242323] text-[#F7F4ED]">
        <div className="editorial-container py-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/12">
            <div className="md:col-span-5 space-y-4">
              <Wordmark variant="reversed" />
              <p className="font-editorial text-[1.1875rem] text-[#F7F4ED]">{BRAND.tagline}</p>
              <p className="max-w-sm text-[0.875rem] leading-relaxed text-[#C8C2B8]">
                Independent digital campus media and community platform serving{' '}
                {INITIAL_UNIVERSITY.name} across Ozoro and Orerokpe campuses.
              </p>
            </div>

            <div className="md:col-span-3 space-y-3">
              <h2 className="text-[0.8125rem] font-semibold tracking-[0.04em] text-[#C8C2B8]">
                Sections
              </h2>
              <ul className="space-y-2 text-[0.875rem]">
                {navCategories.map((category) => (
                  <li key={category.id}>
                    <Link
                      to={`/category/${category.slug}`}
                      className="text-[#F7F4ED]/90 hover:text-white hover:underline"
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h2 className="text-[0.8125rem] font-semibold tracking-[0.04em] text-[#C8C2B8]">
                Participate
              </h2>
              <ul className="space-y-2 text-[0.875rem]">
                <li>
                  <Link
                    to="/account/submissions/new"
                    className="text-[#F7F4ED]/90 hover:text-white hover:underline"
                  >
                    Submit a story
                  </Link>
                </li>
                <li>
                  <Link
                    to="/search"
                    className="text-[#F7F4ED]/90 hover:text-white hover:underline"
                  >
                    Search archive
                  </Link>
                </li>
                <li>
                  <Link
                    to={isSignedIn ? '/account' : '/login'}
                    className="text-[#F7F4ED]/90 hover:text-white hover:underline"
                  >
                    {isSignedIn ? 'Member dashboard' : 'Sign in'}
                  </Link>
                </li>
                {isEditor && (
                  <li>
                    <Link
                      to="/editor"
                      className="text-[#F7F4ED]/90 hover:text-white hover:underline"
                    >
                      Editorial desk
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h2 className="text-[0.8125rem] font-semibold tracking-[0.04em] text-[#C8C2B8]">
                Publication
              </h2>
              <ul className="space-y-2 text-[0.875rem]">
                <li>
                  <Link to="/about" className="text-[#F7F4ED]/90 hover:text-white hover:underline">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="text-[#F7F4ED]/90 hover:text-white hover:underline">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link
                    to="/editorial-policy"
                    className="text-[#F7F4ED]/90 hover:text-white hover:underline"
                  >
                    Editorial Policy
                  </Link>
                </li>
                <li>
                  <Link
                    to="/community-guidelines"
                    className="text-[#F7F4ED]/90 hover:text-white hover:underline"
                  >
                    Community Guidelines
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="text-[#F7F4ED]/90 hover:text-white hover:underline">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="text-[#F7F4ED]/90 hover:text-white hover:underline">
                    Terms of Use
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-[0.8125rem] text-[#C8C2B8]">
            <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
            <p>Southern Delta University · Ozoro &amp; Orerokpe Campuses</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
