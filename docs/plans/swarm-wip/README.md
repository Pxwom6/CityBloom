# The bug swarm's fixes that aren't merged yet

Saved on 25 December 2026, when the helpers were cut off. Each `<name>.patch` is a branch's commits
(`git am --3way <file>`); `<name>-uncommitted.patch` goes on top of its own (`git apply --3way <file>`).

- `streets`, `weather`: finished, and reviewed by a second helper.
- `tools`, `progress`: finished, not reviewed by a second helper.
- `advice`, `drawing`: cut off half way; the uncommitted parts haven't been tested.

A file goes from here once its work is merged; PROGRESS.md says what is.
