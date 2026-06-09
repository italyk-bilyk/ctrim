import type { Conversation, Message } from "./tokens.ts";
import { conversationTokens, isSystem, messageTokens } from "./tokens.ts";

export interface TrimOptions {
  maxTokens: number;
  keepSystem?: boolean;
}

export interface TrimReport {
  messages: Message[];
  kept: number;
  dropped: number;
  tokensBefore: number;
  tokensAfter: number;
  overBudget: boolean;
}

export function assertMaxTokens(value: number): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`max-tokens must be a positive integer, got ${value}`);
  }
}

export function trimConversation(conversation: Conversation, options: TrimOptions): TrimReport {
  assertMaxTokens(options.maxTokens);
  const keepSystem = options.keepSystem ?? true;
  const messages = conversation.messages.map((message) => ({ ...message }));
  const keep = messages.map(() => true);
  const tokensBefore = conversationTokens(messages);
  const droppable = messages
    .map((message, index) => ({ message, index }))
    .filter(({ message }) => !(keepSystem && isSystem(message)))
    .map(({ index }) => index);

  let running = tokensBefore;
  for (const index of droppable) {
    if (running <= options.maxTokens) {
      break;
    }
    running -= messageTokens(messages[index]);
    keep[index] = false;
  }

  const result = messages.filter((_, index) => keep[index]);
  const tokensAfter = conversationTokens(result);

  return {
    messages: result,
    kept: result.length,
    dropped: messages.length - result.length,
    tokensBefore,
    tokensAfter,
    overBudget: tokensAfter > options.maxTokens,
  };
}

export function formatReport(report: TrimReport): string {
  const lines = [
    `kept ${report.kept} of ${report.kept + report.dropped} messages`,
    `tokens ${report.tokensBefore} -> ${report.tokensAfter}`,
  ];
  if (report.overBudget) {
    lines.push("still over the ceiling; every droppable turn was removed");
  }
  return lines.join("\n");
}
