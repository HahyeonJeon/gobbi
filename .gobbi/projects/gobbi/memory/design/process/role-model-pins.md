# Role model pins

## Intent

The manager runs on the main agent’s model. Each of the six specialists has one contract
per runtime, and each runtime pins its own model and effort per role. Read the role's file for the exact value.

## Pins

| Role | Claude model | Claude effort | Codex model |
|---|---|---|---|
| assistant | `claude-haiku-5-5` | `high` | `gpt-6.2-sol` |
| leader | `claude-opus-5-6` | `high` | `gpt-6.3-astra` |
| developer | `claude-sonnet-5-6` | `high` | `gpt-6.3-astra` |
| designer | `claude-opus-5-6` | `xhigh` | `gpt-6.3-astra` |
| author | `claude-sonnet-5-6` | `medium` | `gpt-6.3-astra` |
| reviewer | `claude-sonnet-5-6` | `xhigh` | `gpt-6.3-astra` |

Codex effort is `high` for every role. The Codex assistant is on `gpt-6.2-sol` because Codex rejected
`gpt-6.3-sol` on 2026-12-25; the user wants 6.3 Sol once Codex offers it. Grok is `grok-4.7` at `xhigh` for every specialist.

Antigravity custom subagent frontmatter accepts only model tiers (`inherit`, `flash_lite`, `flash`, `pro`) and
rejects concrete model slugs such as `gemini-4-neon-high` or `gemini-4-hydrogen-high`. All six Antigravity
specialists set `model: inherit` (no effort key), and the Antigravity parent session and Partner CLI default to
`gemini-4-neon-high`.

The Cursor assistant uses `grok-4.7[effort=xhigh]`. Every other Cursor role uses that role's Claude model
and effort in `model: <id>[effort=<effort>]`. The Cursor parent session starts as `grok-4.7[effort=high]`.

Claude and Grok files use `model` and `effort`. Codex uses `model` and `model_reasoning_effort`. Cursor and
Antigravity have no separate effort key.

Claude contracts use the full model id, not an alias, because the alias moves to newer models.

Setup writes missing role files. It does not delete old role files from a project that already has them, and it
does not rewrite a settings file that already exists. The removed `coding-*`, `authoring-*`, and `design-*` role
files are removed by the project after it migrates their callers.

## References

- Canonical contracts under `.gobbi/projects/gobbi/agents/{antigravity,grok,cursor,codex,claude}/`
- [Identity-and-load role contracts](identity-and-load-role-contracts.md)
- [Full model id in Claude agent frontmatter](../../learnings/claude/tips.md#a-full-model-id-works-in-claude-agent-frontmatter)
