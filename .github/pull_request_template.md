## 这个 PR 解决什么 / What does this PR solve?

<!-- 问题、用户影响、相关 issue。Closes #… -->

## 方案与取舍 / Approach and tradeoffs

<!-- 为什么这样改？有哪些替代方案没选？ -->

## 验证 / How was this verified?

- [ ] `pnpm verify` 通过（typecheck + tests + build）
- [ ] 手动/实机验证（说明 Obsidian 版本、系统、是否 mock）
- [ ] 新增/更新测试（说明防的回退；纯文档可跳过）

```text
粘贴必要的测试/验证摘要（不要包含 API Key 或私人资料）
```

## 数据与隐私影响 / Data, privacy, and safety

- [ ] 不改变出网数据范围；或已更新 `docs/privacy*`、`docs/data-flow*` 与确认文案
- [ ] 不改变覆盖/写盘安全不变量；或已更新 `docs/source-format.md` / 测试
- [ ] 无真实密钥/私人文档/未授权素材进入 diff
- [ ] 新增依赖/素材已更新 `THIRD_PARTY_NOTICES.md` / `licenses/`（如适用）

## 文档与 Demo

- [ ] README（中英）与相关文档已同步
- [ ] `examples/demo-vault` / 截图 / GIF 在需要时已重建；未把用户 vault 侧栏或资料带入公开图
- [ ] `CHANGELOG.md` 已更新（面向用户的变更）
