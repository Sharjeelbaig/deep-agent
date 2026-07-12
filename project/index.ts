import * as z from "zod";
import { createAgent } from "langchain";
import { tool } from "langchain";
import { writeTodos, readTodos } from "./tools/todo_tools.ts";
import { DeepAgentState } from "./states/state.ts";
import { ls, readFile, writeFile } from "./tools/file_tools.ts";
import { FILE_USAGE_INSTRUCTIONS } from "./prompts/prompts.ts";

import { localResearch, thinkTool } from "./tools/research_tools.ts";
import { createTaskTool } from "./tools/task_tool.ts";

const researchSubagent = {
  name: "research-agent",
  description: "Research one local topic using local_research.",
  systemPrompt: `You are a focused research subagent...`,
  tools: ["local_research", "think_tool"],
};

const taskTool = createTaskTool({
  model: "ollama:qwen3.5:4b",
  tools: [localResearch, thinkTool],
  subagents: [researchSubagent],
});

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
You are a very helpful assistant.
# TODO USAGE
Use write_todos and read_todos to plan non-trivial requests.
# FILE USAGE
${FILE_USAGE_INSTRUCTIONS}
`,
});
console.log(
  await agent.invoke({
    messages: [{ role: "user", content: "Fetch time for karachi" }],
    todos: [],
    files: {},
  }),
);
