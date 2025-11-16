import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import { WeChatService } from './wechat.service';
import { WeChatLoginDto } from './dto/wechat-login.dto';

export interface JwtPayload {
  openid: string;
  sub: string; // user id
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: {
    openid: string;
    nickname?: string;
    avatarUrl?: string;
    isNewUser: boolean;
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private userService: UserService,
    private wechatService: WeChatService,
    private jwtService: JwtService,
  ) {}

  /**
   * 微信登录主流程
   */
  async wechatLogin(wechatLoginDto: WeChatLoginDto): Promise<LoginResponse> {
    const { code } = wechatLoginDto;

    try {
      // 1. 通过 code 换取微信 session
      this.logger.log('开始微信登录流程');
      const wechatUser = await this.wechatService.login(code);

      // 2. 查找或创建用户
      let user = await this.userService.findByOpenid(wechatUser.openid);
      let isNewUser = false;

      if (!user) {
        // 新用户，创建账号
        this.logger.log(`创建新用户: openid=${wechatUser.openid.substring(0, 6)}***`);
        user = await this.userService.create({
          openid: wechatUser.openid,
          unionid: wechatUser.unionid,
          nickname: wechatUser.nickname,
          avatarUrl: wechatUser.avatarUrl,
        });
        isNewUser = true;
      } else {
        // 老用户，更新最后登录时间
        this.logger.log(`用户登录: openid=${wechatUser.openid.substring(0, 6)}***`);
        try {
          await this.userService.updateLastLogin(wechatUser.openid);
        } catch (error) {
          this.logger.warn(`更新登录时间失败: ${error.message}`);
        }
      }

      // 3. 生成 JWT token
      const token = await this.generateToken(user.openid, (user as any)._id.toString());

      this.logger.log(`登录成功: openid=${wechatUser.openid.substring(0, 6)}***`);

      // 4. 返回登录响应
      return {
        access_token: token,
        token_type: 'Bearer',
        expires_in: 7 * 24 * 60 * 60, // 7天（秒）
        user: {
          openid: user.openid,
          nickname: user.nickname,
          avatarUrl: user.avatarUrl,
          isNewUser,
        },
      };
    } catch (error) {
      this.logger.error(`登录失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 生成 JWT Token
   */
  async generateToken(openid: string, userId: string): Promise<string> {
    const payload: JwtPayload = {
      openid,
      sub: userId,
    };

    return this.jwtService.sign(payload);
  }

  /**
   * 验证 JWT Token
   */
  async validateToken(payload: JwtPayload): Promise<any> {
    try {
      const user = await this.userService.findByOpenid(payload.openid);

      if (!user) {
        throw new UnauthorizedException('用户不存在');
      }

      return {
        openid: user.openid,
        userId: (user as any)._id,
      };
    } catch (error) {
      this.logger.error(`Token 验证失败: ${error.message}`);
      throw new UnauthorizedException('无效的访问令牌');
    }
  }

  /**
   * 刷新 Token（可选功能）
   */
  async refreshToken(oldToken: string): Promise<string> {
    try {
      const payload = this.jwtService.verify(oldToken);
      const newToken = await this.generateToken(payload.openid, payload.sub);
      return newToken;
    } catch (error) {
      throw new UnauthorizedException('Token 刷新失败');
    }
  }
}
