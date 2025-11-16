import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import '../common/interfaces/auth.interface'; // 导入认证接口扩展
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  // 辅助方法：获取用户ID
  private getUserId(req: ExpressRequest): string {
    if (!req.user) {
      throw new BadRequestException('用户认证信息缺失');
    }
    return this.getUserId(req);
  }

  /**
   * 获取用户信息
   */
  @Get('info')
  async getUserInfo(@Request() req: ExpressRequest) {
    return this.userService.findOne(this.getUserId(req));
  }

  /**
   * 更新用户信息
   */
  @Put('info')
  async updateUserInfo(@Request() req: ExpressRequest, @Body() updateData: any) {
    return this.userService.update(this.getUserId(req), updateData);
  }

  /**
   * 更新孕期信息
   */
  @Put('pregnancy')
  async updatePregnancyInfo(
    @Request() req: ExpressRequest,
    @Body() data: { dueDate: string; mode: string },
  ) {
    const dueDate = new Date(data.dueDate);
    return this.userService.updatePregnancyInfo(
      this.getUserId(req),
      dueDate,
      data.mode,
    );
  }
}
