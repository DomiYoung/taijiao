/**
 * 本地存储工具
 * 封装微信小程序的本地存储 API
 */

/**
 * 存储数据
 */
export function setStorage(key: string, value: any): Promise<void> {
  return new Promise((resolve, reject) => {
    wx.setStorage({
      key: key,
      data: value,
      success: () => resolve(),
      fail: (error: any) => {
        console.error(`存储失败 [${key}]:`, error);
        reject(error);
      }
    });
  });
}

/**
 * 同步存储数据
 */
export function setStorageSync(key: string, value: any): boolean {
  try {
    wx.setStorageSync(key, value);
    return true;
  } catch (error) {
    console.error(`存储失败 [${key}]:`, error);
    return false;
  }
}

/**
 * 获取数据
 */
export function getStorage<T = any>(key: string): Promise<T | null> {
  return new Promise((resolve, reject) => {
    wx.getStorage({
      key: key,
      success: (res: any) => resolve(res.data),
      fail: (error: any) => {
        // 数据不存在时返回 null 而不是抛出错误
        if (error.errMsg && error.errMsg.includes('data not found')) {
          resolve(null);
        } else {
          console.error(`获取数据失败 [${key}]:`, error);
          reject(error);
        }
      }
    });
  });
}

/**
 * 同步获取数据
 */
export function getStorageSync<T = any>(key: string): T | null {
  try {
    const value = wx.getStorageSync(key);
    return value || null;
  } catch (error) {
    console.error(`获取数据失败 [${key}]:`, error);
    return null;
  }
}

/**
 * 删除数据
 */
export function removeStorage(key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    wx.removeStorage({
      key: key,
      success: () => resolve(),
      fail: (error: any) => {
        console.error(`删除数据失败 [${key}]:`, error);
        reject(error);
      }
    });
  });
}

/**
 * 同步删除数据
 */
export function removeStorageSync(key: string): boolean {
  try {
    wx.removeStorageSync(key);
    return true;
  } catch (error) {
    console.error(`删除数据失败 [${key}]:`, error);
    return false;
  }
}

/**
 * 清空所有数据
 */
export function clearStorage(): Promise<void> {
  return new Promise((resolve, reject) => {
    wx.clearStorage({
      success: () => resolve(),
      fail: (error: any) => {
        console.error('清空数据失败:', error);
        reject(error);
      }
    });
  });
}

/**
 * 同步清空所有数据
 */
export function clearStorageSync(): boolean {
  try {
    wx.clearStorageSync();
    return true;
  } catch (error) {
    console.error('清空数据失败:', error);
    return false;
  }
}

/**
 * 获取存储信息
 */
export function getStorageInfo(): Promise<WechatMiniprogram.GetStorageInfoSuccessCallbackOption> {
  return new Promise((resolve, reject) => {
    wx.getStorageInfo({
      success: (res: any) => resolve(res),
      fail: (error: any) => {
        console.error('获取存储信息失败:', error);
        reject(error);
      }
    });
  });
}

/**
 * 同步获取存储信息
 */
export function getStorageInfoSync(): WechatMiniprogram.GetStorageInfoSyncOption | null {
  try {
    return wx.getStorageInfoSync();
  } catch (error) {
    console.error('获取存储信息失败:', error);
    return null;
  }
}
