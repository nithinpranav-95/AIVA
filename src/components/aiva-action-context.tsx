import { createContext, useContext } from "react";
import type { Task } from "@/lib/assistant/tasks";

export type AivaActions = {
  tasks: Task[];
  busy: boolean;
  error: string | null;
  request: (text: string) => void;
};
export const AivaActionContext = createContext<AivaActions | null>(null);
export const useAivaActions = () => useContext(AivaActionContext);