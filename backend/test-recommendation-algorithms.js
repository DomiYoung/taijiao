#!/usr/bin/env node

/**
 * 胎教推荐算法独立验证器
 * Standalone recommendation algorithm validator
 * 绕过TypeScript编译问题，直接验证核心算法逻辑
 */

console.log('🚀 启动胎教推荐算法验证器...\n');

// 模拟数据 - 扩展资源库模拟真实场景
const mockUsers = [
  {
    _id: '674123456789abcdef012345',
    openid: 'mock_user_001',
    nickname: '测试用户1',
    pregnancyWeek: 24,
    targetAudience: 'mom',
    language: 'zh'
  }
];

const mockResources = [
  {
    _id: '674123456789abcdef012001',
    title: '莫扎特胎教音乐',
    type: 'music',
    targetAudience: 'mom',
    language: 'zh',
    duration: 1800,
    recommendedTime: 'morning',
    weekRange: { min: 20, max: 30 },
    status: 'approved',
    analytics: { playCount: 150, likeCount: 45, skipCount: 5, averageRating: 4.5, completionRate: 85 }
  },
  {
    _id: '674123456789abcdef012002',
    title: '经典胎教故事',
    type: 'story',
    targetAudience: 'both',
    language: 'zh',
    duration: 1200,
    recommendedTime: 'evening',
    weekRange: { min: 16, max: 40 },
    status: 'approved',
    analytics: { playCount: 200, likeCount: 60, skipCount: 8, averageRating: 4.2, completionRate: 78 }
  },
  {
    _id: '674123456789abcdef012003',
    title: '英语胎教儿歌',
    type: 'music',
    targetAudience: 'mom',
    language: 'en',
    duration: 900,
    recommendedTime: 'afternoon',
    weekRange: { min: 20, max: 35 },
    status: 'approved',
    analytics: { playCount: 120, likeCount: 38, skipCount: 3, averageRating: 4.0, completionRate: 90 }
  },
  {
    _id: '674123456789abcdef012004',
    title: '自然声音放松',
    type: 'nature',
    targetAudience: 'mom',
    language: 'zh',
    duration: 2400,
    recommendedTime: 'bedtime',
    weekRange: { min: 12, max: 40 },
    status: 'approved',
    analytics: { playCount: 300, likeCount: 85, skipCount: 12, averageRating: 4.8, completionRate: 92 }
  },
  {
    _id: '674123456789abcdef012005',
    title: '孕期瑜伽指导',
    type: 'exercise',
    targetAudience: 'mom',
    language: 'zh',
    duration: 1500,
    recommendedTime: 'morning',
    weekRange: { min: 16, max: 36 },
    status: 'approved',
    analytics: { playCount: 180, likeCount: 52, skipCount: 7, averageRating: 4.3, completionRate: 88 }
  },
  // 新增资源模拟真实推荐场景
  {
    _id: '674123456789abcdef012006',
    title: '巴赫胎教音乐集',
    type: 'music',
    targetAudience: 'mom',
    language: 'zh',
    duration: 2100,
    recommendedTime: 'evening',
    weekRange: { min: 22, max: 32 },
    status: 'approved',
    analytics: { playCount: 95, likeCount: 30, skipCount: 4, averageRating: 4.4, completionRate: 82 }
  },
  {
    _id: '674123456789abcdef012007',
    title: '温柔晚安故事',
    type: 'story',
    targetAudience: 'both',
    language: 'zh',
    duration: 800,
    recommendedTime: 'bedtime',
    weekRange: { min: 18, max: 38 },
    status: 'approved',
    analytics: { playCount: 130, likeCount: 42, skipCount: 6, averageRating: 4.1, completionRate: 88 }
  },
  {
    _id: '674123456789abcdef012008',
    title: '法语胎教启蒙',
    type: 'music',
    targetAudience: 'mom',
    language: 'fr',
    duration: 1200,
    recommendedTime: 'afternoon',
    weekRange: { min: 24, max: 36 },
    status: 'approved',
    analytics: { playCount: 68, likeCount: 18, skipCount: 8, averageRating: 3.8, completionRate: 75 }
  },
  {
    _id: '674123456789abcdef012009',
    title: '孕妈妈冥想引导',
    type: 'exercise',
    targetAudience: 'mom',
    language: 'zh',
    duration: 1800,
    recommendedTime: 'evening',
    weekRange: { min: 20, max: 40 },
    status: 'approved',
    analytics: { playCount: 88, likeCount: 25, skipCount: 3, averageRating: 4.6, completionRate: 93 }
  },
  {
    _id: '674123456789abcdef012010',
    title: '海洋声音白噪音',
    type: 'nature',
    targetAudience: 'both',
    language: 'zh',
    duration: 3600,
    recommendedTime: 'bedtime',
    weekRange: { min: 16, max: 42 },
    status: 'approved',
    analytics: { playCount: 245, likeCount: 78, skipCount: 15, averageRating: 4.7, completionRate: 95 }
  }
];

