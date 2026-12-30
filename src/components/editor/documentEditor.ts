import { Block, BlockNoteEditor, BlocksChanged, BlockSchemaFromSpecs, BlockSpecs, InlineContentSchema, PartialBlock, StyleSchema } from "@blocknote/core";
import { resultSchema, schema } from "./schema";
import { DocumentAPI, firebaseDocumentAPI, Question, TDocument, TDocumentResult } from "../../services/documentApi";

export class DocumentEditor {
  public documentApi: DocumentAPI = firebaseDocumentAPI;
  private _blocknoteEditor: BlockNoteEditor<any, any, any>;
  private _resultEditor: BlockNoteEditor<any, any, any>;
  private excludedBlocksId: Set<string> = new Set<string>();

  private _document: TDocument | null = null;
  private _documentResult: TDocumentResult | null = null;
  private _questionsCache: Record<string, Question | null> = Object.create(null);
  private _favoritesDocumentCache: { valid: boolean, ids: string[] } = { valid: false, ids: [] };
  private _pendingDocumentUpdate: { documentId: string; document: Block[] } | null = null;
  private _pendingResultUpdate: { documentResultId: string; document: Block[] } | null = null;
  private _documentUpdateTimer: ReturnType<typeof setTimeout> | undefined;
  private _resultUpdateTimer: ReturnType<typeof setTimeout> | undefined;
  private _changeDocumentRequest = 0;
  private _targetDocumentId = "";

  constructor(initialContent: PartialBlock[], private documentId: string, private documentResultId: string) {
    if (!Array.isArray(initialContent) || initialContent.length === 0) initialContent = [{ type: "paragraph", content: '' }];
    this._blocknoteEditor = BlockNoteEditor.create({ initialContent, schema: schema(this) });
    this._resultEditor = BlockNoteEditor.create({ schema: resultSchema, initialContent: [{ type: 'paragraph', content: '' }] });
  }

  handleDocumentChange(document: Block[]) {
    this.scheduleDocumentUpdate(document);
  }

  handleResultChange(document: Block[]) {
    this.scheduleResultUpdate(document);
  }

  sanitizedDocument(document: Block[]) {
    return document.filter(block => !this.excludedBlocksId.has(block.id))
  }

  private scheduleDocumentUpdate(document: Block[]) {
    if (!this.documentId) return;
    this._pendingDocumentUpdate = { documentId: this.documentId, document };
    if (this._documentUpdateTimer) clearTimeout(this._documentUpdateTimer);
    this._documentUpdateTimer = setTimeout(() => {
      void this.flushDocumentUpdate().catch((error) => console.error("Failed to save document", error));
    }, 1500);
  }

  private async flushDocumentUpdate() {
    if (this._documentUpdateTimer) {
      clearTimeout(this._documentUpdateTimer);
      this._documentUpdateTimer = undefined;
    }
    const pending = this._pendingDocumentUpdate;
    this._pendingDocumentUpdate = null;
    if (!pending) return;
    await this.documentApi.updateDocument(pending.documentId, {
      content: JSON.stringify(this.sanitizedDocument(pending.document)),
    });
  }

  private scheduleResultUpdate(document: Block[]) {
    if (!this.documentResultId) return;
    this._pendingResultUpdate = { documentResultId: this.documentResultId, document };
    if (this._resultUpdateTimer) clearTimeout(this._resultUpdateTimer);
    this._resultUpdateTimer = setTimeout(() => {
      void this.flushResultUpdate().catch((error) => console.error("Failed to save document result", error));
    }, 1500);
  }

  private async flushResultUpdate() {
    if (this._resultUpdateTimer) {
      clearTimeout(this._resultUpdateTimer);
      this._resultUpdateTimer = undefined;
    }
    const pending = this._pendingResultUpdate;
    this._pendingResultUpdate = null;
    if (!pending) return;
    await this.documentApi.updateDocumentResult(pending.documentResultId, JSON.stringify(pending.document));
  }

  async flushPendingUpdates() {
    await Promise.all([
      this.flushDocumentUpdate().catch((error) => console.error("Failed to save document", error)),
      this.flushResultUpdate().catch((error) => console.error("Failed to save document result", error)),
    ]);
  }

