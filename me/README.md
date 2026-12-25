# me/

This folder is yours. It holds your profile, your agents, your skills, your domain files and your settings. Git ignores everything here except this note, so the files are stored only on your computer and template updates never touch them. When an agent reads a file, its text goes to the AI provider you use, unless you run a local model.

The first run of `/initial-setup` fills it. Layout:

```
me/
  AGENTS.md          your entry file (includes the files below)
  profile.md         who you are, goals, preferences
  roster.md          generated list of active agents and skills
  gate-changes.md    relaxed safety gates, with warnings and revert steps
  corrections.md     mistakes the system must not repeat
  config/models.conf model tiers (Claude Code)
  config/skills-off.txt  Starter skills you switched off, one name per line (optional)
  agents/            your agents (copied and customised from core/library/)
  skills/            your skills (your own, or copied from core/library/skills/)
  chats/             chats saved by the browser app (never in a backup)
  domains/<name>/    your files, by domain (overview.md, inbox/, progress or status files)
```

Do not store passwords, keys or tokens here. To back this folder up, ask the Architect about a private backup repo.
