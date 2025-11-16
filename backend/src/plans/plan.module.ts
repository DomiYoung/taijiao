import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlanController } from './plan.controller';
import { PlanService } from './plan.service';
import { Plan, PlanSchema } from './schemas/plan.schema';
import { ResourceModule } from '../resources/resource.module';

@Module({
  imports: [
    // 临时禁用MongoDB连接，使用Mock数据
    // MongooseModule.forFeature([
    //   { name: Plan.name, schema: PlanSchema }
    // ]),
    forwardRef(() => ResourceModule), // 处理循环依赖
  ],
  controllers: [PlanController],
  providers: [PlanService],
  exports: [PlanService], // 导出服务供其他模块使用
})
export class PlanModule {}