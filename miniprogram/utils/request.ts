/**
 * HTTP 请求工具
 * 封装微信小程序的 wx.request API
 */

interface RequestOptions {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  data?: any;
  header?: Record<string, string>;
  timeout?: number;
}

interface RequestResponse<T = any> {
  code: number;
  message: string;
  data: T;
}

/**
 * 获取 base URL
 */
function getBaseURL(): string {
  const app = getApp<any>();
  return app.globalData.baseURL || 'https://api.example.com';
}

/**
 * 获取认证 token
 */
function getAuthToken(): string {
  const app = getApp<any>();
  return app.globalData.token || wx.getStorageSync('token') || '';
}

/**
 * 发起 HTTP 请求
 */
export function request<T = any>(options: RequestOptions): Promise<T> {
  const {
    url,
    method = 'GET',
    data = {},
    header = {},
    timeout = 10000
  } = options;

  const baseURL = getBaseURL();
  const token = getAuthToken();

  return new Promise((resolve, reject) => {
    wx.request({
      url: baseURL + url,
      method: method,
      data: data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
        ...header
      },
      timeout: timeout,
      success: (res: any) => {
        const response = res.data as RequestResponse<T>;

        // 处理业务错误
        if (response.code !== 200) {
          wx.showToast({
            title: response.message || '请求失败',
            icon: 'none'
          });
          reject(new Error(response.message || '请求失败'));
          return;
        }

        resolve(response.data);
      },
      fail: (error: any) => {
        console.error('请求失败:', error);

        // 处理网络错误
        let message = '网络请求失败';
        if (error.errMsg) {
          if (error.errMsg.includes('timeout')) {
            message = '请求超时，请检查网络';
          } else if (error.errMsg.includes('fail')) {
            message = '网络连接失败';
          }
        }

        wx.showToast({
          title: message,
          icon: 'none'
        });

        reject(error);
      }
    });
  });
}

/**
 * GET 请求
 */
export function get<T = any>(url: string, data?: any): Promise<T> {
  return request<T>({
    url,
    method: 'GET',
    data
  });
}

/**
 * POST 请求
 */
export function post<T = any>(url: string, data?: any): Promise<T> {
  return request<T>({
    url,
    method: 'POST',
    data
  });
}

/**
 * PUT 请求
 */
export function put<T = any>(url: string, data?: any): Promise<T> {
  return request<T>({
    url,
    method: 'PUT',
    data
  });
}

/**
 * DELETE 请求
 */
export function del<T = any>(url: string, data?: any): Promise<T> {
  return request<T>({
    url,
    method: 'DELETE',
    data
  });
}

/**
 * 文件上传
 */
export function uploadFile(filePath: string, name: string = 'file'): Promise<any> {
  const baseURL = getBaseURL();
  const token = getAuthToken();

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: baseURL + '/api/upload',
      filePath: filePath,
      name: name,
      header: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success: (res: any) => {
        const data = JSON.parse(res.data);
        if (data.code === 200) {
          resolve(data.data);
        } else {
          reject(new Error(data.message || '上传失败'));
        }
      },
      fail: (error: any) => {
        console.error('上传失败:', error);
        reject(error);
      }
    });
  });
}
