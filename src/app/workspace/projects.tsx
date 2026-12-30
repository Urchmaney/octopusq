import { useEffect, useMemo, useRef, useState } from "react";
import { useLoaderData, useNavigate, useParams } from "react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  FileText,
  FolderKanban,
  FolderX,
  Loader2,
  Plus,
  Search,
  X,
} from "lucide-react";
import { firebaseDocumentAPI, Question, TDocument } from "../../services/documentApi";
import { useActiveDocument } from "../../contexts/activeDocumentContext";
import { Input } from "../../components";
import { useFetcherSumbit, useWorkspaceContext } from "../../hooks";
import { extractPreview } from "../../utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/dialog/Dialog";

export function Projects() {
  const data = useLoaderData() as { question: Question | null; documents: TDocument[] };
  const { setActiveDocument, setActiveDocumentName } = useActiveDocument();
  const { id } = useParams();
  const { setActiveWorkspace } = useWorkspaceContext();
  const { fetcher, errors, busy, data: fetcherData } = useFetcherSumbit();
  const navigate = useNavigate();

  const [fileName, setFileName] = useState("");
  const [query, setQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const handledFetcherData = useRef<unknown>(null);

  const question = data.question;
  const documents = useMemo(() => data.documents ?? [], [data.documents]);

  const openFile = (fileId: string, name: string) => {
    if (!fileId) return;
    setActiveDocument(fileId);
    setActiveDocumentName(name);
    navigate(`/editor/${fileId}`);
  };

  useEffect(() => {
    setActiveWorkspace(id || "");
  }, [id]);

  useEffect(() => {
    if (!fetcherData || busy || handledFetcherData.current === fetcherData) return;
    handledFetcherData.current = fetcherData;
    setFileName("");
    setShowCreateModal(false);
    if (question && !question.activeFwdDocumentId) {
      void firebaseDocumentAPI
        .setQuestionActiveDocument(question.id, fetcherData)
        .catch(() => undefined);
    }
  }, [fetcherData, busy, question]);

  const filteredDocuments = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return documents;
    return documents.filter((file) => file.name?.toLowerCase().includes(term));
  }, [documents, query]);

  const activeDocument = documents.find((file) => file.id === question?.activeFwdDocumentId);

  const openCreateModal = () => {
    setFileName("");
    setShowCreateModal(true);
  };

  const closeCreateModal = () => {
    setShowCreateModal(false);
    setFileName("");
  };

  if (!question) {
    return (
      <div className="mx-auto flex w-full max-w-6xl items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <FolderX className="h-7 w-7" />
          </div>
          <h1 className="mt-5 text-xl font-semibold text-slate-900">Project not found</h1>
          <p className="mx-auto mt-2 max-w-xs text-sm text-slate-500">
            This project may have been removed or you may not have access to it.
          </p>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a4b53]/40 focus-visible:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  const createDialog = (
    <Dialog open={showCreateModal} onOpenChange={(open) => !open && closeCreateModal()}>
      <DialogContent className="max-h-[90vh] max-w-md gap-5 overflow-y-auto border-slate-200 bg-white p-6 sm:rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-slate-900">New document</DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            Add a new document to this project.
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

        <fetcher.Form className="space-y-4" method="POST">
          <input type="hidden" name="question" value={question.id} />
          <div className="space-y-1.5">
            <label htmlFor="file_name" className="text-sm font-medium text-slate-700">
              Document name
            </label>
            <Input
              id="file_name"
              name="file_name"
              value={fileName}
              onChange={(event) => setFileName(event.target.value)}
              placeholder="e.g. Interview notes"
              required
              autoFocus
              className="h-11 rounded-xl border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus-visible:border-[#1a4b53] focus-visible:ring-[#1a4b53]/20"
            />
          </div>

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
              disabled={busy || !fileName.trim()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1a4b53] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#15393f] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {busy ? "Creating..." : "Create document"}
            </button>
          </div>
        </fetcher.Form>
      </DialogContent>
    </Dialog>
  );

  const isEmpty = documents.length === 0;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#1a4b53]">
            <FolderKanban className="h-3.5 w-3.5" />
            Project
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {question.content}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {isEmpty
              ? "No documents yet. Create one to start writing."
              : `${documents.length} ${documents.length === 1 ? "document" : "documents"} in this project${
                  activeDocument ? ` · Active: ${activeDocument.name}` : ""
                }.`}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1a4b53] px-4 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15393f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a4b53]/40 focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4" />
          New document
        </button>
      </section>

      {isEmpty ? (
        <section className="mt-8 rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1a4b53]/5 text-[#1a4b53] ring-1 ring-[#1a4b53]/10">
            <FileText className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-xl font-semibold text-slate-900">No documents yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Documents keep your notes, research, and drafts organized inside this project.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1a4b53] px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15393f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a4b53]/40 focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" />
            Create your first document
          </button>
        </section>
      ) : (
        <section className="mt-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-slate-400" />
              <h2 className="text-base font-semibold text-slate-900">Documents</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
                {filteredDocuments.length}
              </span>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search documents..."
                aria-label="Search documents"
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

          {filteredDocuments.length === 0 ? (
            <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
              <Search className="h-6 w-6 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-900">No documents match “{query}”</p>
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
              {filteredDocuments.map((file) => {
                const preview = extractPreview(file.content);
                const isActive = file.id === question.activeFwdDocumentId;
                return (
                  <button
                    key={file.id || file.name}
                    type="button"
                    onClick={() => openFile(file.id, file.name)}
                    className="group flex w-full flex-col rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1a4b53]/30 hover:shadow-lg hover:shadow-slate-900/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1a4b53]/40 focus-visible:ring-offset-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1a4b53]/5 text-[#1a4b53] transition-colors group-hover:bg-[#1a4b53] group-hover:text-white">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="flex items-center gap-2">
                        {isActive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#1a4b53]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1a4b53]">
                            Active
                          </span>
                        )}
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-300 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#1a4b53]" />
                      </div>
                    </div>

                    <h3 className="mt-4 truncate text-sm font-semibold text-slate-900" title={file.name}>
                      {file.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-slate-500">
                      {preview || "No content yet. Open to start writing."}
                    </p>

                    <div className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-400">
                      <FileText className="h-3.5 w-3.5" />
                      <span>{isActive ? "Current working document" : "Open document"}</span>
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
