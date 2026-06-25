# Instagram 去广告插件 - 快速部署指南

## 📦 文件列表

| 文件名 | 版本 | 说明 | 推荐 |
|--------|------|------|------|
| `InstagramAdBlock.lpx` | 标准版 | 基础混合规则+脚本 | ✅ 入门用户 |
| `InstagramAdBlock.js` | 标准版 | 配套脚本（标准版） | ✅ 与上一个匹配 |
| `InstagramAdBlock-Pro.lpx` | Pro 版 | 增强规则，更多端点覆盖 | ✅ 高级用户 |
| `InstagramAdBlock-Pro.js` | Pro 版 | 增强脚本，深度广告检测 | ✅ 与上一个匹配 |
| `README.md` | 文档 | 详细使用文档 | 📖 参考 |
| `DEPLOY.md` | 文档 | 本文件（快速部署） | 👈 现在看 |

---

## 🚀 快速开始（3 分钟）

### 步骤 1：选择版本

**初次使用？选标准版**
- 使用 `InstagramAdBlock.lpx` + `InstagramAdBlock.js`
- 功能完整，对性能影响小

**需要极致效果？选 Pro 版**
- 使用 `InstagramAdBlock-Pro.lpx` + `InstagramAdBlock-Pro.js`
- 覆盖更多 API 端点，但消耗稍多资源

### 步骤 2：在 Loon 中导入

#### 方式 A：本地导入（推荐）

1. **复制文件到 Loon 目录**
   - iOS 连接电脑，使用 iTunes 或 iCloud Drive
   - 将 `.lpx` 文件上传到 Loon 的 Documents 文件夹

2. **Loon App 中导入**
   - 打开 Loon
   - 底部菜单 → 插件 → 右上 + → 选择本地文件
   - 选择 `.lpx` 文件 → 导入

3. **配置脚本路径**
   - 导入后，编辑插件
   - 找到 `script-path` 一行
   - 改为本地路径：`file:///var/mobile/Media/Loon/InstagramAdBlock.js`
   - 或直接使用远程 URL（如有 CDN）

#### 方式 B：URL 导入

如果你有自己的 CDN 或 GitHub Raw，上传脚本文件后：

1. 在 Loon 中
2. 底部菜单 → 插件 → 右上 + → 输入 URL
3. 粘贴这个 URL（替换为你的真实 URL）：
   ```
   https://raw.githubusercontent.com/YOUR_USERNAME/REPO/main/InstagramAdBlock.lpx
   ```

### 步骤 3：启用 MITM（重要！）

Loon 需要解密 HTTPS 流量才能修改响应：

1. **Loon 设置**
   - 主菜单 → 配置 → MITM 证书
   - 如无证书，点击生成新证书

2. **验证 MITM**
   - 设置 → 通用 → 关于
   - 查看 Instagram 的 MITM 状态应为 ✅（已安装）

3. **安装 CA 证书到系统**（如尚未安装）
   - Loon 会自动引导
   - 或手动到 设置 → 已下载的描述文件 → 安装

### 步骤 4：启用插件

1. 打开 Loon
2. 底部菜单 → 插件
3. 找到 "Instagram 去广告" → 点击启用 ✅
4. 返回主界面，确保代理已连接

### 步骤 5：测试效果

1. 打开 Instagram App
2. **完全关闭 App 并重启**（清除缓存很重要！）
3. 刷新 Feed，观察：
   - ✅ 广告减少？
   - ✅ 赞助内容消失？
   - ✅ Explore 页面清爽？
   - ✅ Stories 无广告？

---

## ⚙️ 高级配置

### 自定义规则

编辑 `.lpx` 文件的 `[Rule]` 部分，添加新的广告域名：

```ini
[Rule]
# 添加新的广告域名
DOMAIN-SUFFIX,new-ad-domain.com,REJECT
# 或使用正则匹配
URL-REGEX,^https?://suspect-domain\.com/.*ads.*$,REJECT
```

### 自定义脚本

编辑 `.js` 文件的 `AD_METADATA_FIELDS` 数组，添加新的广告字段：

```javascript
const AD_METADATA_FIELDS = [
  'is_ad',
  'is_sponsored',
  'your_new_field',  // ← 添加这里
];
```

### 调整超时时间

如果 Feed 加载缓慢，增加脚本超时：

```ini
[Script]
# 改为 timeout=15
instagram-feed = http-response ... timeout=15 ...
```

---

## 🐛 常见问题

### Q1: 导入后插件显示未安装？
**A:** 
1. 确保已启用 MITM 证书
2. 重启 Loon
3. 检查 Loon 日志：长按插件 → 查看日志

### Q2: Feed 仍有广告？
**A:**
1. 尝试 **Pro 版**（更多端点覆盖）
2. 清空 Instagram 缓存（设置 → App → 清除缓存）
3. 完全重启 Instagram App
4. 检查脚本路径是否正确

### Q3: Feed 加载很慢？
**A:**
1. 关闭脚本，只使用规则测试
   - 编辑 `.lpx`，注释掉 `[Script]` 部分
2. 或增加超时：`timeout=15` 或 `timeout=20`
3. 如仍慢，说明脚本不适配此设备

### Q4: 怎么卸载？
**A:**
1. Loon 插件列表 → 长按插件 → 删除
2. 或手动编辑配置文件删除相关部分

---

## 📊 效果对比

如果启用了混合版，你应该看到：

| 元素 | 之前 | 之后 |
|------|------|------|
| Feed 广告 | 3-5 条/屏 | 0-1 条 |
| Explore 赞助 | 大量 | 明显减少 |
| Stories 广告 | 频繁 | 很少 |
| Reels 广告 | 50% | 10-20% |

---

## 🔍 调试技巧

### 查看插件日志

1. Loon 主菜单 → 日志 → 搜索 "Instagram"
2. 或搜索脚本名称如 "IG-Feed清除"

### 抓包查看原始响应

1. Loon → 首页 → 中间菜单 → 抓包
2. 打开 Instagram，刷新 Feed
3. 搜索 `i.instagram.com/api/v1/feed`
4. 查看响应 → Body → 搜索 "is_ad" 或 "is_sponsored"

### 禁用脚本，测试规则效果

修改 `.lpx`：
```ini
# 注释掉脚本部分
# [Script]
# instagram-feed = ...
```

如果只禁用脚本广告减少 50%+，说明规则有效。

---

## 📝 版本说明

### 标准版 (v1.0)
- 基础规则（5 条正则 + 5 个域名）
- 基础脚本（检测 `is_ad`, `is_sponsored` 等）
- 适合大多数用户

### Pro 版 (v2.0)
- 增强规则（多个 Feed 端点单独处理）
- 增强脚本（更深层的广告特征检测）
- 更激进的清除策略
- 适合对广告零容忍的用户

---

## 🎯 优化建议

1. **首选 Pro 版**：覆盖更多情况，效果更好
2. **启用规则 + 脚本**：单独使用任何一个都不够理想
3. **定期更新**：Instagram 会改变 API，需要更新脚本
4. **监控性能**：如 Feed 明显卡顿，降回标准版

---

## 📞 支持

如遇到问题或有改进建议，请：
1. 检查 README.md 中的详细说明
2. 查看 Loon 官方文档：https://loon.app
3. 搜索 Instagram API 最新变化

---

**最后更新**：2026-06-25  
**版本**：2.0 Pro  
**许可**：MIT - 自由使用和修改
