import { removeAndInsertBlocks, createBlockSpecFromStronglyTypedTiptapNode, defaultProps, getBlockInfo, getBlockInfoFromSelection, getNearestBlockPos, nodeToBlock, updateBlockCommand } from "@blocknote/core";
import { createReactBlockSpec } from "@blocknote/react";
import { Menu } from "@mantine/core";
import { Node } from "@tiptap/core";
import { Plugin, PluginKey } from "prosemirror-state";
import { Decoration, DecorationSet } from "prosemirror-view";
import { Question, TDocument } from "../../../services/documentApi";
import { FormEventHandler, useEffect, useRef, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import { ArrowUpRight, Check, ChevronDown, ChevronRight, FileText, Loader2, MessageCircleQuestion, Plus, X } from "lucide-react";
import { useNavigate } from "react-router";
import { DocumentEditor } from "../documentEditor";

// import "./styles.css";

export const createCementKey = new PluginKey("createCementKey");


export const cementSpec = (docEditor: DocumentEditor) => createReactBlockSpec(
  {
    type: "cement",
    propSchema: {
      textAlignment: defaultProps.textAlignment,
      textColor: defaultProps.textColor,
      question: {
        default: "",
      },

      questionId: {
        default: ""
      },
      show: {
        default: false
      },
      documentId: {
        default: "",
      }
    },
    content: "none",
    isSelectable: false
  },
  {
    render: (props) => {
      const [fwdDocs, setFwdDocs] = useState<TDocument[]>([]);
      const [fetchedDocs, setFetchedDocs] = useState(false);
      const [creatingDoc, setCreatingDoc] = useState(false);
      const [question, setQuestion] = useState<Question | null>(null);

      const navigator = useNavigate();

      useEffect(() => {
        const fetchQuestionAndAnswer = async () => {
          const question = await docEditor.documentApi.getQuestion(props.block.props.questionId);
          setQuestion(question);
          if (!question?.activeFwdDocumentId) return;
          const activeDoc = await docEditor.documentApi.getDocument(question.activeFwdDocumentId);

          if (!activeDoc?.resultId) return;
          const resultContent = (await docEditor.documentApi.getDocumentResult(activeDoc.resultId))?.content || "[]";
          const resultBlocks = props.editor.insertBlocks(docEditor.convertBlocksToNonEditableVersion(JSON.parse(resultContent)) as any, props.block.id, 'after');
          docEditor.addExcludedBlocksId(...resultBlocks.map(x => x.id))
        }
        fetchQuestionAndAnswer()
      }, [])

      const toggleCement = () => {
        const show = props.block.props.show;
        props.editor.updateBlock(props.block.id, { props: { show: !show } } as any);
      }

      const fetchFwdDocs = async () => {
        if (fetchedDocs) return;
        const docs = await docEditor.documentApi.getQuestionDocuments(props.block.props.questionId);
        setFwdDocs(docs);
        setFetchedDocs(true);
      };

      const openDocument = (documentId: string) => {
        const document = fwdDocs.find(x => x.id === documentId);
        if (!document) return;

        navigator(`/editor/${document.id}`);
      }

      const activateDocument = async (documentId: string) => {
        const document = fwdDocs.find(x => x.id === documentId);
        if (!document) return;

        await docEditor.documentApi.setQuestionActiveDocument(props.block.props.questionId, document);
        setQuestion((current) => current ? { ...current, activeFwdDocumentId: document.id } : current);
      }

      const createNewFwdDoc: FormEventHandler<HTMLFormElement> = async (event) => {
        try {
          event.preventDefault();
          setCreatingDoc(true);
          const form = event.target as HTMLFormElement;
          const formData = new FormData(form);
          const name = formData.get("docName")?.toString().trim() || "Untitled";
          const currentDoc = await docEditor.document;
          const doc = await docEditor.documentApi.createNewDoc(
            name,
            props.block.props.questionId,
            (currentDoc)?.parentQuestionIds || []
          );
          setFwdDocs([doc, ...fwdDocs]);
          setFetchedDocs(true);
          if (!question?.activeFwdDocumentId) {
            await docEditor.documentApi.setQuestionActiveDocument(props.block.props.questionId, doc);
            setQuestion(question => ({...question!, activeFwdDocumentId: doc.id }))
          }
          form.reset();
        } catch (err) {
          throw err
        } finally {
          setCreatingDoc(false);
        }
      }

      const questionText = props.block.props.question || "Untitled question";

      return (
        <div className={"cement relative py-1"}>
          <div>
            {
              props.block.props.show ?
                <div className="flex items-center gap-1.5 z-20">
                  <Menu withinPortal={false} onOpen={fetchFwdDocs}>
                    <Menu.Target>
                      <button
                        type="button"
                        contentEditable={false}
                        title={questionText}
                        className="group inline-flex max-w-full items-center gap-2 rounded-xl border border-[#1a4b53]/15 bg-[#1a4b53]/5 px-3 py-1.5 text-left text-[13px] font-semibold text-[#1a4b53] transition-colors hover:border-[#1a4b53]/30 hover:bg-[#1a4b53]/10"
                      >
                        <MessageCircleQuestion className="h-4 w-4 shrink-0" />
                        <span className="truncate">{questionText}</span>
                        <ChevronDown className="h-4 w-4 shrink-0 text-[#1a4b53]/60" />
                      </button>
                    </Menu.Target>
                    <Menu.Dropdown
                      style={{
                        width: 340,
                        maxWidth: "calc(100vw - 2rem)",
                        padding: 0,
                        borderRadius: 16,
                        border: "1px solid #e2e8f0",
                        boxShadow: "0 20px 45px rgba(15, 23, 42, 0.12)",
                        overflow: "hidden",
                        background: "white",
                      }}
                    >
                      <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2">
                        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                          <FileText className="h-3.5 w-3.5" />
                          Question documents
                        </div>
                      </div>

                      <form className="flex items-center gap-2 border-b border-slate-100 px-3 py-2.5" onSubmit={createNewFwdDoc}>
                        <input
                          name="docName"
                          placeholder="New document name"
                          required
                          className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1a4b53] focus:outline-none focus:ring-2 focus:ring-[#1a4b53]/15"
                        />
                        <button
                          type="submit"
                          disabled={creatingDoc}
                          title="Create document"
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1a4b53] text-white transition-colors hover:bg-[#15393f] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {creatingDoc ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                        </button>
                      </form>

                      <div className="max-h-64 overflow-y-auto p-1.5">
                        {
                          fetchedDocs ? (
                            fwdDocs.length === 0 ? (
                              <div className="px-3 py-6 text-center">
                                <p className="text-sm font-medium text-slate-700">No documents yet</p>
                                <p className="mt-1 text-xs text-slate-400">Create one above to start working on this question.</p>
                              </div>
                            ) : (
                              fwdDocs.map((doc) => {
                                const isActive = question?.activeFwdDocumentId === doc.id;
                                return (
                                  <div
                                    key={doc.id}
                                    className="group flex items-center gap-2 rounded-xl px-2 py-2 transition-colors hover:bg-slate-50"
                                  >
                                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isActive ? "bg-[#1a4b53] text-white" : "bg-[#1a4b53]/5 text-[#1a4b53]"}`}>
                                      <FileText className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="truncate text-sm font-medium text-slate-800" title={doc.name}>
                                        {doc.name}
                                      </div>
                                      {isActive && (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1a4b53]">
                                          <Check className="h-3 w-3" />
                                          Active
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                      {!isActive && (
                                        <button
                                          type="button"
                                          onClick={() => activateDocument(doc.id)}
                                          title="Set as active document"
                                          className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-emerald-50 hover:text-emerald-700"
                                        >
                                          Activate
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => openDocument(doc.id)}
                                        title="Open document"
                                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800"
                                      >
                                        <ArrowUpRight className="h-4 w-4" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )
                          ) : (
                            <div className="flex justify-center py-6">
                              <Loader2 className="h-6 w-6 animate-spin text-slate-300" />
                            </div>
                          )
                        }
                      </div>
                    </Menu.Dropdown>
                  </Menu>

                  <button
                    type="button"
                    onClick={toggleCement}
                    title="Hide question"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                :
                <button
                  type="button"
                  onClick={toggleCement}
                  title={questionText}
                  className="group inline-flex max-w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-left text-[13px] font-medium text-slate-500 transition-colors hover:border-[#1a4b53]/25 hover:bg-[#1a4b53]/5 hover:text-[#1a4b53]"
                >
                  <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  <MessageCircleQuestion className="h-4 w-4 shrink-0" />
                  <span className="truncate">{questionText}</span>
                </button>
            }
          </div>
          {/* 
          <div>
            <div className={"inline-content"} ref={props.contentRef} />
          </div> */}

        </div >
      );
    },
  },
);

function NewQuestionPrompt({
  onSubmit,
  onCancel,
}: {
  onSubmit: (content: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [value, setValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = value.trim();
    if (!content || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(content);
    } catch (err) {
      console.error("error creating question", err);
      setError("Could not create the question. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="my-2 w-full max-w-xl" contentEditable={false}>
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#1a4b53]/15 bg-white p-3 shadow-lg shadow-slate-900/5"
      >
        <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a4b53]">
          <MessageCircleQuestion className="h-4 w-4" />
          New question
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                onCancel();
              }
            }}
            placeholder="What do you want to find out?"
            className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1a4b53] focus:outline-none focus:ring-2 focus:ring-[#1a4b53]/15"
          />
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!value.trim() || submitting}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1a4b53] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#15393f] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Add
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
      </form>
    </div>
  );
}


declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    cementRules: {
      /**
       * Toggle a cement
       * @example editor.commands.toggleCement()
       */
      toggleCement: () => ReturnType
    }
  }
}

export const cementPlugin = new Plugin({
  state: {
    init() { return true },
    apply(tr, value) {
      if (tr.getMeta(cementPlugin)) {
        return !value;
      }
      return value
    }
  }
})

const specklePlugin: (docEditor: DocumentEditor) => Plugin<DecorationSet> = (docEditor: DocumentEditor) => {
  const plugin: Plugin<DecorationSet> = new Plugin({
    state: {
      init(_, { doc }) {
        return DecorationSet.create(doc, []);
      },
      apply(tr, value, __, newState) {
        let documentId: string;
        if (!(documentId = tr.getMeta(createCementKey))) return value;

        if (documentId === "end") return DecorationSet.create(newState.doc, []);

        let root: ReturnType<typeof createRoot> | undefined;

        return DecorationSet.create(newState.doc, [
          Decoration.widget(tr.selection.anchor, (view, getPos) => {
            const container = document.createElement("div");
            root = createRoot(container);

            const cancel = () => {
              const tr = view.state.tr;
              tr.setMeta(createCementKey, "end");
              view.dispatch(tr);
            };

            const submitQuestion = async (content: string) => {
              const x = await docEditor.documentApi.addQuestion(documentId, {
                content,
                activeFwdDocumentId: "",
                activeFwdDocumentResultId: "",
                documentId
              });
              if (!x) throw new Error("Question was not created");

              const pos = getPos();
              if (pos === undefined) return;

              const blockInfo = getBlockInfo(getNearestBlockPos(view.state.doc, pos));
              const block = nodeToBlock(blockInfo.bnBlock.node, view.state.doc.type.schema);
              const tr = view.state.tr;
              tr.setMeta(createCementKey, "end");
              removeAndInsertBlocks(tr, [block.id], [
                {
                  type: "cement",
                  props: {
                    "questionId": x.id,
                    "show": true,
                    "question": x.content
                  } as any
                }
              ]);
              view.dispatch(tr);
            };

            root.render(<NewQuestionPrompt onSubmit={submitQuestion} onCancel={cancel} />);
            return container;
          },
            {
              side: 0,
              destroy() {
                // Delay unmounting so React finishes handling the event that
                // triggered the widget removal before tearing down the root.
                const mountedRoot = root;
                root = undefined;
                if (mountedRoot) queueMicrotask(() => mountedRoot.unmount());
              },
              stopEvent(_) {
                return true;
              },
            })
        ])

      }
    },
    props: {
      decorations(state) { return plugin.getState(state) }
    }
  })

  return plugin;
}



export const CementRulesSpec = (docEditor: DocumentEditor) => createBlockSpecFromStronglyTypedTiptapNode(
  Node.create({
    name: "cementRules",
    content: "",
    addCommands() {
      return {
        toggleCement: () => ({ editor }) => {
          const blockInfo = getBlockInfoFromSelection(editor.state);
          if (
            !blockInfo.isBlockContainer ||
            blockInfo.blockContent.node.type.spec.content !== "inline*"
            || blockInfo.blockNoteType !== "cement"
          ) {
            return true;
          }
          const attrs = blockInfo.blockContent.node.attrs;

          return this.editor.commands.command(
            updateBlockCommand(blockInfo.bnBlock.beforePos, {
              props: {
                show: !attrs.show
              } as any
            }),
          );
        }
      }
    },
    addKeyboardShortcuts() {
      return {
        'Ctrl-y': () => {
          try {
            return this.editor.commands.toggleCement();
          } catch (_) {
            return true
          }
        },
      }
    },
    addProseMirrorPlugins() {
      return [cementPlugin, specklePlugin(docEditor)]
    }
  }),
  {}
)
