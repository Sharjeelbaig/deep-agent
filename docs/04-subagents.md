# 04 - Local Subagents

This section details our subagent implementation, which builds on TODOs and virtual files.

A subagent is just another `createAgent` instance wrapped behind a tool. The parent calls `task`, the child runs with isolated messages, and the child's final answer comes back as a tool result.

No Tavily. No external search. We will use a local mock research tool.

## Local Mock Research Tool

Create `tools/research_tools.ts`:

```ts
import { z } from "zod";
import { tool } from "@langchain/core/tools";

const LOCAL_KNOWLEDGE: Record<string, string> = {
  mcp: `
Model Context Protocol (MCP) is a protocol for connecting AI applications to tools,
resources, and external systems through a standard interface.
`,
  langgraph: `
LangGraph is a framework for building stateful, graph-based agent workflows.
It is useful when agents need cycles, state, tool execution, or persistence.
`,
  ollama: `
Ollama runs local language models and exposes them through a local API.
It is useful for local development and private experimentation.
`,
};

export const localResearch = tool(
  async ({ topic }) => {
    const key = topic.toLowerCase();
    const match = Object.entries(LOCAL_KNOWLEDGE).find(([name]) =>
      key.includes(name),
    );

    if (!match) {
      return `No local notes found for '${topic}'. Available topics: ${Object.keys(
        LOCAL_KNOWLEDGE,
      ).join(", ")}`;
    }

    const [name, content] = match;
    return `Local research result for ${name}:\n${content.trim()}`;
  },
  {
    name: "local_research",
    description: "Search local mock research notes for a topic.",
    schema: z.object({
      topic: z.string(),
    }),
  },
);

export const thinkTool = tool(
  async ({ reflection }) => `Reflection recorded: ${reflection}`,
  {
    name: "think_tool",
    description: "Record a short reflection about progress and next steps.",
    schema: z.object({
      reflection: z.string(),
    }),
  },
);
```

## Task Tool

Create `tools/task_tool.ts`:

```ts
import { z } from "zod";
import { createAgent } from "langchain";
import { tool } from "@langchain/core/tools";
import { ToolMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import type { ToolRuntime } from "@langchain/core/tools";
import { DeepAgentState, type DeepAgentStateValue } from "./state.ts";

export type SubAgent = {
  name: string;
  description: string;
  systemPrompt: string;
  tools?: string[];
};

export function createTaskTool({
  model,
  tools,
  subagents,
}: {
  model: string;
  tools: any[];
  subagents: SubAgent[];
}) {
  const toolsByName = new Map(tools.map((tool_) => [tool_.name, tool_]));

  const agents = new Map(
    subagents.map((subagent) => {
      const selectedTools = subagent.tools
        ? subagent.tools.map((name) => {
            const selected = toolsByName.get(name);
            if (!selected) {
              throw new Error(`Unknown subagent tool: ${name}`);
            }
            return selected;
          })
        : tools;

      return [
        subagent.name,
        createAgent({
          model,
          tools: selectedTools,
          stateSchema: DeepAgentState,
          systemPrompt: subagent.systemPrompt,
        }),
      ];
    }),
  );

  const agentList = subagents
    .map((subagent) => `- ${subagent.name}: ${subagent.description}`)
    .join("\n");

  return tool(
    async ({ description, subagent_type }, runtime: ToolRuntime<DeepAgentStateValue>) => {
      const subagent = agents.get(subagent_type);

      if (!subagent) {
        return `Unknown subagent '${subagent_type}'. Available subagents:\n${agentList}`;
      }

      const result = await subagent.invoke({
        ...runtime.state,
        messages: [{ role: "user", content: description }],
      });

      const finalMessage = result.messages.at(-1);
      const content =
        typeof finalMessage?.content === "string"
          ? finalMessage.content
          : JSON.stringify(finalMessage?.content ?? "Task completed");

      return new Command({
        update: {
          files: result.files ?? {},
          messages: [
            new ToolMessage({
              content,
              tool_call_id: runtime.toolCallId,
            }),
          ],
        },
      });
    },
    {
      name: "task",
      description: `
Delegate a task to a specialized subagent with isolated context.

Available subagents:
${agentList}
`.trim(),
      schema: z.object({
        description: z.string(),
        subagent_type: z.string(),
      }),
    },
  );
}
```

## Add a Research Subagent

In `index.ts`:

```ts
import { localResearch, thinkTool } from "./tools/research_tools.ts";
import { createTaskTool } from "./tools/task_tool.ts";

const model = "ollama:qwen3.5:4b";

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
```

Add `taskTool` to the parent agent tools.

```ts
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
    taskTool,
  ],
  stateSchema: DeepAgentState,
  systemPrompt: `
You are a supervisor agent.
Use TODOs for planning.
Use files for saved context.
Use task for isolated research on local topics.
`,
});
```

## Local Practice Task

Ask:

```text
Use a subagent to research MCP from local notes, save the result to mcp.md, then answer.
```

The parent should call `task`; the subagent should call `local_research`; the parent can then write the result to the virtual filesystem.
