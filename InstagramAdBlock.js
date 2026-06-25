/**
 * Instagram 广告清除脚本 - 混合版
 * 功能：递归清除 Feed/Stories/Reels JSON 响应中的所有广告对象
 * 适配：Loon response-body 处理
 */

// ============ 核心配置 ============
const AD_FIELDS = [
  'is_ad',
  'is_sponsored',
  'promoted',
  'ad_metadata',
  'ad_type',
  'ad_expiry_time',
  'advertising_metadata',
  'advertiser_id',
  'advertiser',
  'ad_action_type',
  'ad_link_type',
  'branded_content_sponsor_relationship',
  'sponsor_tags',
  'ig_media_type_for_ads',
];

const AD_VALUE_PATTERNS = [
  /sponsor/i,
  /advertise/i,
  /promoted/i,
  /branded_content/i,
];

// ============ 辅助函数 ============

/**
 * 判断对象是否为广告
 */
function isAdObject(obj) {
  if (!obj || typeof obj !== 'object') return false;

  // 检查明确的广告标记字段
  for (const field of AD_FIELDS) {
    if (field in obj) {
      const value = obj[field];
      // is_ad, is_sponsored 等布尔字段
      if (typeof value === 'boolean' && value === true) {
        return true;
      }
      // 字符串字段（如 advertiser_id, ad_type）
      if (typeof value === 'string' && value.length > 0) {
        // 排除用户名字段
        if (!field.includes('name') && !field.includes('username')) {
          return true;
        }
      }
    }
  }

  // 检查特定字段值的模式
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      for (const pattern of AD_VALUE_PATTERNS) {
        if (pattern.test(value) && !key.includes('story') && !key.includes('description')) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * 递归遍历并清除广告对象
 */
function walkAndClean(obj, visited = new Set()) {
  // 防止循环引用
  if (obj === null || typeof obj !== 'object') return obj;
  if (visited.has(obj)) return obj;
  visited.add(obj);

  if (Array.isArray(obj)) {
    // 清除数组中的广告项
    return obj
      .filter(item => {
        if (typeof item === 'object' && item !== null) {
          return !isAdObject(item);
        }
        return true;
      })
      .map(item => walkAndClean(item, visited));
  } else {
    // 处理对象
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      // 跳过已知的广告容器字段
      if (key === 'ads' || key === 'sponsored_items' || key === 'promoted_items') {
        continue;
      }

      if (Array.isArray(value)) {
        cleaned[key] = value
          .filter(item => {
            if (typeof item === 'object' && item !== null) {
              return !isAdObject(item);
            }
            return true;
          })
          .map(item => walkAndClean(item, visited));
      } else if (typeof value === 'object' && value !== null) {
        cleaned[key] = walkAndClean(value, visited);
      } else {
        cleaned[key] = value;
      }
    }
    return cleaned;
  }
}

/**
 * 主处理函数
 */
function main() {
  try {
    // Loon response-body 脚本使用 $response.body
    let body = $response.body;

    // 尝试解析 JSON
    let data = JSON.parse(body);

    // 递归清除广告
    data = walkAndClean(data);

    // 返回清洁后的 JSON
    $response.body = JSON.stringify(data);

    console.log('[Instagram 广告清除] 成功清除广告对象');
  } catch (error) {
    console.error('[Instagram 广告清除] 错误: ' + error.message);
    // 错误时返回原始响应
  }
}

main();
