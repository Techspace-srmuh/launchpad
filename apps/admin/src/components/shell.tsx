"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  House,
  LogOut,
  Megaphone,
  Rocket,
  Search,
  Settings,
  Settings2,
  Shield,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Button, cn } from "@launchpad/ui";
import { IdentityProvider, useIdentity, workflowError } from "@launchpad/supabase";

import { browserConfig } from "../lib/config";
import { AdminDashboard } from "../features/dashboard";

function NavLink({
  href,
  className,
  activeExact = false,
  children,
  onClick,
  ...props
}: ComponentProps<typeof Link> & { activeExact?: boolean }) {
  const pathname = usePathname();
  const active = activeExact
    ? pathname === href
    : pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={cn(
        "group relative flex items-center gap-3 px-3.5 py-2.5 rounded-[13px] text-[14px] font-medium transition-all duration-180",
        active
          ? "bg-[#1C1C1C] text-white shadow-xs font-semibold pl-4"
          : "text-[#666B7A] hover:bg-[#F5F5F7] hover:text-[#171717]",
        className
      )}
      {...props}
    >
      {active && (
        <span
          className="absolute left-0 top-2 bottom-2 w-1 rounded-r-md bg-[#FFD84D]"
          aria-hidden="true"
        />
      )}
      {children}
    </Link>
  );
}

function MobileNavLink({
  href,
  activeExact = false,
  children,
}: {
  href: string;
  activeExact?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const active = activeExact
    ? pathname === href
    : pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className="control-tab"
    >
      {children}
    </Link>
  );
}

