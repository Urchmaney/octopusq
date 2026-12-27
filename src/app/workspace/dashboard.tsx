import { useEffect, useMemo, useState } from "react";
import { useLoaderData, useMatches, useNavigate } from "react-router";
import {
  ArrowUpRight,
  FileText,
  FolderOpen,
  Library,
  Loader2,
  PenLine,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import type { TDocument } from "../../services/documentApi";
import { useActiveDocument } from "../../contexts/activeDocumentContext";
import { useFetcherSumbit, useWorkspaceContext } from "../../hooks";
import { Input } from "../../components/input/Input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/dialog/Dialog";

type DashboardUser = { fullName: string; email: string };

function extractPreview(content: string): string {
  if (!content) return "";
  try {
    const blocks = JSON.parse(content);
    if (!Array.isArray(blocks)) return "";
    const parts: string[] = [];

    const visit = (block: unknown) => {
      if (!block || typeof block !== "object") return;
      const record = block as { content?: unknown; children?: unknown };
      if (typeof record.content === "string") {
        parts.push(record.content);
      } else if (Array.isArray(record.content)) {
        for (const inline of record.content) {
          if (
            inline &&
            typeof inline === "object" &&
            typeof (inline as { text?: unknown }).text === "string"
          ) {
            parts.push((inline as { text: string }).text);
          }
        }
      }
      if (Array.isArray(record.children)) {
        record.children.forEach(visit);
      }
    };

    blocks.forEach(visit);
    return parts.join(" ").replace(/\s+/g, " ").trim();
  } catch {
    return "";
  }
}

const getFirstName = (user?: DashboardUser) => {
  const source = user?.fullName?.trim() || user?.email?.split("@")[0] || "there";
  return source.split(/\s+/)[0];
};

export function Dashboard() {
  const data = useLoaderData() as { favorites: TDocument[] | null };
  const files = data.favorites;

  const matches = useMatches();
  const user = matches
    .map((match) => (match.data as { user?: DashboardUser } | undefined)?.user)
    .find(Boolean);

  const { setActiveDocument, setActiveDocumentName } = useActiveDocument();
  const { activeWorkspace, allWorkspaces: workspaces, setActiveWorkspace } = useWorkspaceContext();
  const navigate = useNavigate();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [fileName, setFileName] = useState("");
  const [selectedWorkspace, setSelectedWorkspace] = useState(
    activeWorkspace || workspaces[0]?.id || "__create_new__",
  );
  const [newWorkspaceQuestion, setNewWorkspaceQuestion] = useState("");
  const [query, setQuery] = useState("");

  const { fetcher, errors, busy, data: newData } = useFetcherSumbit();

  const openFile = (fileId: string, name: string) => {
    if (!fileId) return;
    setActiveDocument(fileId);
    setActiveDocumentName(name);
    navigate(`/editor/${fileId}`);
  };

  const openCreateModal = () => {
    setSelectedWorkspace(activeWorkspace || workspaces[0]?.id || "__create_new__");
    setFileName("");
    setNewWorkspaceQuestion("");
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setFileName("");
    setNewWorkspaceQuestion("");
  };

  useEffect(() => {
    if (newData && !busy) {
      setShowCreateModal(false);
      setFileName("");
      setNewWorkspaceQuestion("");
      if (newData.workspaceId) setActiveWorkspace(newData.workspaceId);
      if (newData.document?.id) openFile(newData.document.id, newData.document.name);
    }
  }, [newData, busy]);

  const filteredFiles = useMemo(() => {
    if (!files) return [];
    const term = query.trim().toLowerCase();
    if (!term) return files;
    return files.filter((file) => file.name?.toLowerCase().includes(term));
  }, [files, query]);

  const workspaceName = workspaces.find((workspace) => workspace.id === activeWorkspace)?.content;

  const createDialog = (
    <Dialog open={showCreateModal} onOpenChange={(open) => !open && closeCreateModal()}>
      <DialogContent className="max-h-[90vh] max-w-md gap-5 overflow-y-auto border-slate-200 bg-white p-6 sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-slate-900">Create file</DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            Start a new document inside one of your workspaces.
          </DialogDescription>
        </DialogHeader>

        {errors && errors.length > 0 && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            <ul className="list-disc space-y-1 pl-4">
              {errors.map((error, index) => (
                <li key={`create_file_error_${index}`}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        <fetcher.Form className="space-y-4" action="/dashboard" method="post">
          <div className="space-y-1.5">
            <label htmlFor="file_name" className="text-sm font-medium text-slate-700">
              File name
            </label>
            <Input
              id="file_name"
              name="file_name"
              value={fileName}
              onChange={(event) => setFileName(event.target.value)}
              placeholder="e.g. Market research summary"
              required
              autoFocus
              className="h-11 rounded-xl border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1a4b53] focus-visible:ring-[#1a4b53]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700">Workspace</label>
            <Select
              name="workspace_id"
              value={selectedWorkspace}
              onValueChange={(value) => setSelectedWorkspace(value)}
            >
              <SelectTrigger className="h-11 rounded-xl border-slate-200 bg-white text-slate-900 focus:border-[#1a4b53] focus:ring-2 focus:ring-[#1a4b53]/20">
                <SelectValue placeholder="Select workspace" />
              </SelectTrigger>
              <SelectContent className="z-[60] rounded-xl border-slate-200 bg-white text-slate-900">
                {workspaces.map((workspace) => (
                  <SelectItem key={workspace.id} value={workspace.id} className="rounded-lg">
                    {workspace.content}
                  </SelectItem>
                ))}
                <SelectItem value="__create_new__" className="rounded-lg font-medium text-[#1a4b53]">
                  + Create new workspace
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {selectedWorkspace === "__create_new__" && (
            <div className="space-y-1.5">
              <label htmlFor="workspace_name" className="text-sm font-medium text-slate-700">
                Workspace question
              </label>
              <Input
                id="workspace_name"
                name="workspace_name"
                value={newWorkspaceQuestion}
                onChange={(event) => setNewWorkspaceQuestion(event.target.value)}
                placeholder="What are you trying to understand?"
                required={selectedWorkspace === "__create_new__"}
                className="h-11 rounded-xl border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1a4b53] focus-visible:ring-[#1a4b53]/20"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeCreateModal}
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
              {busy ? "Creating..." : "Create file"}
            </button>
          </div>
        </fetcher.Form>
      </DialogContent>
    </Dialog>
  );

  if (!Array.isArray(files)) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center py-24 text-sm text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          Loading your library...
        </div>
      </div>
    );
  }

  const isEmptyLibrary = files.length === 0;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#1a4b53]">Overview</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Welcome back, {getFirstName(user)}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Pick up your favorite documents or start something new.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1a4b53] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15393f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a4b53]/40 focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" />
          New file
        </button>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <Star className="h-3.5 w-3.5 text-amber-500" />
            Favorite files
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">{files.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <FolderOpen className="h-3.5 w-3.5 text-[#1a4b53]" />
            Workspaces
          </div>
          <div className="mt-2 text-2xl font-semibold text-slate-900">{workspaces.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-violet-500" />
            Active workspace
          </div>
          <div className="mt-2 truncate text-sm font-semibold text-slate-900" title={workspaceName}>
            {workspaceName || "No workspace selected"}
          </div>
        </div>
      </section>

      {isEmptyLibrary ? (
        <section className="mt-8 rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1a4b53]/5 ring-1 ring-[#1a4b53]/10">
            <img src="/breqq.svg" alt="" className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-xl font-semibold text-slate-900">Your library is empty</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Create your first file inside a workspace. Great documents start with a clear question,
            and everything you write stays organized in one place.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1a4b53] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15393f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a4b53]/40 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
            Create your first file
          </button>

          <div className="mx-auto mt-10 grid max-w-3xl gap-3 text-left sm:grid-cols-3">
            {[
              {
                icon: FolderOpen,
                title: "Organize by workspace",
                description: "Keep related documents grouped under a single guiding question.",
              },
              {
                icon: Star,
                title: "Favorite key docs",
                description: "Pin the documents you return to most for instant access.",
              },
              {
                icon: PenLine,
                title: "Write with focus",
                description: "Use a clean editor built for structured thinking.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                <item.icon className="h-5 w-5 text-[#1a4b53]" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="mt-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Library className="h-5 w-5 text-slate-400" />
              <h2 className="text-base font-semibold text-slate-900">Favorite files</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                {filteredFiles.length}
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search files..."
                aria-label="Search favorite files"
                className="h-10 rounded-xl border-slate-200 bg-white pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1a4b53] focus-visible:ring-[#1a4b53]/20"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {filteredFiles.length === 0 ? (
            <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
              <Search className="h-6 w-6 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-900">No files match “{query}”</p>
              <p className="mt-1 text-sm text-slate-500">Try a different name or clear the search.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filteredFiles.map((file, index) => {
                const preview = extractPreview(file.content);
                return (
                  <button
                    key={file.id || index}
                    type="button"
                    onClick={() => openFile(file.id, file.name)}
                    className="group flex w-full flex-col rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1a4b53]/30 hover:shadow-lg hover:shadow-slate-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a4b53]/40 focus-visible:ring-offset-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1a4b53]/5 text-[#1a4b53] transition-colors group-hover:bg-[#1a4b53] group-hover:text-white">
                        <FileText className="h-5 w-5" />
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#1a4b53]" />
                    </div>

                    <h3 className="mt-4 truncate text-sm font-semibold text-slate-900" title={file.name}>
                      {file.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-slate-500">
                      {preview || "No content yet. Open to start writing."}
                    </p>

                    <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-400">
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span className="truncate">
                        {workspaceName || "Workspace"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {createDialog}
    </div>
  );
}