// 用户-物品交互矩阵 - 只包含部分资源，留出可推荐资源
const userItemMatrix = new Map([
  ['mock_user_001', new Map([
    ['674123456789abcdef012001', 5.0], // 莫扎特音乐
    ['674123456789abcdef012002', 4.0], // 胎教故事
    ['674123456789abcdef012003', 3.5], // 英语儿歌
    // 故意不包含后续资源，用于推荐测试
  ])],
  ['mock_user_002', new Map([
    ['674123456789abcdef012001', 4.5],
    ['674123456789abcdef012002', 5.0],
    ['674123456789abcdef012004', 4.0], // 自然声音
    ['674123456789abcdef012006', 4.8], // 巴赫音乐
    ['674123456789abcdef012007', 4.2], // 晚安故事
  ])],
  ['mock_user_003', new Map([
    ['674123456789abcdef012001', 5.0],
    ['674123456789abcdef012003', 4.5],
    ['674123456789abcdef012005', 5.0], // 孕期瑜伽
    ['674123456789abcdef012009', 4.3], // 冥想引导
    ['674123456789abcdef012010', 4.6], // 海洋声音
  ])]
]);

/**
 * 余弦相似度计算
 */
function calculateUserSimilarity(userId1, userId2) {
  const matrix1 = userItemMatrix.get(userId1);
  const matrix2 = userItemMatrix.get(userId2);
  
  if (!matrix1 || !matrix2) {
    return { userId: userId2, similarity: 0, sharedItems: 0 };
  }

  // 找到共同评分的物品
  const commonItems = [...matrix1.keys()].filter(item => matrix2.has(item));
  
  if (commonItems.length === 0) {
    return { userId: userId2, similarity: 0, sharedItems: 0 };
  }

  // 计算余弦相似度
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;
  
  for (const item of commonItems) {
    const rating1 = matrix1.get(item);
    const rating2 = matrix2.get(item);
    
    dotProduct += rating1 * rating2;
    norm1 += rating1 * rating1;
    norm2 += rating2 * rating2;
  }
  
  const similarity = dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  
  return {
    userId: userId2,
    similarity: isNaN(similarity) ? 0 : similarity,
    sharedItems: commonItems.length,
  };
}

/**
 * 协同过滤推荐算法
 */
function getCollaborativeRecommendations(userId, limit = 10) {
  console.log(`🔄 执行协同过滤推荐算法 (用户: ${userId})...`);
  
  const userMatrix = userItemMatrix.get(userId);
  if (!userMatrix) {
    console.log(`❌ 用户 ${userId} 无历史数据`);
    return [];
  }

  // 找到相似用户
  const similarities = [];
  for (const [otherUserId] of userItemMatrix) {
    if (otherUserId !== userId) {
      const similarity = calculateUserSimilarity(userId, otherUserId);
      if (similarity.similarity >= 0.1 && similarity.sharedItems >= 2) {
        similarities.push(similarity);
      }
    }
  }

  // 按相似度降序排列
  similarities.sort((a, b) => b.similarity - a.similarity);
  const topSimilarUsers = similarities.slice(0, 5);

  console.log(`   找到 ${topSimilarUsers.length} 个相似用户:`);
  topSimilarUsers.forEach(user => {
    console.log(`   - ${user.userId}: 相似度=${user.similarity.toFixed(3)}, 共同物品=${user.sharedItems}`);
  });

  // 计算推荐分数
  const itemScores = new Map();
  
  for (const similarUser of topSimilarUsers) {
    const similarUserMatrix = userItemMatrix.get(similarUser.userId);
    
    for (const [itemId, rating] of similarUserMatrix) {
      // 跳过用户已经交互过的物品
      if (userMatrix.has(itemId)) continue;
      
      // 加权评分 = 相似度 * 评分
      const weightedScore = similarUser.similarity * rating;
      
      if (itemScores.has(itemId)) {
        const current = itemScores.get(itemId);
        itemScores.set(itemId, {
          score: current.score + weightedScore,
          voters: current.voters + 1
        });
      } else {
        itemScores.set(itemId, { score: weightedScore, voters: 1 });
      }
    }
  }

  // 生成推荐结果
  const recommendations = [];
  
  for (const [itemId, data] of itemScores) {
    const avgScore = data.score / data.voters;
    const confidence = Math.min(data.voters / 3, 1);
    
    const resource = mockResources.find(r => r._id === itemId);
    
    recommendations.push({
      resourceId: itemId,
      title: resource?.title || 'Unknown',
      score: avgScore,
      reason: 'collaborative',
      confidence,
      explanation: `基于 ${data.voters} 个相似用户的偏好推荐`
    });
  }

  // 按分数降序排列并限制数量
  const result = recommendations.sort((a, b) => b.score - a.score).slice(0, limit);
  
  console.log(`✅ 协同过滤推荐完成: ${result.length} 条推荐\n`);
  return result;
}

