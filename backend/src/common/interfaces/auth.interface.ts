// 认证相关接口定义
declare global {
  namespace Express {
    interface User {
      openid: string;
      nickname?: string;
      avatar?: string;
      role?: string;
    }
  }
}

export {}; // 使文件成为模块