import { BlockNoteEditor } from "@blocknote/core";
import { createCementKey } from "../schema/cement";
import { MessageCircleQuestion } from "lucide-react";

export const insertCementItem =
  (editor: BlockNoteEditor,
    documentId: string
  ) => ({
    title: "Question",
    onItemClick: () => {
      return editor.transact((tr) => {
        tr.setMeta(createCementKey, documentId);
      })
    },
    group: "Question",
    key: "cement_01",
    aliases: ["cement", "question"],
    icon: <MessageCircleQuestion size={18} />,
    subtext: "Insert a question linked to documents.",
  });