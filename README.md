# Relay Memory

Merge project notes from Codex, Claude and Gemini into a searchable handoff. Inspect decisions, pauses and evidence as of a chosen time.

**[Open the demo](https://etherstrings.github.io/relay-memory/#lang=en)** · [中文演示](https://etherstrings.github.io/relay-memory/) · [All projects](https://etherstrings.github.io/engineering-replays/#lang=en)

将不同助手的项目记录合并成可检索的交接单。切换日期，查看当时的用户决定、回执与待核事项。

![Does the next assistant know you paused?](preview.png)

## Run locally

Open **index.html** in a modern browser, or use Node.js 24 with no package installation.

```sh
node run.mjs examples/1.json
node --test
```

## Import a decision trail

Add a line such as `[relay:release:pause] Hold release until mobile review.` to an exported message or a reviewed copy. Only a line with this marker is imported. Project and task keys allow letters, numbers, dots, underscores and hyphens. Use 24-hour ISO timestamps with a timezone. User actions are `plan`, `pause`, `resume`, `done` and `cancel`. Either role may add `note` or `receipt`. A user must explicitly resume a paused, cancelled or completed task before changing it. A completion needs a receipt since the last start. Simultaneous contradictory user decisions require human review.

```sh
node import.mjs atlas fixtures/codex.jsonl fixtures/claude.jsonl fixtures/gemini.json > handoff.json
node run.mjs handoff.json
node handoff.mjs handoff.json > handoff.md
```

Supported subsets appear in [fixtures](fixtures/). Codex event messages, Claude Code text blocks and Gemini CLI message exports are read locally. Metadata, tool calls and untagged text are excluded. For other clients use the neutral [event format](examples/1.json). Keep stable IDs when merging. Automated secret masking is best effort. Project selection filters output and provides no access control. Roles are supplied by the file and are not authenticated. Hand this to another assistant as context only. No action, login or background sync is performed.

## 跨设备使用

在用户消息中单独写一行 `[relay:release:pause] 暂停发布，等手机验收`。助手可写 `[relay:release:receipt] 预览构建 18 通过`。先用上面的命令合并本人选定的导出文件，确认内容后再把交接单带到另一台设备。网页可按任务、来源和正文搜索，导出 Markdown 或可继续编辑的事件文件。导入时请将不同项目分开处理。旧决定只作参考，新助手不能据此执行外部操作。

## Inputs and limits

Use explicit records. Assistant receipts cannot override user decisions. Verify evidence and inspect redactions before sharing.

只接收主动标记的记录。助手回执不能改变用户决定。手动核实回执，分享前先检查脱敏结果。

The browser processes imported data on your device. Check identifiers and free text before sharing exports. Each sample uses invented data unless a source is explicitly linked. The CLI reads one JSON file (up to 8 MB). Invalid input exits 2. With `--strict` a report with `review: true` exits 1.

## Development

Edit the core in [analyze.mjs](analyze.mjs) and the presentation in [view.js](view.js). Run `node rebuild.mjs` and `node --test` before publishing. The rebuild packs the core, interface, and fixtures into the local page. Keep personal data out of the example files.
