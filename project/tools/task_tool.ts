import { z } from "zod";
import { createAgent } from "langchain";
import { tool, type ToolRuntime } from "@langchain/core/tools";
import { ToolMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { DeepAgentState, type DeepAgentStateValue } from "../states/state.ts";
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
  const toolsByName = new Map(tools.map((t) => [t.name, t]));
  const agents = new Map(
    subagents.map((subagent) => {
      const selectedTools = (subagent.tools || [])
        .map((t) => toolsByName.get(t))
        .filter(Boolean);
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
  return tool(
    async (
      { description, subagent_type },
      runtime: ToolRuntime<DeepAgentStateValue>,
    ) => {
      const subagent = agents.get(subagent_type);
      if (!subagent) return `Unknown subagent type: ${subagent_type}`;
      // Pass down files and state, but NOT parent messages
      const result = await subagent.invoke({
        ...runtime.state,
        messages: [{ role: "user", content: description }],
      });
      const finalMessage = result.messages.at(-1);
      const content =
        typeof finalMessage?.content === "string"
          ? finalMessage.content
          : JSON.stringify(finalMessage?.content ?? "");
      return new Command({
        update: {
          files: result.files ?? {},
          messages: [
            new ToolMessage({ content, tool_call_id: runtime.toolCallId }),
          ],
        },
      });
    },
    {
      name: "task",
      description: "Delegate tasks to subagent",
      schema: z.object({ description: z.string(), subagent_type: z.string() }),
    },
  );
}
