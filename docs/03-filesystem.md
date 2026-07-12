# 03 - Virtual Files

This section builds on top of our TODO code.

The goal is to add a virtual filesystem without changing your model provider or adding external services. Files live in LangGraph state and are manipulated through local tools:

- `ls`
- `read_file`
- `write_file`

## Add State

Create `tools/state.ts`.

This formalizes the state fields we established with TODOs and adds a reducer for `files`.

Move `TodoSchema` into this file so state owns the shared schema.

```ts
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
```

Why `files` uses a reducer:

- A tool can return only the file it changed.
- The reducer merges that file into the existing file map.
- Later, subagents can write files without overwriting each other.

## Refine TODO Tools for State

Our initial TODO implementation reaches the right concept. Once `DeepAgentState` exists, we update `tools/todo_tools.ts` so `read_todos` reads injected runtime state instead of accepting `state` as a model-visible argument.

```ts
import { z } from "zod";
import { tool, type ToolRuntime } from "@langchain/core/tools";
import { ToolMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { WRITE_TODOS_DESCRIPTION } from "./prompts.ts";
import { TodoSchema, type DeepAgentStateValue } from "./state.ts";

export const writeTodos = tool(
  async ({ todos }, runtime: ToolRuntime<DeepAgentStateValue>) => {
    return new Command({
      update: {
        todos,
        messages: [
          new ToolMessage({
            content: `Updated todo list to ${JSON.stringify(todos)}`,
            tool_call_id: runtime.toolCallId,
          }),
        ],
      },
    });
  },
  {
    name: "write_todos",
    description: WRITE_TODOS_DESCRIPTION,
    schema: z.object({
      todos: z.array(TodoSchema).describe("List of Todo items with content and status"),
    }),
  },
);

export const readTodos = tool(
  async (_input, runtime: ToolRuntime<DeepAgentStateValue>) => {
    const todos = runtime.state.todos ?? [];
    if (!todos.length) {
      return "No todos currently in the list.";
    }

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
```

This is where we refine our initial approach. The earlier TODO version was fine as a starting point, but the runtime version is cleaner once files and subagents share state.

## Add File Prompts

Extend `tools/prompts.ts`:

```ts
export const LS_DESCRIPTION = `
List all files in the virtual filesystem stored in agent state.
Use this before reading or writing files so you know what exists.
`.trim();

export const READ_FILE_DESCRIPTION = `
Read content from a file in the virtual filesystem.
Supports offset and limit so large files can be read in chunks.
`.trim();

export const WRITE_FILE_DESCRIPTION = `
Create or overwrite a file in the virtual filesystem.
Use this to save the user request, notes, search results, and final drafts.
`.trim();

export const FILE_USAGE_INSTRUCTIONS = `
You have access to a virtual file system.

Workflow:
1. Use ls to inspect existing files.
2. Use write_file to save important context.
3. Use read_file before relying on saved information.
4. Keep large details in files instead of repeating them in chat.
`.trim();
```

## Implement File Tools

Replace the empty `tools/file_tools.ts` with:

```ts
import { z } from "zod";
import { tool } from "@langchain/core/tools";
import { ToolMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import {
  LS_DESCRIPTION,
  READ_FILE_DESCRIPTION,
  WRITE_FILE_DESCRIPTION,
} from "./prompts.ts";
import type { DeepAgentStateValue } from "./state.ts";
import type { ToolRuntime } from "@langchain/core/tools";

export const ls = tool(
  async (_input, runtime: ToolRuntime<DeepAgentStateValue>) => {
    return Object.keys(runtime.state.files ?? {});
  },
  {
    name: "ls",
    description: LS_DESCRIPTION,
    schema: z.object({}),
  },
);

export const readFile = tool(
  async (
    { file_path, offset = 0, limit = 2000 },
    runtime: ToolRuntime<DeepAgentStateValue>,
  ) => {
    const files = runtime.state.files ?? {};
    const content = files[file_path];

    if (content == null) {
      return `Error: File '${file_path}' not found`;
    }
    if (!content) {
      return "System reminder: File exists but has empty contents";
    }

    const lines = content.split(/\r?\n/);
    if (offset >= lines.length) {
      return `Error: Line offset ${offset} exceeds file length (${lines.length} lines)`;
    }

    return lines
      .slice(offset, offset + limit)
      .map((line, index) => {
        const lineNumber = String(offset + index + 1).padStart(6, " ");
        return `${lineNumber}\t${line.slice(0, 2000)}`;
      })
      .join("\n");
  },
  {
    name: "read_file",
    description: READ_FILE_DESCRIPTION,
    schema: z.object({
      file_path: z.string(),
      offset: z.number().int().default(0),
      limit: z.number().int().default(2000),
    }),
  },
);

export const writeFile = tool(
  async ({ file_path, content }, runtime: ToolRuntime<DeepAgentStateValue>) => {
    return new Command({
      update: {
        files: { [file_path]: content },
        messages: [
          new ToolMessage({
            content: `Updated file ${file_path}`,
            tool_call_id: runtime.toolCallId,
          }),
        ],
      },
    });
  },
  {
    name: "write_file",
    description: WRITE_FILE_DESCRIPTION,
    schema: z.object({
      file_path: z.string(),
      content: z.string(),
    }),
  },
);
```

## Use Files in the Agent

Update `index.ts` by adding the state schema and file tools.

Keep the Ollama model and local mock tools.

```ts
import { DeepAgentState } from "./tools/state.ts";
import { ls, readFile, writeFile } from "./tools/file_tools.ts";
import { FILE_USAGE_INSTRUCTIONS } from "./tools/prompts.ts";

const agent = createAgent({
  model: "ollama:qwen3.5:4b",
  tools: [
    getWeather,
    getCurrentTime,
    writeTodos,
    readTodos,
    ls,
    readFile,
    writeFile,
  ],
  stateSchema: DeepAgentState,
  systemPrompt: `
You are a very helpful assistant.

# TODO USAGE
Use write_todos and read_todos to plan non-trivial requests.

# FILE USAGE
${FILE_USAGE_INSTRUCTIONS}
`,
});

console.log(
  await agent.invoke({
    messages: [{ role: "user", content: "Fetch time for Karachi and save the request." }],
    todos: [],
    files: {},
  }),
);
```

## Local Practice Task

Ask:

```text
Save my request in request.md, fetch the time for Karachi, then read request.md before answering.
```

Expected tool flow:

1. `write_todos`
2. `ls`
3. `write_file`
4. `get_current_time`
5. `read_file`
6. final answer
