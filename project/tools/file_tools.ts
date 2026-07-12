import { z } from "zod";
import { tool, type ToolRuntime } from "@langchain/core/tools";
import { ToolMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import {
  LS_DESCRIPTION,
  READ_FILE_DESCRIPTION,
  WRITE_FILE_DESCRIPTION,
} from "../prompts/prompts.ts";
import type { DeepAgentStateValue } from "../states/state.ts";

export const ls = tool(
  async (_input, runtime: ToolRuntime<DeepAgentStateValue>) => {
    return Object.keys(runtime.state.files ?? {});
  },
  { name: "ls", description: LS_DESCRIPTION, schema: z.object({}) },
);

export const readFile = tool(
  async (
    { file_path, offset = 0, limit = 2000 },
    runtime: ToolRuntime<DeepAgentStateValue>,
  ) => {
    const content = (runtime.state.files ?? {})[file_path];
    if (content == null) return `Error: File '${file_path}' not found`;
    const lines = content.split(/\r?\n/);

    if (offset >= lines.length) return `Error: Offset exceeds length`;
    return lines
      .slice(offset, offset + limit)
      .map((line, i) => `${String(offset + i + 1).padStart(6, " ")}\t${line}`)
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
      update: { files: { [file_path]: content } },
    });
  },
  {
    name: "write_file",
    description: WRITE_FILE_DESCRIPTION,
    schema: z.object({ file_path: z.string(), content: z.string() }),
  },
);
