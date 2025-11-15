import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  /**
   * 获取用户信息
   */
  @Get('info')
  async getUserInfo(@Request() req) {
    return this.userService.findOne(req.user.openid);
  }

  /**
   * 更新用户信息
   */
  @Put('info')
  async updateUserInfo(@Request() req, @Body() updateData: any) {
    return this.userService.update(req.user.openid, updateData);
  }

  /**
   * 更新孕期信息
   */
  @Put('pregnancy')
  async updatePregnancyInfo(
    @Request() req,
    @Body() data: { dueDate: string; mode: string },
  ) {
    const dueDate = new Date(data.dueDate);
    return this.userService.updatePregnancyInfo(
      req.user.openid,
      dueDate,
      data.mode,
    );
  }
}
