import { z } from "zod";
import { tool } from "@langchain/core/tools";

const LOCAL_KNOWLEDGE: Record<string, string> = {
  mcp: `Model Context Protocol (MCP) is a protocol for connecting AI applications...`,
  langgraph: `LangGraph is a framework for building stateful, graph-based agent workflows...`,
  "agentic workflows": "Subagents break tasks into smaller graphs.",
  "state management": "Channels sync state across isolated agents.",
};
export const localResearch = tool(
  async ({ topic }) => {
    const results = Object.entries(LOCAL_KNOWLEDGE).filter(
      ([k, v]) =>
        k.includes(topic.toLowerCase()) || v.includes(topic.toLowerCase()),
    );
    return results.length
      ? results.map(([k, v]) => `${k}: ${v}`).join("\n")
      : `No info found for ${topic}`;
  },
  {
    name: "local_research",
    description: "Search local knowledge base",
    schema: z.object({ topic: z.string() }),
  },
);
export const thinkTool = tool(
  async ({ reflection }) => `Reflection recorded: ${reflection}`,
  {
    name: "think_tool",
    description: "Record thoughts",
    schema: z.object({ reflection: z.string() }),
  },
);
