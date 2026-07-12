# 05 - Full Local Agent

This section combines all the pieces without changing our local stack:

- Ollama model
- `createAgent`
- local weather/time tools
- custom TODO tools
- virtual file tools
- local mock research
- local subagent delegation

No Tavily. No OpenAI. No external APIs.

## Prompt Sections

Extend `tools/prompts.ts` with local instructions:

```ts
export const TODO_USAGE_INSTRUCTIONS = `
Use write_todos for non-trivial requests.
Keep exactly one task in_progress.
Mark tasks completed as soon as they are done.
Use read_todos to refresh the current plan.
`.trim();

export const LOCAL_RESEARCH_INSTRUCTIONS = `
Use local_research for research questions.
Use task when research can be isolated into a focused subagent.
Save important findings with write_file.
Before the final answer, read relevant saved files.
`.trim();
```

Keep the file instructions from chapter 3:

```ts
export const FILE_USAGE_INSTRUCTIONS = `
You have access to a virtual file system.

Workflow:
1. Use ls to inspect existing files.
2. Use write_file to save important context.
3. Use read_file before relying on saved information.
4. Keep large details in files instead of repeating them in chat.
`.trim();
```

## Final `index.ts` Shape

This is the shape to aim for:

```ts
import * as z from "zod";
import { createAgent } from "langchain";
import { tool } from "langchain";
import { DeepAgentState } from "./tools/state.ts";
import {
  FILE_USAGE_INSTRUCTIONS,
  LOCAL_RESEARCH_INSTRUCTIONS,
  TODO_USAGE_INSTRUCTIONS,
} from "./tools/prompts.ts";
import { ls, readFile, writeFile } from "./tools/file_tools.ts";
import { localResearch, thinkTool } from "./tools/research_tools.ts";
import { createTaskTool } from "./tools/task_tool.ts";
import { readTodos, writeTodos } from "./tools/todo_tools.ts";

const model = "ollama:qwen3.5:4b";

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

const researchSubagent = {
  name: "research-agent",
  description: "Research one local topic using local_research.",
  systemPrompt: `
You are a focused research subagent.
Use local_research to gather information.
Use think_tool to reflect briefly.
Return a concise answer.
`,
  tools: ["local_research", "think_tool"],
};

const taskTool = createTaskTool({
  model,
  tools: [localResearch, thinkTool],
  subagents: [researchSubagent],
});

const agent = createAgent({
  model,
  tools: [
    getWeather,
    getCurrentTime,
    writeTodos,
    readTodos,
    ls,
    readFile,
    writeFile,
    localResearch,
    thinkTool,
    taskTool,
  ],
  stateSchema: DeepAgentState,
  systemPrompt: `
You are a helpful local deep agent.

# TODO MANAGEMENT
${TODO_USAGE_INSTRUCTIONS}

# FILE SYSTEM
${FILE_USAGE_INSTRUCTIONS}

# LOCAL RESEARCH
${LOCAL_RESEARCH_INSTRUCTIONS}
`,
});

const result = await agent.invoke({
  messages: [
    {
      role: "user",
      content:
        "Make a todo plan, research MCP using local notes, save findings to mcp.md, then answer.",
    },
  ],
  todos: [],
  files: {},
});

console.log(result.messages.at(-1));
console.log(result.todos);
console.log(result.files);
```

## Expected Flow

For the example request, the intended behavior is:

1. `write_todos` creates a plan.
2. `task` delegates MCP research to the subagent.
3. The subagent calls `local_research`.
4. The parent writes findings to `mcp.md`.
5. The parent reads `mcp.md`.
6. The parent marks TODOs completed.
7. The parent returns the final answer.

## Why This Architecture Works

This implements the deep-agent architecture using our specific project constraints:

- local mock tools
- explicit prompts and tools
- `createAgent`
- Ollama
- state-backed TODOs and files
- subagents built from `createAgent`

By validating the concepts locally first, replacing `local_research` with a real search API later becomes just a tool swap. The core agentic architecture remains exactly the same.
