# ctrim

Trim a conversation JSON file down to a token ceiling. The oldest turns go first; system prompts stay unless you say otherwise.

```sh
node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
```

Given a chat file with 42 turns, that prints the newest turns that fit under 3000 tokens.

## Input shape

```json
{"messages":[{"role":"system","content":"be terse"},{"role":"user","content":"..."}]}
```

A bare array of messages is accepted as well.

## How it works

Token counts are estimated at four characters per token plus four tokens of overhead per message. That is close enough for budgeting prompts, not exact for billing.

1. Load the conversation.
2. Protect system messages unless `--drop-system` is set.
3. Remove the oldest unprotected turn until the total is at or under the ceiling.
4. Print the surviving messages as JSON.

## Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `--max-tokens <n>` | `3000` | Ceiling for the trimmed conversation |
| `--drop-system` | off | Let system messages be trimmed too |
| `--report` | off | Print kept/dropped counts instead of the conversation |

Exit codes: `0` fits, `2` bad arguments, `1` unreadable input, `3` still over the ceiling after every droppable turn is gone.

## Output

`--report` on the same file:

```
kept 18 of 42 messages
tokens 5120 -> 2964
```

Without `--report` the command writes `{ "messages": [...] }` to stdout, so it can be piped into another prompt builder.

## Project layout

```
src/tokens.ts   message types, token estimates, input normalising
src/trim.ts     trimming loop and report formatting
src/cli.ts      argument parsing and file IO
tests/          node:test coverage for the trimming rules
```

## Development

```sh
node --experimental-strip-types --test tests/trim.test.ts
```

Node 22 built-ins only. TypeScript is stripped at run time, so keep syntax erasable: no enums, namespaces, or decorators.

## Limitations

The estimator is character based, so CJK text and code count differently than a real tokenizer. Tool calls and attachments are treated as plain content. If a protected system prompt alone exceeds the ceiling, the command exits `3` rather than guessing.
