import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ResourceController } from './resource.controller';
import { ResourceService } from './resource.service';
import { Resource, ResourceSchema } from './schemas/resource.schema';
import { MockModule } from '../mock/mock.module';

@Module({
  imports: [
    // 临时禁用MongoDB连接，使用Mock数据
    // MongooseModule.forFeature([
    //   { name: Resource.name, schema: ResourceSchema }
    // ]),
    MockModule, // 添加MockModule支持
  ],
  controllers: [ResourceController],
  providers: [ResourceService],
  exports: [ResourceService], // 导出服务供其他模块使用
})
export class ResourceModule {}