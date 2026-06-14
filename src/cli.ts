import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import type { Conversation } from "./tokens.ts";
import { normalizeConversation } from "./tokens.ts";
import { formatReport, trimConversation } from "./trim.ts";

export interface CliOptions {
  file: string;
  maxTokens: number;
  keepSystem: boolean;
  report: boolean;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { file: "", maxTokens: 3000, keepSystem: true, report: false };
  const rest: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--max-tokens") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new Error("--max-tokens needs a value");
      }
      const parsed = Number.parseInt(value, 10);
      if (Number.isNaN(parsed)) {
        throw new Error(`--max-tokens needs a number, got ${value}`);
      }
      options.maxTokens = parsed;
      index += 1;
    } else if (arg === "--drop-system") {
      options.keepSystem = false;
    } else if (arg === "--report") {
      options.report = true;
    } else if (arg.startsWith("--")) {
      throw new Error(`unknown flag ${arg}`);
    } else {
      rest.push(arg);
    }
  }
  if (rest.length !== 1) {
    throw new Error("usage: ctrim <chat.json> --max-tokens <n>");
  }
  options.file = rest[0];
  return options;
}

export function run(argv: string[]): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error((error as Error).message);
    return 2;
  }
  let payload: unknown;
  try {
    payload = JSON.parse(readFileSync(options.file, "utf8"));
  } catch (error) {
    console.error(`cannot read ${options.file}: ${(error as Error).message}`);
    return 1;
  }
  let conversation: Conversation;
  try {
    conversation = normalizeConversation(payload);
  } catch (error) {
    console.error((error as Error).message);
    return 1;
  }
  const report = trimConversation(conversation, {
    maxTokens: options.maxTokens,
    keepSystem: options.keepSystem,
  });
  if (options.report) {
    console.log(formatReport(report));
  } else {
    console.log(JSON.stringify({ messages: report.messages }, null, 2));
  }
  return report.overBudget ? 3 : 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = run(process.argv.slice(2));
}
