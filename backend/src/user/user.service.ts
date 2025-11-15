import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
  ) {}

  /**
   * 通过 openid 查找用户
   */
  async findByOpenid(openid: string): Promise<User | null> {
    return this.userModel.findOne({ openid }).exec();
  }

  /**
   * 创建新用户
   */
  async create(userData: Partial<User>): Promise<User> {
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
    await this.userModel
      .findOneAndUpdate({ openid }, { lastLoginAt: new Date() })
      .exec();
  }

  /**
   * 获取用户详情
   */
  async findOne(openid: string): Promise<User> {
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
