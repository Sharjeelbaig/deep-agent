import { z } from "zod";
import { ReducedValue, StateSchema } from "@langchain/langgraph";

export const TodoSchema = z.object({
  content: z.string().describe("The TODO item content"),
  status: z
    .enum(["pending", "in_progress", "completed"])
    .describe("Current status of the TODO item"),
});
export type Todo = z.infer<typeof TodoSchema>;
export const DeepAgentState = new StateSchema({
  todos: z.array(TodoSchema).default([]),
  files: new ReducedValue(z.record(z.string(), z.string()).default({}), {
    inputSchema: z.record(z.string(), z.string()),
    reducer: (left, right) => ({ ...(left ?? {}), ...(right ?? {}) }),
  }),
});
export type DeepAgentStateValue = typeof DeepAgentState.State;
