import { Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UserService {
  constructor(
    @Optional() @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {
    // 检查数据库连接状态
    if (!this.userModel) {
      console.log('UserService: 使用Mock数据模式（数据库不可用）');
    }
  }

  /**
   * 通过 openid 查找用户
   */
  async findByOpenid(openid: string): Promise<User | null> {
    if (!this.userModel) {
      // Mock数据模式
      return {
        openid,
        nickname: `Mock用户_${openid.slice(-4)}`,
        avatarUrl: 'https://mock.avatar.url/default.png',
        mode: 'dad',
        language: 'zh',
        reminderEnabled: true,
        reminderTime: '20:00',
        reminderDays: [1, 2, 3, 4, 5, 6, 0],
        totalDays: 0,
        totalDuration: 0,
        completedSessions: 0,
        lastLoginAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      } as User;
    }
    return this.userModel.findOne({ openid }).exec();
  }

  /**
   * 创建新用户
   */
  async create(userData: Partial<User>): Promise<User> {
    if (!this.userModel) {
      // Mock数据模式
      return {
        openid: userData.openid || 'mock-openid',
        nickname: userData.nickname || 'Mock用户',
        avatarUrl: userData.avatarUrl || 'https://mock.avatar.url/default.png',
        mode: userData.mode || 'dad',
        language: userData.language || 'zh',
        reminderEnabled: userData.reminderEnabled ?? true,
        reminderTime: userData.reminderTime || '20:00',
        reminderDays: userData.reminderDays || [1, 2, 3, 4, 5, 6, 0],
        totalDays: userData.totalDays || 0,
        totalDuration: userData.totalDuration || 0,
        completedSessions: userData.completedSessions || 0,
        lastLoginAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...userData,
      } as User;
    }
    const newUser = new this.userModel({
      ...userData,
      lastLoginAt: new Date(),
    });
    return newUser.save();
  }

  /**
   * 更新用户信息
   */
  async update(openid: string, updateData: Partial<User>): Promise<User> {
    if (!this.userModel) {
      // Mock数据模式
      const mockUser = await this.findByOpenid(openid);
      if (!mockUser) {
        throw new NotFoundException('用户不存在');
      }
      return {
        ...mockUser,
        ...updateData,
        updatedAt: new Date(),
      } as User;
    }

    const user = await this.userModel
      .findOneAndUpdate({ openid }, updateData, { new: true })
      .exec();

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    return user;
  }

  /**
   * 更新最后登录时间
   */
  async updateLastLogin(openid: string): Promise<void> {
    if (!this.userModel) {
      // Mock数据模式 - 无需实际更新
      return;
    }
    await this.userModel
      .findOneAndUpdate({ openid }, { lastLoginAt: new Date() })
      .exec();
  }

  /**
   * 获取用户详情
   */
  async findOne(openid: string): Promise<User> {
    if (!this.userModel) {
      // Mock数据模式
      const user = await this.findByOpenid(openid);
      if (!user) {
        throw new NotFoundException('用户不存在');
      }
      return user;
    }

    const user = await this.userModel.findOne({ openid }).exec();
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    return user;
  }

  /**
   * 更新孕期信息
   */
  async updatePregnancyInfo(
    openid: string,
    dueDate: Date,
    mode: string,
  ): Promise<User> {
    // 计算孕周
    const now = new Date();
    const totalDays = 280; // 40周 = 280天
    const daysToGo = Math.floor(
      (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
    const daysPregnant = totalDays - daysToGo;
    const currentWeek = Math.floor(daysPregnant / 7);
    const currentDay = daysPregnant % 7;

    return this.update(openid, {
      dueDate,
      mode,
      currentWeek,
      currentDay,
    });
  }

  /**
   * 更新用户统计数据
   */
  async updateStats(
    openid: string,
    totalDays: number,
    totalDuration: number,
    completedSessions: number,
  ): Promise<User> {
    return this.update(openid, {
      totalDays,
      totalDuration,
      completedSessions,
    });
  }
}
