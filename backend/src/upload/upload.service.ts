import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import COS from 'cos-nodejs-sdk-v5';
import * as path from 'path';
import * as crypto from 'crypto';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly cosClient: COS;
  private readonly bucketName: string;
  private readonly region: string;
  private readonly cdnDomain: string;

  constructor(private readonly configService: ConfigService) {
    // 初始化腾讯云COS客户端
    this.cosClient = new COS({
      SecretId: this.configService.get<string>('TENCENT_SECRET_ID'),
      SecretKey: this.configService.get<string>('TENCENT_SECRET_KEY'),
      FileParallelLimit: 3, // 并发上传数
      ChunkParallelLimit: 8, // 分块并发数
      ChunkSize: 1024 * 1024 * 8, // 8MB分块
      SliceSize: 1024 * 1024 * 64, // 64MB启用分块上传
    });

    this.bucketName = this.configService.get<string>('COS_BUCKET_NAME') || 'default-bucket';
    this.region = this.configService.get<string>('COS_REGION', 'ap-beijing');
    this.cdnDomain = this.configService.get<string>('CDN_DOMAIN') || '';
  }

  /**
   * 生成预签名上传URL
   */
  async generatePresignedUploadUrl(
    fileName: string,
    fileType: string,
    fileSize: number,
    userId: string
  ): Promise<{
    uploadUrl: string;
    cdnUrl: string;
    key: string;
    policy: any;
  }> {
    try {
      // 验证文件类型
      this.validateFileType(fileType);
      
      // 验证文件大小 (最大100MB)
      if (fileSize > 100 * 1024 * 1024) {
        throw new BadRequestException('文件大小超过限制 (100MB)');
      }

      // 生成唯一的文件key
      const fileExtension = path.extname(fileName);
      const timestamp = Date.now();
      const hash = crypto.randomBytes(8).toString('hex');
      const key = `audio/${userId}/${timestamp}-${hash}${fileExtension}`;

      // 生成预签名URL
      const uploadUrl = this.cosClient.getObjectUrl({
        Bucket: this.bucketName,
        Region: this.region,
        Key: key,
        Sign: true,
        Expires: 3600, // 1小时有效期
        Method: 'PUT',
      });

      // 生成CDN访问URL
      const cdnUrl = this.cdnDomain 
        ? `https://${this.cdnDomain}/${key}`
        : `https://${this.bucketName}.cos.${this.region}.myqcloud.com/${key}`;

      // 设置上传策略
      const policy = {
        expiration: new Date(Date.now() + 3600 * 1000).toISOString(),
        conditions: [
          { bucket: this.bucketName },
          { key: key },
          ['content-length-range', 1, fileSize],
          ['starts-with', '$content-type', this.getContentTypePrefix(fileType)],
        ],
      };

      this.logger.log(`生成预签名上传URL: ${key} (${fileSize} bytes)`);

      return {
        uploadUrl,
        cdnUrl,
        key,
        policy,
      };

    } catch (error) {
      this.logger.error('生成预签名URL失败:', error);
      throw error;
    }
  }

  /**
   * 直接上传文件到COS
   */
  async uploadFile(
    fileBuffer: Buffer,
    fileName: string,
    fileType: string,
    userId: string
  ): Promise<{
    cdnUrl: string;
    key: string;
    size: number;
  }> {
    try {
      this.validateFileType(fileType);

      const fileExtension = path.extname(fileName);
      const timestamp = Date.now();
      const hash = crypto.randomBytes(8).toString('hex');
      const key = `audio/${userId}/${timestamp}-${hash}${fileExtension}`;

      // 上传文件
      const result = await this.cosClient.putObject({
        Bucket: this.bucketName,
        Region: this.region,
        Key: key,
        Body: fileBuffer,
        ContentType: fileType,
        ContentLength: fileBuffer.length,
        CacheControl: 'max-age=31536000', // 1年缓存
        // metadata: {
        //   'original-name': encodeURIComponent(fileName),
        //   'upload-time': timestamp.toString(),
        //   'user-id': userId,
        // },
      });

      const cdnUrl = this.cdnDomain 
        ? `https://${this.cdnDomain}/${key}`
        : `https://${this.bucketName}.cos.${this.region}.myqcloud.com/${key}`;

      this.logger.log(`文件上传成功: ${key} (${fileBuffer.length} bytes)`);

      return {
        cdnUrl,
        key,
        size: fileBuffer.length,
      };

    } catch (error) {
      this.logger.error('文件上传失败:', error);
      throw error;
    }
  }

  /**
   * 删除文件
   */
  async deleteFile(key: string): Promise<void> {
    try {
      await this.cosClient.deleteObject({
        Bucket: this.bucketName,
        Region: this.region,
        Key: key,
      });

      this.logger.log(`文件删除成功: ${key}`);

    } catch (error) {
      this.logger.error(`文件删除失败: ${key}`, error);
      throw error;
    }
  }

  /**
   * 批量删除文件
   */
  async deleteFiles(keys: string[]): Promise<{ 
    success: string[]; 
    failed: string[]; 
  }> {
    try {
      const deleteObjects = keys.map(key => ({ Key: key }));
      
      const result = await this.cosClient.deleteMultipleObject({
        Bucket: this.bucketName,
        Region: this.region,
        Objects: deleteObjects,
      });

      const success = result.Deleted?.map(item => item.Key) || [];
      const failed = result.Error?.map(item => item.Key) || [];

      this.logger.log(`批量删除完成: 成功 ${success.length}，失败 ${failed.length}`);

      return { success, failed };

    } catch (error) {
      this.logger.error('批量删除文件失败:', error);
      throw error;
    }
  }

  /**
   * 获取文件信息
   */
  async getFileInfo(key: string): Promise<{
    size: number;
    contentType: string;
    lastModified: Date;
    metadata: any;
  }> {
    try {
      const result = await this.cosClient.headObject({
        Bucket: this.bucketName,
        Region: this.region,
        Key: key,
      });

      return {
        size: parseInt(result.headers?.['content-length'] || '0'),
        contentType: result.headers?.['content-type'] || '',
        lastModified: new Date(result.headers?.['last-modified'] || ''),
        metadata: result.headers,
      };

    } catch (error) {
      this.logger.error(`获取文件信息失败: ${key}`, error);
      throw error;
    }
  }

  /**
   * 触发音频转码
   */
  async triggerAudioTranscode(
    sourceKey: string,
    targetFormats: ('mp3' | 'aac' | 'wav')[] = ['mp3', 'aac']
  ): Promise<{
    jobId: string;
    outputs: Array<{ format: string; key: string; cdnUrl: string }>;
  }> {
    try {
      // 生成转码任务ID
      const jobId = crypto.randomBytes(16).toString('hex');
      const outputs = [];

      for (const format of targetFormats) {
        const targetKey = sourceKey.replace(/\.[^.]+$/, `.${format}`);
        const cdnUrl = this.cdnDomain 
          ? `https://${this.cdnDomain}/${targetKey}`
          : `https://${this.bucketName}.cos.${this.region}.myqcloud.com/${targetKey}`;

        outputs.push({
          format,
          key: targetKey,
          cdnUrl,
        });
      }

      // TODO: 调用腾讯云音视频处理服务 (MPS)
      // 这里模拟转码任务创建，实际应调用MPS API
      this.logger.log(`音频转码任务创建: ${jobId}, 源文件: ${sourceKey}`);

      return {
        jobId,
        outputs,
      };

    } catch (error) {
      this.logger.error('触发音频转码失败:', error);
      throw error;
    }
  }

  /**
   * 获取转码任务状态
   */
  async getTranscodeStatus(jobId: string): Promise<{
    status: 'pending' | 'processing' | 'completed' | 'failed';
    progress: number;
    outputs?: Array<{ format: string; key: string; cdnUrl: string; status: string }>;
    error?: string;
  }> {
    try {
      // TODO: 调用腾讯云MPS API查询任务状态
      // 这里模拟状态查询
      
      // 模拟返回数据
      return {
        status: 'completed',
        progress: 100,
        outputs: [
          {
            format: 'mp3',
            key: `transcoded/${jobId}/output.mp3`,
            cdnUrl: `https://${this.cdnDomain}/transcoded/${jobId}/output.mp3`,
            status: 'success',
          },
          {
            format: 'aac',
            key: `transcoded/${jobId}/output.aac`,
            cdnUrl: `https://${this.cdnDomain}/transcoded/${jobId}/output.aac`,
            status: 'success',
          },
        ],
      };

    } catch (error) {
      this.logger.error(`获取转码状态失败: ${jobId}`, error);
      throw error;
    }
  }

  /**
   * 验证文件类型
   */
  private validateFileType(fileType: string): void {
    const allowedTypes = [
      'audio/mpeg',        // MP3
      'audio/wav',         // WAV
      'audio/aac',         // AAC
      'audio/flac',        // FLAC
      'audio/ogg',         // OGG
      'audio/mp4',         // M4A
      'audio/x-m4a',       // M4A
    ];

    if (!allowedTypes.includes(fileType)) {
      throw new BadRequestException(`不支持的文件类型: ${fileType}`);
    }
  }

  /**
   * 获取内容类型前缀
   */
  private getContentTypePrefix(fileType: string): string {
    if (fileType.startsWith('audio/')) {
      return 'audio/';
    }
    throw new BadRequestException(`不支持的文件类型前缀: ${fileType}`);
  }

  /**
   * 生成CDN刷新预热URLs
   */
  async refreshCdnCache(urls: string[]): Promise<{ 
    taskId: string; 
    refreshedUrls: string[]; 
  }> {
    try {
      // TODO: 调用腾讯云CDN刷新API
      const taskId = crypto.randomBytes(8).toString('hex');
      
      this.logger.log(`CDN刷新任务创建: ${taskId}, URLs: ${urls.length}`);
      
      return {
        taskId,
        refreshedUrls: urls,
      };

    } catch (error) {
      this.logger.error('CDN缓存刷新失败:', error);
      throw error;
    }
  }

  /**
   * 获取CDN访问统计
   */
  async getCdnStats(
    startTime: Date, 
    endTime: Date, 
    urls?: string[]
  ): Promise<{
    bandwidth: number;
    requests: number;
    hitRate: number;
    topUrls: Array<{ url: string; requests: number; bandwidth: number }>;
  }> {
    try {
      // TODO: 调用腾讯云CDN统计API
      
      // 模拟统计数据
      return {
        bandwidth: 1024 * 1024 * 100, // 100MB
        requests: 1000,
        hitRate: 95.5,
        topUrls: [
          {
            url: 'https://cdn.taijiao.com/audio/popular-music.mp3',
            requests: 250,
            bandwidth: 1024 * 1024 * 25,
          },
          {
            url: 'https://cdn.taijiao.com/audio/classical-collection.mp3',
            requests: 180,
            bandwidth: 1024 * 1024 * 18,
          },
        ],
      };

    } catch (error) {
      this.logger.error('获取CDN统计失败:', error);
      throw error;
    }
  }
}