# Deep Agents in TypeScript

I took the Deep Agents course of Langchain. I learned the core concepts of agentic design and applied them to this TypeScript project. While the fundamental concepts are the same, this project is not a direct port of the Python course's project. We use a different setup to demonstrate the concepts.

The starting point is the codebase we have established:

- `createAgent` from `langchain`
- Ollama model string: `ollama:qwen3.5:4b`
- local mock tools like `get_weather` and `get_current_time`
- our own TODO tools in `tools/todo_tools.ts`
- prompt text in `tools/prompts.ts`

The remaining sections document how we implemented advanced agentic concepts in our project. We do not use Tavily, OpenAI, or any external search service. Instead, search/research examples use local mock data to keep the implementation self-contained and consistent with our setup.

## Chapters

1. [Create Agent](./01-create-agent.md): build the current `createAgent` shape with local tools.
2. [TODO Planning](./02-todo-planning.md): reach the current codebase state with `write_todos` and `read_todos`.
3. [Virtual Files](./03-filesystem.md): add state-backed file tools as the next step.
4. [Subagents](./04-subagents.md): delegate to a local subagent using mock research tools.
5. [Full Local Agent](./05-full-research-agent.md): combine TODOs, files, subagents, and local research.

## Python to TypeScript Map

The concepts are derived from the Python course:

| Python idea                          | TypeScript project version                               |
| ------------------------------------ | -------------------------------------------------------- |
| `create_agent`                       | `createAgent({ ... })`                                   |
| `@tool`                              | `tool(fn, { name, description, schema })`                |
| `Command(update={...})`              | `new Command({ update: { ... } })`                       |
| `ToolMessage(..., tool_call_id=...)` | `new ToolMessage({ content, tool_call_id })`             |
| `InjectedState`                      | later chapters use `runtime.state` from the tool runtime |
| `InjectedToolCallId`                 | `runtime.toolCallId` or `config.toolCall?.id`            |

## Project Commands

```bash
cd deep-agent-JS/project
npm install
npm start
```

The examples assume this package set:

```json
{
  "langchain": "^1.5.2",
  "@langchain/core": "^1.2.1",
  "@langchain/ollama": "^1.3.0",
  "@langchain/langgraph": "installed transitively"
}
```

No extra SDK is needed for this setup.

For Python repo visit: [LangChain deep agent repo in Python](https://github.com/langchain-ai/deep-agents-from-scratch)

If you are in doubt about my credentials 😅, you can always check: [LangChain deep agent cert](https://academy.langchain.com/certificates/urcjbpx5nm)

Still in doubt ??
Now I cannot help you :(
