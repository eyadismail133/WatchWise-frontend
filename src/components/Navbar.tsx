import { Link, useLocation } from "react-router";
import { profilePath } from "../lib/profile";
import { lazy, Suspense, useEffect, useState } from "react";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import {
  LayoutDashboard,
  Compass,
  Search,
  BookmarkPlus,
  UserCircle,
  LogIn,
  Menu,
  X,
  Rss,
  User,
  Command as CommandIcon,
  CalendarDays,
  Users,
} from "lucide-react";
import { Button } from "./ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { useAuth } from "../hooks/useAuth";
import { trpc } from "../providers/trpcClient";
import { ease, spring } from "../lib/motion";
// 200px-wide WebP (6 kB) instead of the 677px PNG (98 kB); shown at h-9.
import logoWatchWise from "../../assets/WatchWise_logo_nav.webp";

// The command palette (cmdk + search UI) is only downloaded the first time it opens.
// The signed-in account menu (Radix dropdown + popper) loads on demand.
const UserMenu = lazy(() => import("./UserMenu"));
const NotificationBell = lazy(() =>
  import("./social/NotificationBell").then((m) => ({ default: m.NotificationBell })),
);

const QuickSearch = lazy(() =>
  import("./QuickSearch").then((m) => ({ default: m.QuickSearch })),
);

const navLinks = [
  { label: "Home", href: "/", icon: LayoutDashboard },
  { label: "Discover", href: "/discover", icon: Compass },
  { label: "Calendar", href: "/calendar", icon: CalendarDays },
  { label: "Search", href: "/search", icon: Search },
  { label: "Watchlist", href: "/watchlist", icon: BookmarkPlus },
  { label: "Feed", href: "/feed", icon: Rss },
  { label: "Taste", href: "/taste", icon: UserCircle },
];

type NavbarProps = {
  mobileMenuOpen: boolean;
  onMobileMenuToggle: () => void;
};

export function Navbar({ mobileMenuOpen, onMobileMenuToggle }: NavbarProps) {
  const location = useLocation();
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteLoaded, setPaletteLoaded] = useState(false);
  if (paletteOpen && !paletteLoaded) setPaletteLoaded(true);
  const [scrolled, setScrolled] = useState(false);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 24));

  // ⌘K / Ctrl+K / "/" opens the quick search palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const { data: profile } = trpc.user.getMyProfile.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  const avatarSrc = profile?.image ?? profile?.avatar ?? user?.image ?? "";
  const displayName = profile?.name ?? user?.name ?? user?.email ?? "";
  const username = profile?.username;

  return (
    <motion.header
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: ease.out }}
      className={`sticky top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-500 ${
        scrolled
          ? "border-white/10 bg-[#08070d]/[0.96] shadow-[0_10px_40px_-20px_rgba(0,0,0,0.9)]"
          : "border-transparent bg-gradient-to-b from-black/60 to-transparent"
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 transition-[height] duration-500 lg:px-6 ${
          scrolled ? "h-14" : "h-16"
        }`}
      >
        {/* Left: hamburger + logo */}
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            className="rounded-lg p-2 hover:bg-white/5 lg:hidden"
            onClick={onMobileMenuToggle}
            aria-label="Toggle menu"
            aria-expanded={mobileMenuOpen}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={mobileMenuOpen ? "x" : "menu"}
                initial={{ rotate: -90, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="block"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </motion.span>
            </AnimatePresence>
          </motion.button>
          <Link to="/" className="group flex shrink-0 items-center gap-2">
            <motion.img
              src={logoWatchWise}
              alt="WatchWise logo"
              width={66}
              height={36}
              whileHover={{ rotate: -8, scale: 1.08 }}
              transition={spring.bouncy}
              className="h-9 w-auto object-contain"
            />
            <span className="hidden font-display text-lg font-bold tracking-wide transition-colors group-hover:text-[#e8c866] min-[400px]:inline">
              WatchWise
            </span>
          </Link>
        </div>

        <LayoutGroup id="desktop-nav">
          <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
            {navLinks.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                    active ? "text-[#e8c866]" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      transition={spring.layout}
                      className="absolute inset-0 -z-10 rounded-full border border-[#d4a843]/25 bg-[#d4a843]/10"
                    />
                  )}
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </LayoutGroup>

        {/* Right: search + auth */}
        <div className="flex items-center gap-2">
          <motion.button
            type="button"
            onClick={() => setPaletteOpen(true)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:border-[#d4a843]/40 hover:text-foreground"
            aria-label="Open quick search"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">Search</span>
            <kbd className="hidden items-center gap-0.5 rounded bg-white/10 px-1.5 py-0.5 text-[10px] md:flex">
              <CommandIcon className="h-2.5 w-2.5" aria-hidden="true" />K
            </kbd>
          </motion.button>

          {isLoading ? (
            <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
          ) : isAuthenticated && user ? (
            <>
              <Suspense fallback={<div className="h-9 w-9" aria-hidden="true" />}>
                <NotificationBell />
              </Suspense>
              <Suspense fallback={<UserMenuButton avatarSrc={avatarSrc} displayName={displayName} />}>
                <UserMenu avatarSrc={avatarSrc} displayName={displayName} username={username} userId={profile?.id} onLogout={logout} />
              </Suspense>
            </>
          ) : (
            <Link to="/login">
              <Button
                size="sm"
                variant="outline"
                className="rounded-full border-[#d4a843]/40 text-[#d4a843] hover:bg-[#d4a843]/10"
              >
                <LogIn className="mr-1.5 h-4 w-4" />
                Sign In
              </Button>
            </Link>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.nav
            aria-label="Mobile"
            key="mobile-menu"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: ease.out }}
            className="overflow-hidden border-t border-white/10 bg-[#08070d]/95 lg:hidden"
          >
            <motion.div
              className="space-y-1 px-3 py-2"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } } }}
            >
              {[
                ...navLinks,
                ...(isAuthenticated
                  ? [
                      { label: "My Profile", href: profile ? profilePath(profile) : "/settings/profile", icon: User },
                      { label: "Find people", href: "/users", icon: Users },
                    ]
                  : []),
                ...(!isAuthenticated ? [{ label: "Sign In", href: "/login", icon: LogIn }] : []),
              ].map((item) => (
                <motion.div
                  key={item.href}
                  variants={{ hidden: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } }}
                >
                  <Link
                    to={item.href}
                    onClick={onMobileMenuToggle}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium ${
                      isActive(item.href)
                        ? "bg-[#d4a843]/10 text-[#d4a843]"
                        : item.href === "/login"
                          ? "text-[#d4a843]"
                          : "text-muted-foreground"
                    }`}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                </motion.div>
              ))}
            </motion.div>
          </motion.nav>
        )}
      </AnimatePresence>

      {paletteLoaded && (
        <Suspense fallback={null}>
          <QuickSearch open={paletteOpen} onOpenChange={setPaletteOpen} />
        </Suspense>
      )}
    </motion.header>
  );
}

/** Same look as the menu trigger, shown while UserMenu loads. */
function UserMenuButton({ avatarSrc, displayName }: { avatarSrc: string; displayName: string }) {
  return (
    <button
      type="button"
      aria-label="Account menu"
      className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-white/5"
    >
      <Avatar className="h-8 w-8 ring-2 ring-[#d4a843]/30">
        <AvatarImage src={avatarSrc} alt={displayName} className="object-cover" />
        <AvatarFallback className="bg-[#d4a843]/20 text-xs text-[#d4a843]">
          {displayName.charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <span className="hidden max-w-[120px] truncate text-sm font-medium sm:block">{displayName}</span>
    </button>
  );
}
