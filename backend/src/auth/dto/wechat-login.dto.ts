import { IsNotEmpty, IsString } from 'class-validator';

export class WeChatLoginDto {
  @IsNotEmpty({ message: '微信登录码不能为空' })
  @IsString()
  code: string;
}

export class WeChatUserInfo {
  openid: string;
  unionid?: string;
  nickname?: string;
  avatarUrl?: string;
}

// 内部使用的完整微信响应数据
export interface WeChatApiResponse {
  openid: string;
  session_key: string; // 仅内部使用，不暴露
  unionid?: string;
  errcode?: number;
  errmsg?: string;
}
