import { Global, Module } from "@nestjs/common";
import { CatalogBloomService } from "./catalog-bloom.service.js";
import { CatalogCacheService } from "./catalog-cache.service.js";
import { RedisService } from "./redis.service.js";

@Global()
@Module({ providers: [RedisService, CatalogCacheService, CatalogBloomService], exports: [RedisService, CatalogCacheService, CatalogBloomService] })
export class RedisModule {}
