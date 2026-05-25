# ctrim

Trim conversation JSON to a token ceiling by dropping the oldest turns.

node --experimental-strip-types src/cli.ts chat.json --max-tokens 3000
