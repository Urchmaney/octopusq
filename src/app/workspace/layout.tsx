import { useEffect, useState, type RefObject } from "react";
import { Outlet, useFetcher, useLoaderData, useLocation, useNavigate, useParams } from "react-router";
import {
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Settings,
  X,
  type LucideIcon,
} from "lucide-react";
import { useClickOutside, useFetcherSumbit, type WorkspaceContext } from "../../hooks";
import { Input } from "../../components";
import { ActiveDocumentContext } from "../../contexts/activeDocumentContext";
import type { Question } from "../../services/documentApi";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/dialog/Dialog";
import { cn } from "../../utils";

type User = { email: string; fullName: string };

type NavLink = {
  label: string;
  icon: LucideIcon;
  requiresWorkspace: boolean;
  path: (workspaceId: string) => string;
  isActive: (pathname: string) => boolean;
};

const navLinks: NavLink[] = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    requiresWorkspace: false,
    path: () => "/dashboard",
    isActive: (pathname) => pathname === "/" || pathname.startsWith("/dashboard"),
  },
  {
    label: "Projects",
    icon: FolderKanban,
    requiresWorkspace: true,
    path: (workspaceId) => `/projects/${workspaceId}`,
    isActive: (pathname) => pathname.startsWith("/projects/"),
  },
  {
    label: "My Tasks",
    icon: ListChecks,
    requiresWorkspace: true,
    path: (workspaceId) => `/workspaces/${workspaceId}/tasks`,
    isActive: (pathname) => pathname.includes("/tasks"),
  },
  {
    label: "Settings",
    icon: Settings,
    requiresWorkspace: true,
    path: (workspaceId) => `/workspaces/${workspaceId}/settings`,
    isActive: (pathname) => pathname.includes("/settings"),
  },
];

const getUserName = (user?: User) => user?.fullName?.trim() || user?.email?.split("@")[0] || "Account";

const getInitials = (user?: User) => {
  const source = user?.fullName?.trim() || user?.email || "U";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
};

