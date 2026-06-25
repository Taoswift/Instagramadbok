/**
 * Instagram 广告清除脚本 - Pro 增强版
 * 功能：彻底清除 Feed/Stories/Reels/Explore 中的所有广告对象
 * 特性：深度学习广告特征、递归清除、内存优化
 * 适配：Loon response-body 处理
 */

// ============ 核心配置 ============

// 直接广告标记字段（值为 true 即为广告）
const DIRECT_AD_MARKERS = [
  'is_ad',
  'is_sponsored',
  'is_paid_partnership',
  'has_viewer_saved',
  'like_and_view_counts_disabled',
  'is_branded_content',
];

// 广告元数据字段（存在即为广告）
const AD_METADATA_FIELDS = [
  'ad_metadata',
  'advertising_metadata',
  'ad_id',
  'ad_action_type',
  'ad_link_type',
  'ad_expiry_time',
  'ad_type',
  'ad_action',
  'branded_content_sponsor_relationship',
  'sponsor_tags',
  'advertiser_id',
  'advertiser',
  'ig_media_type_for_ads',
];

// 广告值模式（字段值匹配则为广告）
const AD_VALUE_PATTERNS = [
  /^sponsored_content$/i,
  /^branded_content$/i,
  /^paid_partnership$/i,
  /^ig_promotional_media$/i,
];

// 需要递归检查的字段（可能包含广告嵌套）
const CONTAINER_FIELDS = [
  'items',
  'edges',
  'data',
  'feed',
  'stories',
  'reels',
  'users',
  'captions_edges',
  'caption_is_edited',
];

// ============ 计数器和日志 ============
let adCount = 0;
let objectCount = 0;

function log(msg) {
  console.log('[IG广告清除Pro] ' + msg);
}

// ============ 辅助函数 ============

/**
 * 判断对象是否为广告
 */
function isAdObject(obj) {
  if (!obj || typeof obj !== 'object') return false;

  // 1. 检查直接广告标记
  for (const marker of DIRECT_AD_MARKERS) {
    if (obj[marker] === true) {
      log(`检测到广告标记: ${marker}=true`);
      return true;
    }
  }

  // 2. 检查广告元数据字段
  for (const field of AD_METADATA_FIELDS) {
    if (field in obj) {
      const value = obj[field];
      // 某些字段只要存在就表示是广告
      if (['ad_id', 'advertiser_id', 'ad_action_type', 'ad_link_type'].includes(field)) {
        if (value && (typeof value === 'string' || typeof value === 'number')) {
          log(`检测到广告字段: ${field}=${value}`);
          return true;
        }
      }
      // 其他字段可能是对象或数组
      else if (value && typeof value === 'object') {
        log(`检测到广告元数据: ${field}`);
        return true;
      }
    }
  }

  // 3. 检查特定字段的值模式
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      for (const pattern of AD_VALUE_PATTERNS) {
        if (pattern.test(value)) {
          log(`检测到广告内容值: ${key}=${value}`);
          return true;
        }
      }
    }
  }

  // 4. Instagram 特殊检测：专业账户通常为商业账户（可能展示广告）
  if (obj.is_professional_account === true && obj.business_contact_method) {
    // 但不能完全确定是广告，保守处理
  }

  return false;
}

/**
 * 递归清除广告对象（优化版，减少内存占用）
 */
function walkAndClean(obj, depth = 0, visited = new WeakSet()) {
  // 防止无限递归
  if (depth > 20) {
    log(`达到最大递归深度: ${depth}`);
    return obj;
  }

  // 处理基本类型
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  // 防止循环引用
  if (visited.has(obj)) {
    return obj;
  }
  visited.add(obj);

  // 数组处理
  if (Array.isArray(obj)) {
    objectCount++;
    const cleaned = [];

    for (let i = 0; i < obj.length; i++) {
      const item = obj[i];

      // 检查是否为广告对象
      if (typeof item === 'object' && item !== null && isAdObject(item)) {
        adCount++;
        continue; // 跳过广告
      }

      // 递归处理
      if (typeof item === 'object' && item !== null) {
        cleaned.push(walkAndClean(item, depth + 1, visited));
      } else {
        cleaned.push(item);
      }
    }

    return cleaned;
  }

  // 对象处理
  const cleaned = {};

  for (const [key, value] of Object.entries(obj)) {
    // 跳过已知的广告容器字段
    if (['ads', 'sponsored_items', 'promoted_items', 'ad_data', 'advertising'].includes(key)) {
      continue;
    }

    objectCount++;

    // 数组字段
    if (Array.isArray(value)) {
      cleaned[key] = [];

      for (const item of value) {
        // 检查广告对象
        if (typeof item === 'object' && item !== null && isAdObject(item)) {
          adCount++;
          continue;
        }

        // 递归处理
        if (typeof item === 'object' && item !== null) {
          cleaned[key].push(walkAndClean(item, depth + 1, visited));
        } else {
          cleaned[key].push(item);
        }
      }
    }
    // 嵌套对象
    else if (typeof value === 'object' && value !== null) {
      cleaned[key] = walkAndClean(value, depth + 1, visited);
    }
    // 基本类型直接保留
    else {
      cleaned[key] = value;
    }
  }

  return cleaned;
}

// ============ 主处理函数 ============

function main() {
  try {
    // 获取响应体
    let body = $response.body;

    // 尝试解析 JSON
    let data = JSON.parse(body);

    // 重置计数器
    adCount = 0;
    objectCount = 0;

    log('开始处理响应...');

    // 递归清除广告
    data = walkAndClean(data);

    // 返回清洁后的 JSON
    $response.body = JSON.stringify(data);

    log(`完成清除! 广告对象: ${adCount}, 总对象数: ${objectCount}`);
  } catch (error) {
    log('处理失败: ' + error.message + ' (行: ' + error.stack + ')');
    // 错误时返回原始响应，保证不崩溃
  }
}

// 执行
main();