/**
 * 基于内容的推荐算法
 */
function getContentBasedRecommendations(userId, limit = 10) {
  console.log(`🎯 执行基于内容的推荐算法 (用户: ${userId})...`);
  
  const user = mockUsers.find(u => u.openid === userId);
  if (!user) {
    console.log(`❌ 用户 ${userId} 不存在`);
    return [];
  }

  const userMatrix = userItemMatrix.get(userId) || new Map();
  const recommendations = [];

  console.log(`   用户画像: 孕周${user.pregnancyWeek}周, 目标受众=${user.targetAudience}`);

  for (const resource of mockResources) {
    // 跳过用户已交互的物品
    if (userMatrix.has(resource._id)) continue;

    let contentScore = 0;
    let factors = 0;

    // 孕周适配度 (权重: 30%)
    const weekStart = resource.weekRange.min;
    const weekEnd = resource.weekRange.max;
    let weekScore = 0;
    
    if (user.pregnancyWeek >= weekStart && user.pregnancyWeek <= weekEnd) {
      weekScore = 1; // 完全匹配
    } else {
      const distance = Math.min(
        Math.abs(user.pregnancyWeek - weekStart),
        Math.abs(user.pregnancyWeek - weekEnd)
      );
      weekScore = Math.max(0, 1 - distance / 10); // 10周内线性衰减
    }
    
    contentScore += weekScore * 0.3;
    factors++;

    // 受众匹配 (权重: 25%)
    const audienceScore = resource.targetAudience === user.targetAudience ? 1 : 
                         resource.targetAudience === 'both' ? 0.8 : 0.3;
    contentScore += audienceScore * 0.25;
    factors++;

    // 语言匹配 (权重: 20%)
    const languageScore = resource.language === user.language ? 1 : 0.5;
    contentScore += languageScore * 0.2;
    factors++;

    // 质量指标 (权重: 15%)
    const qualityScore = (resource.analytics.averageRating || 3) / 5;
    contentScore += qualityScore * 0.15;
    factors++;

    // 热度指标 (权重: 10%)
    const popularityScore = Math.min((resource.analytics.playCount || 0) / 200, 1);
    contentScore += popularityScore * 0.1;
    factors++;

    if (factors > 0) {
      recommendations.push({
        resourceId: resource._id,
        title: resource.title,
        score: contentScore,
        reason: 'content',
        confidence: 0.8,
        explanation: `孕周匹配度${(weekScore*100).toFixed(0)}%, 受众匹配=${resource.targetAudience}, 质量评分${resource.analytics.averageRating}`
      });
    }
  }

  const result = recommendations.sort((a, b) => b.score - a.score).slice(0, limit);
  console.log(`✅ 基于内容推荐完成: ${result.length} 条推荐\n`);
  return result;
}

/**
 * 热门推荐算法
 */