export const WorkspaceLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, workspaces } = useLoaderData() as { user: User; workspaces: Question[] };
  const { workspaceId } = useParams();
  const { fetcher, busy, data, errors } = useFetcherSumbit();
  const logoutFetcher = useFetcher();

  const [activeWorkspace, setActiveWorkspace] = useState<Question | undefined>(
    () => workspaces.find((x) => x.id === workspaceId) || workspaces[0],
  );
  const [createWorkspace, setCreateWorkspace] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [activeDocument, setActiveDocument] = useState<{ id: string; name: string } | null>(null);

  const userMenuRef = useClickOutside(() => setUserMenuOpen(false));

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const matched = workspaceId
      ? workspaces.find((workspace) => workspace.id === workspaceId)
      : workspaces.find((workspace) => workspace.id === activeWorkspace?.id) || workspaces[0];
    if (matched && matched.id !== activeWorkspace?.id) setActiveWorkspace(matched);
  }, [workspaceId, workspaces]);

  useEffect(() => {
    if (!data) return;
    const created = data as { id: string; name: string };
    setCreateWorkspace(false);
    setWorkspaceName("");
    setActiveWorkspace({ id: created.id, content: created.name } as Question);
    navigate(`/projects/${created.id}`, { replace: true });
  }, [data]);

  const openProject = (workspace: Question) => {
    setActiveWorkspace(workspace);
    navigate(`/projects/${workspace.id}`);
  };

  const setActiveWorkspaceFromId = (id: string) => {
    const workspace = workspaces.find((x) => x.id === id);
    if (workspace) setActiveWorkspace(workspace);
  };

  const openCreateWorkspace = () => {
    setWorkspaceName("");
    setCreateWorkspace(true);
  };

  const activeDocumentName = activeDocument?.name || "";
  const activeWorkspaceId = activeWorkspace?.id || "";

  return (
    <ActiveDocumentContext.Provider
      value={{
        activeDocument: activeDocument?.id || "",
        setActiveDocument: (docId: string) =>
          setActiveDocument((current) => ({ id: docId, name: current?.name || "" })),
        activeDocumentName,
        setActiveDocumentName: (name: string) =>
          setActiveDocument((current) => ({ id: current?.id || "", name })),
      }}
    >
      <div className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900">
        {mobileOpen && (
          <div
            className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
        )}

        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-40 flex w-72 flex-col bg-[#0b2a2f] text-slate-100 shadow-2xl transition-transform duration-300 ease-out lg:static lg:z-auto lg:translate-x-0 lg:shadow-none",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/10">
                <img src="/breqq.svg" alt="" className="h-5 w-5" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-semibold tracking-tight text-white">Octopus Q</div>
                <div className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Workspace</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5">
            <div className="px-3 pb-2 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              Menu
            </div>
            {navLinks.map((item) => {
              const Icon = item.icon;
              const disabled = item.requiresWorkspace && !activeWorkspaceId;
              const active = item.isActive(location.pathname);

              return (
                <button
                  key={item.label}
                  type="button"
                  disabled={disabled}
                  title={disabled ? "Create a workspace first" : undefined}
                  onClick={() => navigate(item.path(activeWorkspaceId))}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                    active
                      ? "bg-white font-semibold text-[#0b2a2f] shadow-sm"
                      : "text-slate-300 hover:bg-white/5 hover:text-white",
                    disabled && "cursor-not-allowed opacity-40 hover:bg-transparent hover:text-slate-300",
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-white/10 p-4">
            <WorkspaceSwitcher
              workspaces={workspaces}
              activeWorkspace={activeWorkspace}
              onSelect={openProject}
              onCreate={openCreateWorkspace}
            />
          </div>
        </aside>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="flex min-w-0 items-center gap-2 text-sm">
                <span className="truncate font-semibold text-slate-900">
                  {activeWorkspace?.content || "Octopus Q"}
                </span>
                {activeDocumentName && (
                  <>
                    <span className="text-slate-300">/</span>
                    <button
                      type="button"
                      onClick={() => activeDocument?.id && navigate(`/editor/${activeDocument.id}`)}
                      className="flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate">{activeDocumentName}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3">
              <button
                type="button"
                className="relative rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-white" />
              </button>

              <div className="h-6 w-px bg-slate-200" />

              <div className="relative" ref={userMenuRef as RefObject<HTMLDivElement>}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-slate-100"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a4b53] text-xs font-semibold text-white">
                    {getInitials(user)}
                  </span>
                  <span className="hidden max-w-32 truncate text-sm font-medium text-slate-700 sm:block">
                    {getUserName(user)}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 text-slate-400 transition-transform",
                      userMenuOpen && "rotate-180",
                    )}
                  />
                </button>

                {userMenuOpen && (
                  <div
                    className="absolute right-0 top-full z-50 mt-2 w-64 origin-top-right rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/10"
                    role="menu"
                  >
                    <div className="border-b border-slate-100 px-3 py-2.5">
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {user?.fullName || getUserName(user)}
                      </div>
                      <div className="truncate text-xs text-slate-500">{user?.email}</div>
                    </div>
                    <logoutFetcher.Form method="post" action="/actions">
                      <input type="hidden" name="action_type" value="logout" />
                      <button
                        type="submit"
                        disabled={logoutFetcher.state !== "idle"}
                        className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-60"
                        role="menuitem"
                      >
                        {logoutFetcher.state !== "idle" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <LogOut className="h-4 w-4" />
                        )}
                        Sign out
                      </button>
                    </logoutFetcher.Form>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto bg-slate-50">
            <Outlet
              context={
                {
                  activeWorkspace: activeWorkspaceId,
                  setActiveWorkspace: setActiveWorkspaceFromId,
                  allWorkspaces: workspaces,
                } satisfies WorkspaceContext
              }
            />
          </main>
        </div>

        <Dialog
          open={createWorkspace}
          onOpenChange={(open) => {
            setCreateWorkspace(open);
            if (!open) setWorkspaceName("");
          }}
        >
          <DialogContent className="max-w-md gap-5 border-slate-200 bg-white p-6 sm:rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-slate-900">Create workspace</DialogTitle>
              <DialogDescription className="text-sm text-slate-500">
                Group related documents under a single guiding question.
              </DialogDescription>
            </DialogHeader>

            {errors && errors.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                <ul className="list-disc space-y-1 pl-4">
                  {errors.map((error, index) => (
                    <li key={`create_workspace_error_${index}`}>{error}</li>
                  ))}
                </ul>
              </div>
            )}

            <fetcher.Form className="space-y-4" method="post" action="/actions">
              <input type="hidden" name="action_type" value="create_workspace" />
              <div className="space-y-1.5">
                <label htmlFor="workspace_name" className="text-sm font-medium text-slate-700">
                  Workspace question
                </label>
                <Input
                  id="workspace_name"
                  name="workspace_name"
                  value={workspaceName}
                  onChange={(event) => setWorkspaceName(event.target.value)}
                  placeholder="What are you trying to understand?"
                  required
                  autoFocus
                  className="h-11 rounded-xl border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1a4b53] focus-visible:ring-[#1a4b53]/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCreateWorkspace(false)}
                  className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1a4b53] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#15393f] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                  {busy ? "Creating..." : "Create workspace"}
                </button>
              </div>
            </fetcher.Form>
          </DialogContent>
        </Dialog>
      </div>
    </ActiveDocumentContext.Provider>
  );
};

function WorkspaceSwitcher({
  workspaces,
  activeWorkspace,
  onSelect,
  onCreate,
}: {
  workspaces: Question[];
  activeWorkspace: Question | undefined;
  onSelect: (workspace: Question) => void;
  onCreate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useClickOutside(() => setOpen(false));

  const choose = (workspace: Question) => {
    onSelect(workspace);
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef as RefObject<HTMLDivElement>}>
      <div className="mb-2 px-1 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
        Active workspace
      </div>

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-left text-sm text-white transition-colors hover:bg-white/10"
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-amber-400" />
          <span className="truncate">
            {activeWorkspace?.content || "No workspace yet"}
          </span>
        </span>
        {open ? (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
        ) : (
          <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
        )}
      </button>

      {open && (
        <div
          className="absolute bottom-full left-0 z-50 mb-2 w-full min-w-64 rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-700 shadow-xl shadow-slate-900/10"
          role="menu"
        >
          <div className="px-3 pb-1.5 pt-1 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
            Workspaces {workspaces.length > 0 && <span className="ml-1">· {workspaces.length}</span>}
          </div>
          <div className="max-h-56 space-y-0.5 overflow-y-auto">
            {workspaces.length === 0 && (
              <div className="px-3 py-2 text-sm text-slate-500">No workspaces yet.</div>
            )}
            {workspaces.map((workspace) => {
              const active = workspace.id === activeWorkspace?.id;
              return (
                <button
                  key={workspace.id}
                  type="button"
                  role="menuitem"
                  onClick={() => choose(workspace)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors",
                    active
                      ? "bg-slate-100 font-semibold text-slate-900"
                      : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                  )}
                >
                  <span className="truncate">{workspace.content}</span>
                  {active && <Check className="h-4 w-4 shrink-0 text-[#1a4b53]" />}
                </button>
              );
            })}
          </div>
          <div className="mt-1 border-t border-slate-100 pt-1">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onCreate();
              }}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#1a4b53] transition-colors hover:bg-[#1a4b53]/5"
            >
              <Plus className="h-4 w-4" />
              New workspace
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

