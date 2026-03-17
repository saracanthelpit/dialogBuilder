# Dialogue Studio for Godot

A web-based tool for creating, editing, and exporting structured NPC dialogue trees compatible with Godot.

## Features

- **Variables** — Define substitution variables (`{player_name}`, `{player_title}`, etc.) for use in dialogue lines
- **Dialogue nodes** — Add/edit nodes with NPC name, dialogue line, and player choices
- **Choice routing** — Link each choice to another node or end the conversation (`next_id: -1`)
- **Export** — Download or copy JSON in the format expected by your Godot testing tool

## JSON Schema

Output matches this structure for compatibility with your testing tool:

```json
{
  "start_id": 0,
  "variables": {
    "player_name": "Traveler",
    "player_title": "Hero"
  },
  "nodes": [
    {
      "id": 0,
      "npc_name": "NPC Name",
      "npc_line": "Dialogue with {player_name} substitution.",
      "choices": [
        { "text": "Player choice", "next_id": 1 },
        { "text": "End", "next_id": -1 }
      ]
    }
  ]
}
```

## Getting Started

```bash
npm install
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

## Build

```bash
npm run build
npm run preview  # Preview production build
```

## Future: AI Integration

The architecture is ready for ChatGPT or other LLM integration to:

- Generate dialogue from descriptions (archetype, mood, scenario)
- Regenerate individual nodes
- Maintain character consistency via style constraints