  cementToParagraphWithoutAttr(editor: BlockNoteEditor<any, any, any>, { getChanges }: { getChanges: () => BlocksChanged<BlockSchemaFromSpecs<BlockSpecs>, InlineContentSchema, StyleSchema> }) {
    const changes = getChanges();
    changes.forEach(change => {
      if (change.block.type === "cement" && !(change.block.props as any).question && (change.block?.content as any)?.length || 0 > 0) {
        editor.updateBlock(change.block.id, {
          type: "paragraph",
          content: change.block.content
        } as any)
        editor.setTextCursorPosition(change.block.id, "end")
      }
    });
  }

  get blocknoteEditor() {
    return this._blocknoteEditor;
  }

  get resultEditor() {
    return this._resultEditor;
  }

  get document() {
    if (!this.documentId) return null;
    if (this.documentId === this._document?.id) return this._document;

    const documentId = this.documentId;
    const result = async () => {
      const doc = await this.documentApi.getDocument(documentId);
      if (this.documentId === documentId) this._document = doc;
      return doc;
    }
    return result();
  }

  get resultDocument() {
    if (this._documentResult?.id === this.documentResultId) return this._documentResult;

    const documentResultId = this.documentResultId;
    const result = async () => {
      const resultDoc = await this.documentApi.getDocumentResult(documentResultId);
      if (this.documentResultId === documentResultId) this._documentResult = resultDoc;
      return resultDoc;
    }
    return result();
  }

  private async getQuestion(questionId: string): Promise<Question | null> {
    const question = this._questionsCache[questionId];
    if (question !== undefined) return question;

    const result = await this.documentApi.getQuestion(questionId);
    this._questionsCache[questionId] = result
    return result;
  }

  async getQuestionName(questionId: string): Promise<string> {
    const question = await this.getQuestion(questionId);
    return question?.content || "not found";
  }

  async getQuestionActiveDocumentId(questionId: string): Promise<string> {
    const question = await this.getQuestion(questionId);
    return question?.activeFwdDocumentId || "";
  }

  async changeDocument(documentId: string) {
    if (documentId === this.documentId && documentId === this._targetDocumentId) return;
    const requestId = ++this._changeDocumentRequest;
    this._targetDocumentId = documentId;

    await this.flushPendingUpdates();
    if (requestId !== this._changeDocumentRequest) return;

    this.documentId = documentId;

    const doc = await this.documentApi.getDocument(documentId);
    if (requestId !== this._changeDocumentRequest) return;
    this._document = doc;
    this._blocknoteEditor.replaceBlocks(this._blocknoteEditor.document, JSON.parse(doc?.content || '[]'));

    this.documentResultId = doc?.resultId || '';
    if (this.documentResultId) {
      const resultDoc = await this.documentApi.getDocumentResult(this.documentResultId);
      if (requestId !== this._changeDocumentRequest) return;
      this._documentResult = resultDoc;
      this._resultEditor.replaceBlocks(this._resultEditor.document, JSON.parse(resultDoc?.content || '[]'));
    }
  }

  async isDocumentInFavorite(documentId: string): Promise<boolean> {
    if(this._favoritesDocumentCache.valid) return this._favoritesDocumentCache.ids.includes(documentId);

    const docIds = (await this.documentApi.getFavoriteDocs()).map(x=> x.id);
    this._favoritesDocumentCache = { valid: true, ids: docIds };
    return docIds.includes(documentId);
  }

  addExcludedBlocksId(...ids: string[]) {
    ids.forEach(id => this.excludedBlocksId.add(id));
  }

  convertBlocksToNonEditableVersion(blocks: PartialBlock<any, any, any>[]): PartialBlock<any, any, any>[] {
    const convertedBlocks = blocks.map(x => ({...x, type: `o_${x.type}`}));
    const lastContent = convertedBlocks[convertedBlocks.length - 1];
    if ((!lastContent.content || !(lastContent.content as []).length) && !lastContent.children?.length) convertedBlocks.splice(-1, 1);

    return convertedBlocks
  }
}