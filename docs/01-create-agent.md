# 01 - Create Agent

This section covers the first part of our `index.ts`: an Ollama-backed `createAgent` with local mock tools.

## Local Tools

Our mock tools are intentionally simple. They let us verify that tool calling works before adding complex deep-agent patterns.

```ts
import * as z from "zod";
import { createAgent } from "langchain";
import { tool } from "langchain";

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
```

## Agent

```ts
const agent = createAgent({
  model: "ollama:qwen3.5:4b",
  tools: [getWeather, getCurrentTime],
  systemPrompt: `
You are a very helpful assistant.
Use the provided tools when they are relevant.
`,
});

console.log(
  await agent.invoke({
    messages: [{ role: "user", content: "Fetch time for Karachi" }],
  }),
);
```

## What This Gives You

This is a ReAct loop:

1. The user asks a question.
2. The model sees available tool schemas.
3. The model emits a tool call such as `get_current_time({ city: "Karachi" })`.
4. LangChain runs the tool.
5. The tool output is returned to the model.
6. The model writes the final answer.

At this stage there is no TODO list, no filesystem, and no subagent. That is intentional: we keep the base agent small before adding stateful tools.

## Next Steps

The next section covers our TODO tools. This keeps our implementation aligned with our custom approach rather than switching to standard middlewares like `todoListMiddleware()`.
