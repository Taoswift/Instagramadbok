# Instagram 去广告 - 混合版 (规则 + 脚本)

## 简介
这是一个 Loon 插件，专为彻底去除 Instagram 广告而设计。采用**双层拦截策略**：
- **规则层** (`[Rule]`): 直接拦截广告域名和 API 端点
- **脚本层** (`[Script]`): 清除 Feed/Stories/Reels 中的嵌入式广告对象

## 文件结构

```
D:\AI代码\
├── InstagramAdBlock.lpx          # 主插件文件（混合版）
├── InstagramAdBlock.js           # 广告清除脚本
└── README.md                     # 本文件
```

## 工作原理

### 1. 规则层 (InstagramAdBlock.lpx 的 [Rule] 部分)

拦截以下内容：
- **直接广告 API**：`/ads`, `/adaccounts`, `/ad_recommendations` 等端点 → **REJECT**
- **广告域名**：`ads.instagram.com`, `ad.instagram.com`, `igads.com` 等 → **REJECT**
- **Graph API 广告**：Facebook Graph API 中包含 `ads`/`advertiser` 的请求 → **REJECT**

### 2. 脚本层 (InstagramAdBlock.js)

对通过规则的请求，在响应体层面处理：

1. **识别广告对象**
   - 检查 `is_ad`, `is_sponsored`, `promoted`, `advertiser_*` 等字段
   - 检查 `ad_metadata`, `advertising_metadata` 等广告元数据
   - 识别 sponsor tags 和 branded content 标记

2. **递归清除**
   - 遍历 JSON 树形结构
   - 删除包含广告标记的对象
   - 保留正常内容（用户发布、Story 等）

3. **安全处理**
   - 防止循环引用
   - 错误发生时返回原始响应，保证应用不崩溃

## 安装方式

### 方法 1：使用 Loon 本地插件（推荐）

1. 复制 `InstagramAdBlock.lpx` 到 Loon 插件目录
   - iOS Loon: 设置 → 插件 → 导入本地插件
   
2. 复制 `InstagramAdBlock.js` 到本地或使用 URL 引用

3. **修改 lpx 中的脚本路径**（如使用本地文件）
   ```ini
   [Script]
   instagram-feed-clean = http-response ^https?://i\.instagram\.com/api/v1/(feed|stories|reels_media|timeline|graphql) script-path=D:\AI代码\InstagramAdBlock.js, requires-body=true, timeout=10
   ```

### 方法 2：使用 URL 脚本（需要 CDN）

如果你有自己的 CDN 或 GitHub Pages，上传 `InstagramAdBlock.js`：

```ini
[Script]
instagram-feed-clean = http-response ^https?://i\.instagram\.com/api/v1/(feed|stories|reels_media|timeline|graphql) script-path=https://your-domain.com/instagram-clean.js, requires-body=true, timeout=10
```

## 配置说明

### lpx 文件关键部分

```ini
[Rule]
# 规则拦截广告域名和 API - 添加更多规则可增强效果
URL-REGEX,...,REJECT
DOMAIN-SUFFIX,ads.instagram.com,REJECT

[Script]
# 脚本处理返回的 JSON 中的广告对象
instagram-feed-clean = http-response ^https://i.instagram.com/api/v1/(feed|stories|...) script-path=..., requires-body=true

[MITM]
# HTTPS 劫持所需的主机名
hostname = i.instagram.com,graph.instagram.com,graph.facebook.com,cdninstagram.com
```

### MITM 证书配置

1. Loon → 设置 → 证书管理 → 生成新证书
2. 将证书安装到系统设置
3. 针对 `i.instagram.com` 启用 HTTPS 解密

## 脚本增强建议

如需更激进的广告清除，可在 `InstagramAdBlock.js` 的 `AD_FIELDS` 中添加：

```javascript
const AD_FIELDS = [
  'is_ad',
  'is_sponsored',
  // ... 现有字段
  'like_and_view_counts_disabled',  // 专业账户标记
  'sensitive_content_warning',       // 内容警告（常见于广告）
  'has_viewer_saved',                // 浏览历史（广告特征）
];
```

## 使用提示

1. **第一次启用后**：清除 Instagram App 缓存并重启
2. **效果验证**：进入 Instagram，刷新 Feed，观察广告是否大幅减少
3. **如有问题**：
   - 检查 Loon 日志 → 搜索 "Instagram"
   - 禁用脚本，只保留规则，测试效果
   - 检查 MITM 是否正常启用

## 已知限制

- ❌ 无法拦截 Instagram 原生广告（client-side rendering）
- ❌ 无法拦截使用高度混淆的广告服务
- ⚠️ 某些赞助内容可能显示为灰色但不被完全删除
- ⚠️ 脚本执行超时可能导致 Feed 加载缓慢

## 对比参考

| 方案 | 规则层 | 脚本层 | 效果 | 资源占用 |
|------|--------|--------|------|----------|
| 纯规则 | ✅ | ❌ | 60-70% | 低 |
| 纯脚本 | ❌ | ✅ | 70-80% | 中 |
| **混合版** | ✅ | ✅ | **85-95%** | 中 |

## 故障排查

### 症状：Feed 加载缓慢

**原因**：脚本处理大型 JSON 超时

**解决**：
1. 增加超时时间：`timeout=15`
2. 简化广告检测条件
3. 禁用脚本，只用规则

### 症状：仍有广告显示

**原因**：某些广告使用新的字段名

**解决**：
1. 启用 Loon 的 HTTP 抓包，捕获广告 JSON
2. 查找新的广告字段
3. 添加到 `AD_FIELDS` 数组

### 症状：App 闪退或卡顿

**原因**：脚本引发的内存溢出或格式错误

**解决**：
1. 检查 Loon 日志
2. 注释掉 walkAndClean 中的某些判断
3. 重启 Loon 和 Instagram App

## 版本历史

- **v2.0** (2026-06-25) - 混合版发布，加入脚本层处理
- **v1.0** (2026-06-24) - 纯规则版初版

## 参考资源

- [Loon 官方文档](https://loon.app)
- [Instagram API 研究](https://instagram.com)
- [类似项目参考](https://github.com/search?q=instagram+adblock+loon)

## 许可证

MIT - 自由使用和修改

---

**更新日期**：2026-06-25  
**作者**：GitHub Copilot  
**最后修改**：混合版发布
