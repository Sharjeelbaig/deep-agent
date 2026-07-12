# Deep Agents in TypeScript

I recently took the [LangChain deep agent course in Python](https://github.com/langchain-ai/deep-agents-from-scratch) and earned my [certificate of completion](https://academy.langchain.com/certificates/urcjbpx5nm). I learned the core concepts of agentic design and applied them to this TypeScript project. 

While the fundamental concepts are the same, this project is not a direct port of the Python course's project. We use a different, fully local setup to demonstrate the concepts, relying on Ollama (`qwen3.5:4b`) and local mock tools instead of external APIs like OpenAI or Tavily.

## Documentation

The `docs/` folder contains a detailed breakdown of how we implemented these advanced agentic concepts step-by-step:

1. [Overview](docs/00-overview.md)
2. [Create Agent](docs/01-create-agent.md)
3. [TODO Planning](docs/02-todo-planning.md)
4. [Virtual Filesystem](docs/03-filesystem.md)
5. [Local Subagents](docs/04-subagents.md)
6. [Full Local Agent](docs/05-full-research-agent.md)

## Getting Started

To run the project locally:

```bash
cd project
npm install
npm start
```

## Stack

- `langchain`
- `@langchain/core`
- `@langchain/ollama`
- `zod`
