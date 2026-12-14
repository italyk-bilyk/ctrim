import assert from "node:assert/strict";
import test from "node:test";

import { parseArgs } from "../src/cli.ts";
import { trimConversation } from "../src/trim.ts";
import { conversationTokens, estimateTokens, normalizeConversation } from "../src/tokens.ts";

function turn(role: string, content: string): { role: string; content: string } {
  return { role, content };
}

test("estimateTokens rounds up by four characters", () => {
  assert.equal(estimateTokens(""), 0);
  assert.equal(estimateTokens("abcd"), 1);
  assert.equal(estimateTokens("abcde"), 2);
});

test("normalizeConversation accepts arrays and objects", () => {
  const fromArray = normalizeConversation([turn("user", "hi")]);
  assert.equal(fromArray.messages.length, 1);
  const fromObject = normalizeConversation({ messages: [turn("user", "hi")] });
  assert.equal(fromObject.messages.length, 1);
  assert.throws(() => normalizeConversation({ nope: true }));
});

test("conversationTokens counts overhead per message", () => {
  assert.equal(conversationTokens([turn("user", "abcd")]), 5);
});

test("trimConversation leaves a conversation that already fits untouched", () => {
  const conversation = { messages: [turn("user", "abcd")] };
  const report = trimConversation(conversation, { maxTokens: 100 });
  assert.equal(report.dropped, 0);
  assert.equal(report.tokensBefore, report.tokensAfter);
});

test("trimConversation drops the oldest turn first", () => {
  const conversation = {
    messages: [turn("user", "a".repeat(40)), turn("assistant", "b".repeat(40)), turn("user", "c".repeat(40))],
  };
  const report = trimConversation(conversation, { maxTokens: 30 });
  assert.equal(report.messages.length, 2);
  assert.equal(report.messages[0].content, "b".repeat(40));
  assert.equal(report.dropped, 1);
});

test("trimConversation protects system messages by default", () => {
  const conversation = {
    messages: [turn("system", "s".repeat(40)), turn("user", "a".repeat(40)), turn("user", "b".repeat(40))],
  };
  const report = trimConversation(conversation, { maxTokens: 30 });
  assert.equal(report.messages[0].role, "system");
  assert.equal(report.messages.length, 2);
});

test("trimConversation can drop system messages on request", () => {
  const conversation = {
    messages: [turn("system", "s".repeat(40)), turn("user", "a".repeat(40))],
  };
  const report = trimConversation(conversation, { maxTokens: 20, keepSystem: false });
  assert.equal(report.messages.length, 1);
  assert.equal(report.messages[0].role, "user");
});

test("trimConversation reports when the ceiling is unreachable", () => {
  const conversation = { messages: [turn("system", "s".repeat(400)), turn("user", "u".repeat(40))] };
  const report = trimConversation(conversation, { maxTokens: 10 });
  assert.equal(report.overBudget, true);
  assert.equal(report.messages.length, 1);
  assert.ok(conversationTokens(report.messages) > 10);
});

test("parseArgs reads the file and ceiling", () => {
  const options = parseArgs(["chat.json", "--max-tokens", "1200", "--report"]);
  assert.equal(options.file, "chat.json");
  assert.equal(options.maxTokens, 1200);
  assert.equal(options.report, true);
  assert.equal(options.keepSystem, true);
});

test("parseArgs rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--bogus", "chat.json"]));
});
