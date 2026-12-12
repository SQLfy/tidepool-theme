# Tidepool

A sea-glass theme for Claude: pale greens by day, deep water by night, with layered waves drifting behind the conversation and rounded message bubbles. Shows in the Claude desktop and mobile apps.

- **Sea state:** the waves follow the Douglas sea scale (0 Calm to 9 Phenomenal) as your 5-hour usage limit fills, about one step per 10% used, from glassy calm to tall, foam-capped seas. A line above the prompt names the current sea state and the percentage used.
- **Lighthouse:** a small striped lighthouse with a keeper's house sits on a rocky point far off to the left. Its lamp glows brighter with more capable models: Haiku, then Sonnet, Opus and Fable. Each time Claude makes a git commit, the beam sweeps once from the left across the water, with a glow travelling along the horizon.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install tidepool --marketplace sqlfy/tidepool-theme
```

Answer `y` to add the marketplace, then pick a scope (Enter for the user scope).

From a shell:

```
claude plugin install tidepool --marketplace sqlfy/tidepool-theme
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `sqlfy/tidepool-theme`, then **Add plugin**.

## Use

The theme applies when a session starts. If it ever disappears, type `/tidepool` to apply it again.
