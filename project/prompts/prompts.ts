export const WRITE_TODOS_DESCRIPTION = `
Create and manage structured task lists for tracking progress through complex workflows.
## When to Use
- Multi-step or non-trivial tasks requiring coordination
- When user provides multiple tasks or explicitly requests todo list
- Avoid for single, trivial actions unless directed otherwise
## Structure
- Maintain one list containing multiple todo objects (content, status, id)
- Use clear, actionable content descriptions
- Status must be: pending, in_progress, or completed
## Best Practices
- Only one in_progress task at a time
- Mark completed immediately when task is fully done
- Always send the full updated list when making changes
- Prune irrelevant items to keep list focused
## Progress Updates
- Call TodoWrite again to change task status or edit content
- Reflect real-time progress; don't batch completions
- If blocked, keep in_progress and add new task describing blocker
## Parameters
I/O mapping
- todos: List of TODO items with content and status fields
## Returns
Updates agent state with new todo list.
`.trim();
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
