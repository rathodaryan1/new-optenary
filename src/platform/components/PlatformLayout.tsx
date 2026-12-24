import { useState, useEffect, useMemo, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  TrendingUp,
  FileText,
  Sparkles,
  Building2,
  CheckSquare,
  Users2,
  MessageSquare,
  BarChart3,
  Settings,
  ExternalLink,
  ChevronDown,
  LogOut,
  Menu,
  X,
  Download,
  RotateCcw,
  Search,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  CreditCard,
  Wallet,
  CalendarClock,
  BellRing,
  Receipt,
  FileSpreadsheet,
  Activity,
  BadgeIndianRupee,
} from 'lucide-react';
import { usePlatform } from '../platformContext';
import { useAuth } from '../auth/AuthContext';
import AIAssistantModal from './AIAssistantModal';
import { isSupabaseConfigured } from '../../lib/supabase';
import { getMainSiteUrl } from '../../utils/domain';
import { OptenaryLogo } from '../../components/optenary/SectionPrimitives';
import { formatMoney, getEffectiveInvoiceStatus } from '../utils/billingHelpers';

interface PlatformLayoutProps {
  children: ReactNode;
  title?: string;
  subtitle?: string;
  actions?: ReactNode;
}

export default function PlatformLayout({
  children,
  title,
  subtitle,
  actions,
}: PlatformLayoutProps) {
  const {
    currentClientId,
    setCurrentClientId,
    clients,
    projects,
    leads,
    tasks,
    teamMembers,
    invoices,
    maintenancePlans,
    quotations,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    resetToDefaults,
    exportDatabaseJSON,
  } = usePlatform();

  const { currentUser, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('optenary_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [demoDropdownOpen, setDemoDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [themeMode, setThemeMode] = useState<'dark' | 'midnight'>(() => {
    try {
      return (localStorage.getItem('optenary_admin_theme') as 'dark' | 'midnight') || 'dark';
    } catch {
      return 'dark';
    }
  });

  const toggleSidebar = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('optenary_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const next = prev === 'dark' ? 'midnight' : 'dark';
      try {
        localStorage.setItem('optenary_admin_theme', next);
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchModalOpen(false);
        setNotificationsOpen(false);
        setDemoDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Role-isolated notifications
  const scopedNotifications = useMemo(() => {
    if (role === 'client') {
      return notifications.filter(
        (n) => n.targetRole === 'client' && (!n.clientId || n.clientId === currentClientId)
      );
    }
    return notifications.filter((n) => n.targetRole !== 'client');
  }, [notifications, role, currentClientId]);

  const unreadNotifications = scopedNotifications.filter((n) => !n.isRead);
  const currentClient = clients.find((c) => c.id === currentClientId) || clients[0];

  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (path.startsWith('/portal')) {
      return [{ label: 'Client Portal', href: '/portal' }];
    }
    const parts: Array<{ label: string; href: string }> = [{ label: 'Optenary OS', href: '/admin' }];
    const map: Array<[string, string, string]> = [
      ['/admin/clients', 'Overview', 'Clients'],
      ['/admin/projects', 'Overview', 'Projects'],
      ['/admin/tasks', 'Overview', 'Tasks'],
      ['/admin/team', 'Overview', 'Team'],
      ['/admin/updates', 'Overview', 'Client Updates'],
      ['/admin/files', 'Overview', 'Files'],
      ['/admin/finance', 'Finance & Billing', 'Financial Overview'],
      ['/admin/invoices', 'Finance & Billing', 'Invoices'],
      ['/admin/payments', 'Finance & Billing', 'Payments'],
      ['/admin/maintenance', 'Finance & Billing', 'Maintenance Contracts'],
      ['/admin/reminders', 'Finance & Billing', 'Payment Reminders'],
      ['/admin/expenses', 'Finance & Billing', 'Expenses'],
      ['/admin/reports', 'Finance & Billing', 'Financial Reports'],
      ['/admin/billing', 'Finance & Billing', 'Billing Console'],
      ['/admin/leads', 'Business Management', 'Leads & CRM'],
      ['/admin/crm', 'Business Management', 'Leads & CRM'],
      ['/admin/quotations', 'Business Management', 'Quotations'],
      ['/admin/notifications', 'Business Management', 'Notifications'],
      ['/admin/activity-logs', 'Business Management', 'Activity Logs'],
      ['/admin/analytics', 'Business Management', 'Analytics'],
      ['/admin/settings', 'Business Management', 'Settings'],
    ];
    for (const [prefix, grp, lbl] of map) {
      if (path.startsWith(prefix)) {
        parts.push({ label: grp, href: prefix });
        parts.push({ label: lbl, href: prefix });
        return parts;
      }
    }
    parts.push({ label: 'Dashboard', href: '/admin' });
    return parts;
  };

  const dueInvoiceCount = invoices.filter((inv) => {
    const eff = getEffectiveInvoiceStatus(inv);
    return eff === 'unpaid' || eff === 'sent' || eff === 'partially_paid' || eff === 'overdue';
  }).length;

  const adminNavGroups = [
    {
      title: 'Overview',
      items: [
        { label: 'Dashboard', href: '/admin', icon: LayoutDashboard },
        { label: 'Clients', href: '/admin/clients', icon: Building2, badge: clients.length },
        { label: 'Projects', href: '/admin/projects', icon: FolderKanban, badge: projects.length },
        {
          label: 'Tasks',
          href: '/admin/tasks',
          icon: CheckSquare,
          badge: tasks.filter((t) => !t.isCompleted).length,
        },
        { label: 'Team', href: '/admin/team', icon: Users2 },
        { label: 'Client Updates', href: '/admin/updates', icon: MessageSquare },
        { label: 'Files', href: '/admin/files', icon: FileText },
      ],
    },
    ...(role === 'admin'
      ? [
          {
            title: 'Finance & Billing',
            items: [
              { label: 'Financial Overview', href: '/admin/finance', icon: BadgeIndianRupee },
              { label: 'Invoices', href: '/admin/invoices', icon: CreditCard, badge: dueInvoiceCount },
              { label: 'Payments', href: '/admin/payments', icon: Wallet },
              {
                label: 'Maintenance Contracts',
                href: '/admin/maintenance',
                icon: CalendarClock,
                badge: maintenancePlans.filter((m) => m.status !== 'cancelled').length,
              },
              { label: 'Payment Reminders', href: '/admin/reminders', icon: BellRing },
              { label: 'Expenses', href: '/admin/expenses', icon: Receipt },
              { label: 'Financial Reports', href: '/admin/reports', icon: BarChart3 },
            ],
          },
        ]
      : []),
    {
      title: 'Business Management',
      items: [
        { label: 'Leads & CRM', href: '/admin/leads', icon: TrendingUp, badge: leads.length },
        ...(role === 'admin'
          ? [
              {
                label: 'Quotations',
                href: '/admin/quotations',
                icon: FileSpreadsheet,
                badge: quotations.length,
              },
            ]
          : []),
        {
          label: 'Notifications',
          href: '/admin/notifications',
          icon: Bell,
          badge: unreadNotifications.length,
        },
        { label: 'Activity Logs', href: '/admin/activity-logs', icon: Activity },
        ...(role === 'admin'
          ? [{ label: 'Settings', href: '/admin/settings', icon: Settings }]
          : []),
      ],
    },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const searchResults = searchQuery.trim()
    ? {
        projects: projects.filter(
          (p) =>
            p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.service.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        clients: clients.filter(
          (c) =>
            c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
            c.email.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        leads: leads.filter(
          (l) =>
            l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            l.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
            l.service.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        tasks: tasks.filter(
          (t) =>
            t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (t.assignedToName && t.assignedToName.toLowerCase().includes(searchQuery.toLowerCase()))
        ),
        team: teamMembers.filter(
          (m) =>
            m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            m.roleTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
            m.department.toLowerCase().includes(searchQuery.toLowerCase())
        ),
        invoices: invoices.filter(
          (inv) =>
            inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
            inv.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            inv.title.toLowerCase().includes(searchQuery.toLowerCase())
        ),
      }
    : null;

  return (
    <div
      className={`min-h-screen text-white flex flex-col selection:bg-[#8B5CF6] selection:text-white antialiased ${
        themeMode === 'midnight' ? 'bg-[#040406]' : 'bg-[#080810]'
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-40 h-14 sm:h-16 border-b border-white/[0.08] bg-[#080810]/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          {role !== 'client' && (
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl bg-white/[0.05] border border-white/[0.09] text-white hover:bg-white/[0.1] active:scale-95 transition-transform"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}

          <Link to={role === 'client' ? '/portal' : '/admin'} className="flex items-center gap-2 shrink-0">
            <OptenaryLogo size="sm" tone="light" />
          </Link>

          <nav className="hidden md:flex items-center gap-1.5 text-xs text-white/40 pl-3 border-l border-white/[0.08] font-mono">
            {getBreadcrumbs().map((b, idx, arr) => (
              <span key={b.href + idx} className="flex items-center gap-1.5">
                {idx > 0 && <span>/</span>}
                <Link
                  to={b.href}
                  className={`hover:text-white transition-colors ${
                    idx === arr.length - 1 ? 'text-white font-semibold' : ''
                  }`}
                >
                  {b.label}
                </Link>
              </span>
            ))}
          </nav>
        </div>

        {/* Center Search Trigger */}
        <div className="hidden sm:flex items-center flex-1 max-w-xs mx-4">
          <button
            onClick={() => setSearchModalOpen(true)}
            className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-xs text-white/50 hover:border-white/[0.18] hover:text-white/80 transition-all font-mono"
          >
            <div className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-white/40" />
              <span>Search workspace...</span>
            </div>
            <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] text-[10px] text-white/40 border border-white/[0.08]">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right Header Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            onClick={() => setSearchModalOpen(true)}
            className="sm:hidden p-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white/70 hover:text-white"
            title="Search"
          >
            <Search className="w-3.5 h-3.5" />
          </button>

          {role !== 'client' && (
            <button
              onClick={() => setAiModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#8B5CF6]/20 to-[#A855F7]/20 border border-[#8B5CF6]/35 text-white text-xs font-semibold hover:border-[#8B5CF6] transition-all"
              title="Open AI Operations Copilot"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C4B5FD]" />
              <span className="hidden sm:inline">AI Copilot</span>
            </button>
          )}

          {/* Notifications Popover */}
          <div className="relative">
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="relative p-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white/70 hover:text-white hover:bg-white/[0.08] transition-colors"
              title="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#8B5CF6] ring-2 ring-[#080810]" />
              )}
            </button>

            {notificationsOpen && (
              <div className="fixed left-3 right-3 top-[62px] sm:top-auto sm:left-auto sm:absolute sm:right-0 sm:mt-2 sm:w-96 bg-[#110F1C] border border-white/[0.12] rounded-2xl shadow-2xl p-3 z-50 space-y-2 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.08] px-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs">Notifications</span>
                    {unreadNotifications.length > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#8B5CF6] text-white text-[10px] font-bold font-mono">
                        {unreadNotifications.length} new
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono">
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-white/50 hover:text-white flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" />
                      <span>Read all</span>
                    </button>
                    <span>•</span>
                    <button
                      onClick={clearNotifications}
                      className="text-red-400/80 hover:text-red-400"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {scopedNotifications.length === 0 ? (
                    <div className="py-8 text-center text-white/40 italic font-mono text-[11px]">
                      No notifications at this time
                    </div>
                  ) : (
                    scopedNotifications.slice(0, 15).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.link) {
                            navigate(n.link);
                            setNotificationsOpen(false);
                          }
                        }}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                          n.isRead
                            ? 'bg-white/[0.01] border-white/[0.04] text-white/60'
                            : 'bg-white/[0.04] border-[#8B5CF6]/40 text-white shadow-sm'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-xs text-white">{n.title}</span>
                          <span className="text-[10px] font-mono text-white/40">{n.timestamp}</span>
                        </div>
                        <p className="text-[11px] text-white/70 leading-relaxed">{n.description}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-white/70 hover:text-white hover:bg-white/[0.08] transition-colors"
            title={`Switch to ${themeMode === 'dark' ? 'AMOLED Midnight' : 'Obsidian Dark'} mode`}
          >
            {themeMode === 'dark' ? (
              <Moon className="w-4 h-4 text-white/70" />
            ) : (
              <Sun className="w-4 h-4 text-[#C4B5FD]" />
            )}
          </button>

          {/* Role & Account Dropdown */}
          <div className="relative">
            <button
              onClick={() => setDemoDropdownOpen(!demoDropdownOpen)}
              className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] text-xs font-medium text-white transition-all"
            >
              <div className="w-6 h-6 sm:w-5 sm:h-5 rounded-md bg-[#8B5CF6] text-white flex items-center justify-center font-bold text-[10px]">
                {currentUser?.avatar || 'US'}
              </div>
              <span className="hidden md:inline font-mono text-[11px]">
                {currentUser?.name?.split(' ')[0]}
              </span>
              <span className="hidden sm:inline text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#8B5CF6]/20 text-[#C4B5FD] font-bold">
                {role}
              </span>
              <ChevronDown className="w-3 h-3 text-white/50" />
            </button>

            {demoDropdownOpen && (
              <div className="fixed left-3 right-3 top-[62px] sm:top-auto sm:left-auto sm:absolute sm:right-0 sm:mt-2 sm:w-72 bg-[#110F1C] border border-white/[0.12] rounded-2xl shadow-2xl p-2.5 z-50 space-y-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white text-xs">{currentUser?.name}</span>
                    <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#8B5CF6]/25 text-[#C4B5FD] font-bold">
                      {role}
                    </span>
                  </div>
                  <div className="text-[11px] text-white/40 font-mono truncate">
                    {currentUser?.email}
                  </div>
                  <div className="text-[10px] text-white/50">
                    {currentUser?.companyName || 'Optenary Operations'}
                  </div>

                  <div className="pt-2 mt-1 border-t border-white/[0.04] flex items-center justify-between text-[10px] font-mono">
                    <span className="text-white/40">Persistence Engine</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      {isSupabaseConfigured ? 'Supabase Cloud' : 'Local Storage'}
                    </span>
                  </div>
                </div>

                {/* Authenticated Session Summary */}
                <div className="space-y-1.5">
                  <div className="px-2 py-1 text-[10px] font-mono text-white/40 uppercase tracking-wider">
                    Authenticated Session
                  </div>
                  <div className="px-2.5 py-2 rounded-lg bg-[#8B5CF6]/10 border border-[#8B5CF6]/20 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {currentUser?.name}
                      </div>
                      <div className="text-[10px] text-white/50 truncate">
                        {currentUser?.email}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#8B5CF6]/20 text-[#C4B5FD] shrink-0 uppercase">
                      {role === 'admin' ? 'Founder' : role === 'team' ? 'Staff' : 'Client'}
                    </span>
                  </div>
                </div>

                {role === 'admin' && (
                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between px-2 text-[10px] font-mono">
                    <button
                      onClick={() => {
                        resetToDefaults();
                        setDemoDropdownOpen(false);
                      }}
                      className="text-white/40 hover:text-white flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Local Cache</span>
                    </button>

                    <button
                      onClick={() => {
                        exportDatabaseJSON();
                        setDemoDropdownOpen(false);
                      }}
                      className="text-[#C4B5FD] hover:underline flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Backup JSON</span>
                    </button>
                  </div>
                )}

                <div className="pt-2 border-t border-white/[0.06] space-y-1">
                  <a
                    href={getMainSiteUrl('/')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/[0.04] flex items-center justify-between font-medium text-xs transition-colors"
                  >
                    <span>Main Website</span>
                    <ExternalLink className="w-3 h-3 text-white/40" />
                  </a>

                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-red-400 hover:bg-red-500/10 flex items-center gap-2 font-medium text-xs transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex overflow-hidden relative">
        {role !== 'client' && mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-20 bg-black/70 backdrop-blur-sm lg:hidden transition-opacity"
            aria-hidden="true"
          />
        )}

        {/* Admin Sidebar */}
        {role !== 'client' && (
          <aside
            className={`fixed inset-y-0 left-0 z-30 bg-[#0B0A14] border-r border-white/[0.08] flex flex-col justify-between shadow-2xl lg:shadow-none lg:static transition-transform duration-300 ${
              mobileMenuOpen ? 'translate-x-0 w-[82vw] max-w-[288px]' : '-translate-x-full lg:translate-x-0'
            } ${isCollapsed ? 'lg:w-[72px]' : 'lg:w-64'}`}
          >
            {/* Mobile Drawer Header */}
            <div className="lg:hidden h-14 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
              <OptenaryLogo size="sm" tone="light" />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-white/[0.05] text-white/80 hover:text-white"
                aria-label="Close Menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-4 overflow-y-auto flex-1">
              {adminNavGroups.map((group) => (
                <div key={group.title} className="space-y-1">
                  {!isCollapsed && (
                    <div className="px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-white/35">
                      {group.title}
                    </div>
                  )}

                  {group.items.map((item) => {
                    const isActive = location.pathname === item.href;
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.href}
                        to={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        title={isCollapsed ? item.label : undefined}
                        className={`flex items-center gap-3 px-3 py-2.5 lg:py-2 rounded-xl text-xs font-semibold transition-all group relative ${
                          isActive
                            ? 'bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white shadow-[0_6px_20px_rgba(139,92,246,0.3)] font-bold'
                            : 'text-white/70 hover:text-white hover:bg-white/[0.04]'
                        } ${isCollapsed ? 'justify-center px-0' : ''}`}
                      >
                        <Icon className="w-4 h-4 flex-none" />
                        {!isCollapsed && <span className="flex-1 truncate">{item.label}</span>}
                        {!isCollapsed && typeof item.badge === 'number' && item.badge > 0 && (
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                              isActive ? 'bg-black/25 text-white' : 'bg-white/[0.08] text-white/60'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Sidebar Footer: Admin Client Preview */}
            <div className="p-3 border-t border-white/[0.08] bg-black/20 space-y-2">
              {!isCollapsed ? (
                <>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-white/30 px-1">
                    Preview Client Portal
                  </div>
                  <div className="relative">
                    <button
                      onClick={() => setClientDropdownOpen(!clientDropdownOpen)}
                      className="w-full flex items-center justify-between p-2 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs font-medium text-white hover:bg-white/[0.06]"
                    >
                      <div className="truncate text-left">
                        <span className="block truncate font-bold text-[11px]">
                          {currentClient?.company || 'No client'}
                        </span>
                        <span className="text-[9px] text-white/40 block truncate">
                          {currentClient?.name || 'Select account'}
                        </span>
                      </div>
                      <ChevronDown className="w-3 h-3 text-white/40 flex-none" />
                    </button>

                    {clientDropdownOpen && (
                      <div className="absolute bottom-full left-0 right-0 mb-1 bg-[#141122] border border-white/[0.12] rounded-xl p-1 shadow-2xl z-50 max-h-48 overflow-y-auto">
                        {clients.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => {
                              setCurrentClientId(c.id);
                              setClientDropdownOpen(false);
                            }}
                            className={`w-full text-left p-2 rounded-lg text-xs truncate ${
                              c.id === currentClientId
                                ? 'bg-[#8B5CF6] text-white font-bold'
                                : 'text-white/80 hover:bg-white/[0.05]'
                            }`}
                          >
                            {c.company} ({c.name})
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    to="/portal"
                    className="w-full py-1.5 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <span>Open Client Portal</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </>
              ) : (
                <Link
                  to="/portal"
                  className="w-full py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-white flex items-center justify-center transition-colors"
                  title="Open Client Portal"
                >
                  <ExternalLink className="w-4 h-4 text-[#C4B5FD]" />
                </Link>
              )}

              <button
                onClick={toggleSidebar}
                className="hidden lg:flex w-full items-center justify-center py-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/[0.04] transition-colors text-xs font-mono"
                title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            </div>
          </aside>
        )}

        {/* Content Pane */}
        <main className="flex-1 min-w-0 w-full overflow-y-auto overflow-x-hidden p-3.5 sm:p-6 lg:p-8 pb-24 lg:pb-8 space-y-5 sm:space-y-6">
          {(title || actions) && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-4 border-b border-white/[0.06]">
              <div className="min-w-0">
                {title && <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-tight">{title}</h1>}
                {subtitle && <p className="text-xs sm:text-sm text-white/50 mt-1 leading-relaxed">{subtitle}</p>}
              </div>
              {actions && <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">{actions}</div>}
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (Admin & Staff) */}
      {role !== 'client' && (
        <nav
          aria-label="Mobile quick navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0B0A14]/95 backdrop-blur-xl border-t border-white/[0.1] px-2 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 shadow-[0_-10px_30px_rgba(0,0,0,0.45)]"
        >
          {[
            { label: 'Home', href: '/admin', icon: LayoutDashboard },
            { label: 'Clients', href: '/admin/clients', icon: Building2 },
            { label: 'Maint.', href: '/admin/maintenance', icon: CalendarClock },
            { label: 'Invoices', href: '/admin/invoices', icon: CreditCard },
          ].map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-medium transition-colors ${
                  active ? 'bg-[#8B5CF6]/20 text-[#C4B5FD] font-bold' : 'text-white/55 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[10px] font-medium transition-colors ${
              mobileMenuOpen ? 'bg-[#8B5CF6]/20 text-[#C4B5FD] font-bold' : 'text-white/55 hover:text-white'
            }`}
          >
            <Menu className="w-4 h-4" />
            <span>More</span>
          </button>
        </nav>
      )}

      {/* Global Search Modal */}
      {searchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4">
          <div className="w-full max-w-2xl bg-[#110F1C] border border-white/[0.15] rounded-2xl shadow-2xl overflow-hidden flex flex-col text-xs">
            <div className="p-4 border-b border-white/[0.08] flex items-center gap-3">
              <Search className="w-4 h-4 text-[#C4B5FD]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, clients, leads, invoices, tasks..."
                className="w-full bg-transparent text-white placeholder-white/40 text-sm focus:outline-none"
              />
              <button
                onClick={() => setSearchModalOpen(false)}
                className="p-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white/60 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-96 overflow-y-auto space-y-4">
              {!searchQuery.trim() ? (
                <div className="text-center py-8 space-y-2 text-white/40 font-mono text-[11px]">
                  <div>Search across every module in Optenary Operations.</div>
                </div>
              ) : (
                searchResults && (
                  <>
                    {searchResults.clients.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-mono text-white/40 uppercase tracking-wider flex items-center gap-1.5">
                          <Building2 className="w-3 h-3 text-[#C4B5FD]" />
                          <span>Clients ({searchResults.clients.length})</span>
                        </div>
                        {searchResults.clients.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => {
                              navigate('/admin/clients');
                              setSearchModalOpen(false);
                            }}
                            className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-[#8B5CF6]/40 cursor-pointer flex items-center justify-between"
                          >
                            <div>
                              <div className="font-semibold text-white">{c.company}</div>
                              <div className="text-[10px] text-white/40">
                                {c.name} • {c.email}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-emerald-400">{c.totalValue}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {role === 'admin' && searchResults.invoices.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-mono text-white/40 uppercase tracking-wider flex items-center gap-1.5">
                          <CreditCard className="w-3 h-3 text-[#C4B5FD]" />
                          <span>Invoices ({searchResults.invoices.length})</span>
                        </div>
                        {searchResults.invoices.map((inv) => (
                          <div
                            key={inv.id}
                            onClick={() => {
                              navigate('/admin/invoices');
                              setSearchModalOpen(false);
                            }}
                            className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-[#8B5CF6]/40 cursor-pointer flex items-center justify-between"
                          >
                            <div>
                              <div className="font-semibold text-white">
                                {inv.invoiceNumber} — {inv.title}
                              </div>
                              <div className="text-[10px] text-white/40">
                                {inv.companyName} • Due {inv.dueDate}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-[#C4B5FD]">
                              {formatMoney(inv.totalAmount, inv.currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {searchResults.projects.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-mono text-white/40 uppercase tracking-wider flex items-center gap-1.5">
                          <FolderKanban className="w-3 h-3 text-[#C4B5FD]" />
                          <span>Projects ({searchResults.projects.length})</span>
                        </div>
                        {searchResults.projects.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => {
                              navigate('/admin/projects');
                              setSearchModalOpen(false);
                            }}
                            className="p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06] hover:border-[#8B5CF6]/40 cursor-pointer flex items-center justify-between"
                          >
                            <div>
                              <div className="font-semibold text-white">{p.title}</div>
                              <div className="text-[10px] text-white/40">
                                {p.companyName} • {p.service}
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-[#C4B5FD]">{p.progress}%</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )
              )}
            </div>
          </div>
        </div>
      )}

      <AIAssistantModal isOpen={aiModalOpen} onClose={() => setAiModalOpen(false)} />
    </div>
  );
}
