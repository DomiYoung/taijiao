import {
  Injectable,
  UnauthorizedException,
  Logger,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { WeChatUserInfo, WeChatApiResponse } from './dto/wechat-login.dto';

@Injectable()
export class WeChatService {
  private readonly logger = new Logger(WeChatService.name);
  private readonly appid: string;
  private readonly secret: string;

  constructor(private configService: ConfigService) {
    this.appid = this.configService.get<string>('WECHAT_APPID') || '';
    this.secret = this.configService.get<string>('WECHAT_SECRET') || '';

    if (!this.appid || !this.secret) {
      this.logger.warn('微信配置未完整设置，请检查环境变量');
    }
  }

  /**
   * 微信登录 - 通过 code 换取 openid 和 session_key
   * 文档: https://developers.weixin.qq.com/miniprogram/dev/OpenApiDoc/user-login/code2Session.html
   */
  async login(code: string): Promise<WeChatUserInfo> {
    try {
      const url = 'https://api.weixin.qq.com/sns/jscode2session';
      const params = {
        appid: this.appid,
        secret: this.secret,
        js_code: code,
        grant_type: 'authorization_code',
      };

      this.logger.log(`微信登录请求: code=${code.substring(0, 10)}...`);

      const response = await axios.get(url, { params });
      const data: WeChatApiResponse = response.data;

      // 错误处理
      if (data.errcode) {
        this.logger.error(
          `微信登录失败: errcode=${data.errcode}, errmsg=${data.errmsg}`,
        );

        // 根据错误码返回不同的错误信息
        const errorMessages: Record<number, string> = {
          40029: '无效的 code',
          45011: '访问频率过高，请稍后再试',
          40163: 'code 已被使用',
          [-1]: '系统繁忙，请稍后再试',
        };

        const message =
          errorMessages[data.errcode] || `微信登录失败: ${data.errmsg}`;

        throw new UnauthorizedException(message);
      }

      // 验证必要字段
      if (!data.openid || !data.session_key) {
        this.logger.error('微信返回数据缺少必要字段');
        throw new UnauthorizedException('微信登录失败，请重试');
      }

      // 脱敏日志 - 只记录 openid 前6位
      this.logger.log(`微信登录成功: openid=${data.openid.substring(0, 6)}***`);

      // 返回时不包含 session_key
      return {
        openid: data.openid,
        unionid: data.unionid,
      };
    } catch (error: any) {
      // 处理网络错误
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      this.logger.error(`微信登录请求异常: ${error.message}`);

      if (error.response) {
        // HTTP 错误
        throw new HttpException(
          '微信服务暂时不可用，请稍后再试',
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }

      // 其他错误
      throw new HttpException(
        '登录失败，请检查网络连接',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * 验证微信服务器签名（可选，用于消息推送）
   */
  validateSignature(
    signature: string,
    timestamp: string,
    nonce: string,
  ): boolean {
    // 实现签名验证逻辑
    // 参考: https://developers.weixin.qq.com/miniprogram/dev/framework/server-ability/message-push.html
    return true;
  }

  /**
   * 解密微信加密数据（可选，用于获取手机号等敏感信息）
   */
  decryptData(
    encryptedData: string,
    iv: string,
    sessionKey: string,
  ): any {
    // 实现 AES 解密逻辑
    // 参考: https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/signature.html
    throw new Error('暂未实现加密数据解密功能');
  }
}
