import { z } from "zod";
import { tool, type ToolRuntime } from "@langchain/core/tools";
import { ToolMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { WRITE_TODOS_DESCRIPTION } from "../prompts/prompts.ts";
import { TodoSchema, type DeepAgentStateValue } from "../states/state.ts";

export const writeTodos = tool(
  async ({ todos }, config) => {
    const toolCallId = config?.toolCall?.id;
    return new Command({
      update: {
        todos,
        messages: [
          new ToolMessage({
            content: `Updated todo list to ${JSON.stringify(todos)}`,
            tool_call_id: toolCallId,
          }),
        ],
      },
    });
  },
  {
    name: "write_todos",
    description: WRITE_TODOS_DESCRIPTION,
    schema: z.object({
      todos: z
        .array(TodoSchema)
        .describe("List of Todo items with content and status"),
    }),
  },
);

export const readTodos = tool(
  async (_input, runtime: ToolRuntime<DeepAgentStateValue>) => {
    const todos = runtime.state.todos ?? [];
    if (!todos.length) return "No todos currently in the list.";
    return todos
      .map((todo, index) => `${index + 1}. ${todo.content} (${todo.status})`)
      .join("\n");
  },
  {
    name: "read_todos",
    description: "Read the current TODO list from agent state.",
    schema: z.object({}),
  },
);