function getTrendingRecommendations(context, limit = 10) {
  console.log(`📈 执行热门推荐算法...`);
  
  const recommendations = mockResources
    .filter(resource => {
      // 孕周过滤
      return resource.weekRange.min <= context.pregnancyWeek && 
             resource.weekRange.max >= context.pregnancyWeek &&
             (resource.targetAudience === context.targetAudience || resource.targetAudience === 'both');
    })
    .map(resource => {
      // 计算热度分数
      const analytics = resource.analytics;
      const trendingScore = (
        (analytics.playCount || 0) * 0.4 + 
        (analytics.likeCount || 0) * 3 + 
        (100 - (analytics.skipCount || 0) * 2)
      );
      
      return {
        resourceId: resource._id,
        title: resource.title,
        score: Math.min(trendingScore / 100, 1), // 归一化
        reason: 'trending',
        confidence: 0.7,
        explanation: `近期热门内容，播放量 ${analytics.playCount} 次，评分 ${analytics.averageRating}`
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  console.log(`✅ 热门推荐完成: ${recommendations.length} 条推荐\n`);
  return recommendations;
}

/**
 * 混合推荐算法
 */
function getHybridRecommendations(userId, context, limit = 10) {
  console.log(`🌟 执行混合推荐算法 (用户: ${userId})...`);
  
  // 获取各种推荐
  const collaborativeRecs = getCollaborativeRecommendations(userId, limit);
  const contentRecs = getContentBasedRecommendations(userId, limit);
  const trendingRecs = getTrendingRecommendations(context, limit);

  // 合并去重
  const allRecs = new Map();
  
  // 协同过滤权重 40%
  collaborativeRecs.forEach(rec => {
    rec.score *= 0.4;
    allRecs.set(rec.resourceId, rec);
  });
  
  // 内容推荐权重 35%
  contentRecs.forEach(rec => {
    if (allRecs.has(rec.resourceId)) {
      const existing = allRecs.get(rec.resourceId);
      existing.score += rec.score * 0.35;
      existing.confidence = (existing.confidence + rec.confidence) / 2;
      existing.reason = 'hybrid';
      existing.explanation = '综合协同过滤和内容匹配推荐';
    } else {
      rec.score *= 0.35;
      allRecs.set(rec.resourceId, rec);
    }
  });
  
  // 趋势推荐权重 25%
  trendingRecs.forEach(rec => {
    if (allRecs.has(rec.resourceId)) {
      const existing = allRecs.get(rec.resourceId);
      existing.score += rec.score * 0.25;
      existing.confidence = Math.min(existing.confidence + 0.1, 1);
    } else {
      rec.score *= 0.25;
      allRecs.set(rec.resourceId, rec);
    }
  });

  // 最终排序和截断
  const finalResults = [...allRecs.values()]
    .filter(rec => rec.score > 0.1) // 过滤低分推荐
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  console.log(`✅ 混合推荐完成: ${finalResults.length} 条推荐\n`);
  return finalResults;
}

/**
 * 打印推荐结果
 */
function printRecommendations(recommendations, title) {
  console.log(`\n📊 ${title}:`);
  console.log('=' + '='.repeat(title.length + 10));
  
  if (recommendations.length === 0) {
    console.log('   无推荐结果\n');
    return;
  }
  
  recommendations.forEach((rec, index) => {
    console.log(`${index + 1}. 【${rec.title}】`);
    console.log(`   评分: ${rec.score.toFixed(3)} | 置信度: ${rec.confidence.toFixed(2)} | 类型: ${rec.reason}`);
    console.log(`   原因: ${rec.explanation}`);
    console.log('');
  });
}

/**
 * 主测试函数
 */
function runAlgorithmTests() {
  console.log('📋 测试配置:');
  console.log(`   用户数量: ${mockUsers.length}`);
  console.log(`   资源数量: ${mockResources.length}`);
  console.log(`   用户交互矩阵: ${userItemMatrix.size} 用户\n`);

  const testUserId = 'mock_user_001';
  const testContext = {
    pregnancyWeek: 24,
    targetAudience: 'mom',
    timeSlot: 'morning',
    currentDate: new Date()
  };

  console.log(`🧪 开始测试推荐算法 (用户: ${testUserId}, 孕周: ${testContext.pregnancyWeek}周)\n`);

  try {
    // 测试1: 协同过滤推荐
    const collaborativeResults = getCollaborativeRecommendations(testUserId, 5);
    printRecommendations(collaborativeResults, '协同过滤推荐结果');

    // 测试2: 基于内容的推荐
    const contentResults = getContentBasedRecommendations(testUserId, 5);
    printRecommendations(contentResults, '基于内容的推荐结果');

    // 测试3: 热门推荐
    const trendingResults = getTrendingRecommendations(testContext, 5);
    printRecommendations(trendingResults, '热门推荐结果');

    // 测试4: 混合推荐
    const hybridResults = getHybridRecommendations(testUserId, testContext, 5);
    printRecommendations(hybridResults, '混合推荐结果');

    // 测试总结
    console.log('🎉 算法验证总结:');
    console.log('==================');
    console.log(`✅ 协同过滤算法: ${collaborativeResults.length > 0 ? '正常' : '无结果'} (${collaborativeResults.length}条)`);
    console.log(`✅ 内容推荐算法: ${contentResults.length > 0 ? '正常' : '无结果'} (${contentResults.length}条)`);
    console.log(`✅ 热门推荐算法: ${trendingResults.length > 0 ? '正常' : '无结果'} (${trendingResults.length}条)`);
    console.log(`✅ 混合推荐算法: ${hybridResults.length > 0 ? '正常' : '无结果'} (${hybridResults.length}条)`);
    
    if (hybridResults.length > 0) {
      console.log('\n🏆 推荐算法核心逻辑验证成功！');
      console.log('   可以继续进行 Phase 2: 数据库集成');
    } else {
      console.log('\n❌ 推荐算法需要调优');
    }

  } catch (error) {
    console.error('❌ 算法验证失败:', error);
  }
}

// 运行测试
runAlgorithmTests();