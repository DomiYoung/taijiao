import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { WeChatLoginDto } from './dto/wechat-login.dto';

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * 微信登录
   * POST /api/auth/login
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60000 } }) // 1分钟内最多5次登录尝试
  async login(@Body() wechatLoginDto: WeChatLoginDto) {
    return this.authService.wechatLogin(wechatLoginDto);
  }

  /**
   * 刷新 Token（可选）
   * POST /api/auth/refresh
   */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60000 } }) // 1分钟内最多10次刷新
  async refresh(@Body('token') token: string) {
    const newToken = await this.authService.refreshToken(token);
    return {
      access_token: newToken,
      token_type: 'Bearer',
    };
  }
}