function SidebarBrand() {
  return (
    <div className="p-6 pb-4 border-b border-[#E9E9ED]/60">
      <Link href="/" className="flex items-center gap-3 group" aria-label="Launchpad Control overview">
        <div className="w-10 h-10 rounded-xl bg-[#FFD84D] flex items-center justify-center text-[#171717] shadow-sm shrink-0 group-hover:scale-[1.02] transition-transform">
          <Rocket className="w-5 h-5 fill-current" />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-[17px] text-[#171717] tracking-tight leading-tight">
            TechSpace
          </span>
          <span className="text-[12px] text-[#666B7A] font-medium leading-tight">
            Launchpad Control
          </span>
        </div>
      </Link>
      <div className="mt-3 flex items-center">
        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFF3BD] text-[#8A6800] text-[11px] font-bold tracking-wide">
          Admin
        </span>
      </div>
    </div>
  );
}

function AdminAccountCard() {
  const { session, profile, client, isAdmin } = useIdentity();
  const [menuOpen, setMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function dismiss(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setMenuOpen(false);
      trigger.current?.focus();
    }
    if (menuOpen) {
      document.addEventListener("keydown", dismiss);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("keydown", dismiss);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  async function handleSignOut() {
    if (!client) return;
    setBusy(true);
    try {
      setFailure("");
      const { error } = await client.auth.signOut();
      if (error) throw error;
      setMenuOpen(false);
    } catch (error) {
      setFailure(workflowError(error));
    } finally {
      setBusy(false);
    }
  }

  const displayName = profile?.full_name || session?.user?.email?.split("@")[0] || "Account";
  const initial = (profile?.full_name?.[0] || session?.user?.email?.[0] || "A").toUpperCase();
  const roleLabel = isAdmin ? "Admin" : session ? "Student" : "Signed out";
  if (!session) return <Link className="m-5 font-semibold" href="/account">Sign in to Control</Link>;

  return (
    <div className="p-4 border-t border-[#E9E9ED] mt-auto relative" ref={menuRef}>
      {menuOpen && (
        <div
          role="menu"
          aria-label="Admin account menu"
          className="absolute bottom-full mb-2 left-4 right-4 bg-white border border-[#E9E9ED] rounded-2xl shadow-xl p-2 z-50 animate-in fade-in-50 zoom-in-95 duration-150"
        >
          <div className="px-3 py-2 border-b border-[#E9E9ED]/80 mb-1">
            <p className="text-xs font-semibold text-[#171717] truncate">{displayName}</p>
            <p className="text-[11px] text-[#858B98] truncate">{session?.user?.email}</p>
          </div>
          <Link
            href="/profile"
            role="menuitem"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#171717] rounded-xl hover:bg-[#F5F5F7] transition-colors"
          >
            <User className="w-4 h-4 text-[#666B7A]" />
            My Profile
          </Link>
          <Link
            href="/account"
            role="menuitem"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#171717] rounded-xl hover:bg-[#F5F5F7] transition-colors"
          >
            <Settings className="w-4 h-4 text-[#666B7A]" />
            Account Settings
          </Link>
          <div className="my-1 border-t border-[#E9E9ED]/80" />
          <button
            type="button"
            role="menuitem"
            disabled={busy}
            onClick={() => void handleSignOut()}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#B91C1C] rounded-xl hover:bg-[#FEE2E2]/50 transition-colors text-left cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-[#B91C1C]" />
            {busy ? "Signing out…" : "Sign Out"}
          </button>
          {failure && <p role="alert" className="p-2 text-sm text-red-800">{failure}</p>}
        </div>
      )}

      <button
        type="button"
        ref={trigger}
        aria-label={`Open account menu for ${displayName}`}
        aria-expanded={menuOpen}
        aria-haspopup="true"
        onClick={() => setMenuOpen((open) => !open)}
        className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-[#E9E9ED] hover:bg-[#FAFAFA] hover:border-[#D6D6DC] transition-all cursor-pointer shadow-xs text-left"
      >
        <div className="w-9 h-9 rounded-full bg-[#FFD84D] text-[#171717] font-bold text-sm flex items-center justify-center shrink-0 shadow-2xs">
          {initial}
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="font-semibold text-[13px] text-[#171717] truncate leading-tight">
            {displayName}
          </span>
          <span className="text-[11px] text-[#858B98] truncate leading-tight mt-0.5">
            {roleLabel}
          </span>
        </div>
        <ChevronRight className={cn("w-4 h-4 text-[#858B98] transition-transform shrink-0", menuOpen && "rotate-90")} />
      </button>
    </div>
  );
}

export function SetupNotice() {
  return (
    <div className={cn("setup-notice", browserConfig.ok ? "setup-notice-ready" : "")} role="status">
      <span className="notice-indicator" />
      <span>{browserConfig.ok ? "Browser configuration is ready" : "Setup needed to connect Control"}</span>
      <Link href="/setup" className="notice-link">
        View setup <ArrowRight size={13} />
      </Link>
    </div>
  );
}

function SidebarNav() {
  return (
    <nav className="flex flex-1 flex-col px-4 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
      <NavLink href="/" activeExact>
        <House className="w-5 h-5 shrink-0" />
        Overview
      </NavLink>
      <NavLink href="/events">
        <CalendarDays className="w-5 h-5 shrink-0" />
        Events
      </NavLink>
      <NavLink href="/announcements">
        <Megaphone className="w-5 h-5 shrink-0" />
        Announcements
      </NavLink>
      <NavLink href="/admins">
        <Shield className="w-5 h-5 shrink-0" />
        Admins
      </NavLink>

      <div className="my-3 border-t border-[#E9E9ED]" />

      <NavLink href="/setup">
        <Settings className="w-5 h-5 shrink-0" />
        Setup
      </NavLink>
      <NavLink href="/account">
        <User className="w-5 h-5 shrink-0" />
        Account
      </NavLink>
    </nav>
  );
}

function MobileNavRail() {
  const { demo } = useIdentity();
  return (
    <nav className="control-tabs" aria-label="Main navigation">
      <MobileNavLink href="/" activeExact><House />Overview</MobileNavLink>
      <MobileNavLink href="/events"><CalendarDays />Events</MobileNavLink>
      <MobileNavLink href="/announcements"><Megaphone />Updates</MobileNavLink>
      {browserConfig.ok || demo
        ? <MobileNavLink href="/admins"><Shield />Admins</MobileNavLink>
        : <MobileNavLink href="/setup"><Settings />Setup</MobileNavLink>}
      <MobileNavLink href="/account"><User />Account</MobileNavLink>
    </nav>
  );
}

function TopHeader() {
  const pathname = usePathname();
  const { session, profile } = useIdentity();


  let pageTitle = "Overview";
  if (pathname.startsWith("/events")) pageTitle = "Events";
  else if (pathname.startsWith("/students")) pageTitle = "Students";
  else if (pathname.startsWith("/announcements")) pageTitle = "Announcements";
  else if (pathname.startsWith("/admins")) pageTitle = "Admins";
  else if (pathname.startsWith("/setup")) pageTitle = "Setup";
  else if (pathname.startsWith("/account")) pageTitle = "Account";
  else if (pathname.startsWith("/profile")) pageTitle = "Profile";

  const initial = (profile?.full_name?.[0] || session?.user?.email?.[0] || "A").toUpperCase();

  return (
    <header className="control-header min-h-16 sm:min-h-[72px] bg-white border-b border-[#E9E9ED] px-3 sm:px-6 flex items-center justify-between sticky top-0 z-20">
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-lg sm:text-[26px] truncate font-bold text-[#171717] tracking-tight m-0 leading-tight block">
          {pageTitle}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link href="/events#event-search" aria-label="Search events"
          className="hidden md:flex items-center gap-3 px-4 h-11 w-52 xl:w-72 rounded-full border border-[#E9E9ED] text-sm text-[#666B7A] hover:bg-[#FAFAFA]">
          <Search size={17} /> Search events
        </Link>
        <Link href="/announcements" aria-label="Open announcements"
          className="grid place-items-center size-11 rounded-xl border border-[#E9E9ED] text-[#666B7A] hover:bg-[#FAFAFA]">
          <Bell size={20} />
        </Link>

        <Link
          href="/account"
          aria-label="Admin account"
          className="w-10 h-10 rounded-full bg-[#FFD84D] text-[#171717] font-bold text-sm flex items-center justify-center border border-[#E9E9ED] shadow-2xs hover:scale-105 transition-transform"
        >
          {session ? initial : <User size={19} />}
        </Link>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <IdentityProvider role="admin" config={browserConfig.ok ? browserConfig.config : null}>
      <div className="control-shell min-h-screen flex">
        <aside className="control-sidebar hidden lg:flex sticky top-0 h-dvh w-72 shrink-0 bg-white border-r flex-col">
          <SidebarBrand />
          <SidebarNav />
          <AdminAccountCard />
        </aside>
        <div className="flex-1 flex flex-col min-w-0 max-w-full">
          <TopHeader />
          <MobileNavRail />

          <main className="flex-1 px-4 py-3 sm:px-8 sm:py-8 max-w-[1536px] w-full mx-auto">
            {children}
          </main>

          <footer className="control-footer border-t border-[#E9E9ED] py-4 px-6 sm:px-10 text-xs text-[#858B98] flex items-center justify-between">
            <span>TechSpace Launchpad Control</span>
            <span>Event operations</span>
          </footer>
        </div>
      </div>
    </IdentityProvider>
  );
}

export function OverviewPage() {
  const { session, isAdmin, loading, error, refresh, demo } = useIdentity();
  if (loading) return <p role="status">Checking your account…</p>;
  if (error) return <section className="workflow-panel"><p role="alert">{error}</p><Button onClick={() => void refresh()}>Retry</Button></section>;

  return (
    <>
      {!browserConfig.ok && !demo && <SetupNotice />}
      {session && isAdmin ? (
        <AdminDashboard />
      ) : session && !isAdmin ? (
        <section className="workflow-panel">
          <h1>Admin access required</h1>
          <p>This account ({session.user.email}) is not authorized for admin operations.</p>
          <div className="workflow-actions">
            <Link href="/account" className="font-semibold text-[#8A6800] underline">
              Open account
            </Link>
          </div>
        </section>
      ) : (
        <section className="control-welcome">
          <div>
            <span className="eyebrow">TECHSPACE · ADMIN</span>
            <h1>Launchpad Control</h1>
            <p>Publish events, check in participants and share updates with your club.</p>
            <Button asChild><Link href="/account">Sign in to Control <ArrowRight size={18} /></Link></Button>
          </div>
          <img src="/doodles/08_astronaut_coding_laptop.png" alt="" width={260} height={260} />
        </section>
      )}
    </>
  );
}

export function SetupPage() {
  return (
    <section className="setup-page">
      <Link href="/" className="back-link">
        <ArrowLeft size={14} /> Back to overview
      </Link>
      <div className="setup-heading">
        <span className="setup-icon">
          <Settings2 size={24} />
        </span>
        <span className="inline-block text-[11px] font-bold text-[#8A6800] tracking-widest uppercase mb-1">
          LOCAL CONFIGURATION
        </span>
        <h1>
          Set up the <span>control room.</span>
        </h1>
        <p>
          Provide the public browser settings for Project 1 when available. Event workflows use authenticated access to this project.
        </p>
      </div>

      <div className="config-card">
        <div className="config-card-head">
          <span className={cn("config-led", browserConfig.ok && "config-led-ready")} />
          <div>
            <strong>{browserConfig.ok ? "Browser settings found" : "Browser settings missing"}</strong>
            <span>{browserConfig.ok ? "The required public values are present." : browserConfig.error}</span>
          </div>
          <span className="config-badge">{browserConfig.ok ? "READY" : "ACTION NEEDED"}</span>
        </div>

        <div className="setup-steps">
          <div className="setup-step">
            <span>01</span>
            <p>
              Copy <code>.env.example</code> to <code>.env.local</code> in <code>apps/admin</code>.
            </p>
          </div>
          <div className="setup-step">
            <span>02</span>
            <p>
              Set <code>NEXT_PUBLIC_MAIN_SUPABASE_URL</code> and <code>NEXT_PUBLIC_MAIN_SUPABASE_PUBLISHABLE_KEY</code> to the Project 1 public values.
            </p>
          </div>
          <div className="setup-step">
            <span>03</span>
            <p>
              Restart the dev server. Browser keys are public; service-role and other secrets stay server-side.
            </p>
          </div>
        </div>

        <div className="config-foot">
          <CircleHelp size={16} />
          <span>
            Admin authority is checked by the backend. Google sign-in requires provider setup; development supports test accounts.
          </span>
        </div>
      </div>
    </section>
  );
}

export function NotFoundPage() {
  return (
    <section className="not-found">
      <span className="inline-block text-[11px] font-bold text-[#8A6800] tracking-widest uppercase mb-2">
        UNMAPPED ROUTE
      </span>
      <strong>404</strong>
      <h1>
        This view is still on the drawing board.
      </h1>
      <p>That route isn’t part of the current Control preview.</p>
      <Button asChild variant="outline" className="rounded-xl border-[#E9E9ED] text-[#171717] hover:bg-[#FAFAFA]">
        <Link href="/">
          Return to overview <ArrowRight size={16} className="ml-2" />
        </Link>
      </Button>
    </section>
  );
}
