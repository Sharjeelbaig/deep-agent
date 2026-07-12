# 02 - TODO Planning

This section covers our TODO setup:

- `tools/prompts.ts` contains `WRITE_TODOS_DESCRIPTION`
- `tools/todo_tools.ts` exports `writeTodos` and `readTodos`
- `index.ts` imports those tools and passes them to `createAgent`
- the system prompt explicitly tells the model how to use TODOs

No middleware is used here.

## Prompt File

Our `tools/prompts.ts` holds the TODO tool description:

```ts
export const WRITE_TODOS_DESCRIPTION = `
Create and manage structured task lists for tracking progress through complex workflows.
## When to Use
- Multi-step or non-trivial tasks requiring coordination
- When user provides multiple tasks or explicitly requests todo list
- Avoid for single, trivial actions unless directed otherwise
## Structure
- Maintain one list containing multiple todo objects (content, status, id)
- Use clear, actionable content descriptions
- Status must be: pending, in_progress, or completed
## Best Practices
- Only one in_progress task at a time
- Mark completed immediately when task is fully done
- Always send the full updated list when making changes
- Prune irrelevant items to keep list focused
## Progress Updates
- Call TodoWrite again to change task status or edit content
- Reflect real-time progress; don't batch completions
- If blocked, keep in_progress and add new task describing blocker
## Parameters
I/O mapping
- todos: List of TODO items with content and status fields
## Returns
Updates agent state with new todo list.
`.trim();
```

## TODO Tools

Our `tools/todo_tools.ts` follows the same basic idea as the Python course: `write_todos` returns a `Command` that updates state and appends a `ToolMessage`.

```ts
import { z } from "zod";
import { tool } from "@langchain/core/tools";
import { ToolMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { WRITE_TODOS_DESCRIPTION } from "./prompts.ts";

export const TodoSchema = z.object({
  content: z.string().describe("The TODO item content"),
  status: z
    .enum(["pending", "in_progress", "completed"])
    .describe("Current status of the TODO item"),
});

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
  async ({ state }) => {
    const todos = state?.todos ?? [];
    if (!todos.length) {
      return "No todos currently in the list.";
    }

    let result = "Current TODO List:\n";
    todos.forEach((todo, index) => {
      const statusEmoji = { pending: "⏳", in_progress: "🔄", completed: "✅" };
      const emoji = statusEmoji[todo.status] ?? "❓";
      result += `${index + 1}. ${emoji} ${todo.content} (${todo.status})\n`;
    });
    return result.trim();
  },
  {
    name: "read_todos",
    description: "Read the current TODO list from the agent state...",
    schema: z.object({
      state: z
        .object({ todos: z.array(TodoSchema).optional() })
        .passthrough()
        .describe("Injected agent state containing the current TODO list"),
    }),
  },
);
```

## Agent with TODOs

Our `index.ts` combines local tools and TODO tools:

```ts
import * as z from "zod";
import { createAgent } from "langchain";
import { tool } from "langchain";
import { writeTodos, readTodos } from "./tools/todo_tools.ts";

const getWeather = tool(({ city }) => `weather is sunny in ${city}!`, {
  name: "get_weather",
  description: "Get the weather for a given city",
  schema: z.object({ city: z.string() }),
});

const getCurrentTime = tool(
  ({ city }) => `The current time in ${city} is 12:00 AM`,
  {
    name: "get_current_time",
    description: "Get the current time in a given city",
    schema: z.object({ city: z.string() }),
  },
);

const agent = createAgent({
  model: "ollama:qwen3.5:4b",
  tools: [getWeather, getCurrentTime, writeTodos, readTodos],
  systemPrompt: `
You are a very helpful assistant. You have access to following tools:
- get_weather(city: string): void
- get_current_time(city: string): void
- write_todos(todos: array): void
- read_todos(): void
1. Use the write_todos tool to create TODO at the start of a user request, per the tool description.
2. After you accomplish a TODO, use the read_todos to read the TODOs in order to remind yourself of the plan.
3. Reflect on what you've done and the TODO.
4. Mark your task as completed, and proceed to the next TODO.
5. Continue this process until you have completed all TODOs.
IMPORTANT: Always create a research plan of TODOs for any user request. Your plan should always include:
- A task to save the user request to the file system for reference
- One or more research tasks (batch closely related searches into a single TODO)
- A final task to compile findings into a comprehensive response
`,
});

console.log(
  await agent.invoke({
    messages: [{ role: "user", content: "Fetch time for karachi" }],
  }),
);
```

## Where We Are

At this point we have implemented the TODO planning concepts from the deep-agent course in our own TS style.

The next step is virtual files. Files require a more explicit state shape, so the next section introduces `tools/state.ts` and updates tools to read state from the injected runtime instead of asking the model to provide it.
