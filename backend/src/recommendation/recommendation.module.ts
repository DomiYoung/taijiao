import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RecommendationController } from './recommendation.controller';
import { RecommendationService } from './recommendation.service';
import { RecommendationCacheService } from './recommendation-cache.service';
import { ResourceModule } from '../resources/resource.module';
import { PlanModule } from '../plans/plan.module';
import { MockModule } from '../mock/mock.module';
import { Resource, ResourceSchema } from '../resources/schemas/resource.schema';
import { Plan, PlanSchema } from '../plans/schemas/plan.schema';

@Module({
  imports: [
    // 临时禁用MongoDB连接，使用Mock数据
    // MongooseModule.forFeature([
    //   { name: Resource.name, schema: ResourceSchema },
    //   { name: Plan.name, schema: PlanSchema }
    // ]),
    MockModule,
    forwardRef(() => ResourceModule), // 避免循环依赖
    forwardRef(() => PlanModule),
  ],
  controllers: [RecommendationController],
  providers: [RecommendationService, RecommendationCacheService],
  exports: [RecommendationService, RecommendationCacheService],
})
export class RecommendationModule {}