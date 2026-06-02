export interface Message {
  role: string;
  content: string;
  name?: string;
}

export interface Conversation {
  messages: Message[];
}

const CHARS_PER_TOKEN = 4;
const MESSAGE_OVERHEAD = 4;

export function estimateTokens(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return 0;
  }
  return Math.ceil(trimmed.length / CHARS_PER_TOKEN);
}

export function messageTokens(message: Message): number {
  return estimateTokens(message.content) + MESSAGE_OVERHEAD;
}

export function conversationTokens(messages: Message[]): number {
  let total = 0;
  for (const message of messages) {
    total += messageTokens(message);
  }
  return total;
}

export function isSystem(message: Message): boolean {
  return message.role === "system";
}

export function normalizeConversation(input: unknown): Conversation {
  if (Array.isArray(input)) {
    return { messages: input as Message[] };
  }
  if (input !== null && typeof input === "object") {
    const candidate = input as { messages?: unknown };
    if (Array.isArray(candidate.messages)) {
      return { messages: candidate.messages as Message[] };
    }
  }
  throw new Error("expected a message array or an object with a messages array");
}
