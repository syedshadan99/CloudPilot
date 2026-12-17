import { plainToInstance } from "class-transformer";
import {
  IsEnum,
  IsInt,
  IsIn,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from "class-validator";

export enum Environment {
  Development = "development",
  Production = "production",
  Test = "test",
}

export class EnvironmentVariables {
  @IsEnum(Environment)
  NODE_ENV: Environment = Environment.Development;

  @IsInt()
  @Min(1)
  @Max(65535)
  API_PORT: number = 3000;

  @IsString()
  @MinLength(1)
  API_HOST: string = "127.0.0.1";

  @IsString()
  @MinLength(1)
  PGHOST: string = "127.0.0.1";

  @IsInt()
  @Min(1)
  @Max(65535)
  PGPORT: number = 5432;

  @IsString()
  @MinLength(1)
  PGDATABASE: string = "cloudpilot";

  @IsString()
  @MinLength(1)
  PGUSER: string = "cloudpilot";

  @IsString()
  PGPASSWORD: string = "";

  @IsString()
  CORS_ORIGIN: string = "http://localhost:5173";

  @IsInt()
  @Min(300)
  SESSION_TTL_SECONDS: number = 604800;

  @IsInt()
  @Min(60)
  SESSION_IDLE_SECONDS: number = 86400;

  @IsString()
  @MinLength(1)
  SESSION_COOKIE_NAME: string = "cloudpilot_session";

  @IsIn(["true", "false"])
  SESSION_COOKIE_SECURE: string = "false";

  @IsIn(["strict", "lax", "none"])
  SESSION_COOKIE_SAME_SITE: "strict" | "lax" | "none" = "lax";

  @IsString()
  @MinLength(32)
  CSRF_SECRET: string = "cloudpilot-development-csrf-secret-change-me";

  @IsInt()
  @Min(10)
  @Max(15)
  PASSWORD_BCRYPT_ROUNDS: number = 12;

  @IsInt()
  @Min(300)
  VERIFICATION_TOKEN_TTL_SECONDS: number = 86400;

  @IsInt()
  @Min(300)
  PASSWORD_RESET_TOKEN_TTL_SECONDS: number = 3600;

  @IsIn(["capture", "disabled"])
  EMAIL_DELIVERY_MODE: "capture" | "disabled" = "capture";

  @IsIn(["true", "false"])
  CP_REDIS_ENABLED: string = "false";

  @IsIn(["true", "false"])
  CP_CACHE_ENABLED: string = "false";

  @IsIn(["true", "false"])
  CP_BLOOM_ENABLED: string = "false";

  @IsIn(["shadow"])
  CP_BLOOM_MODE: "shadow" = "shadow";

  @IsString()
  CP_REDIS_URL: string = "redis://127.0.0.1:6379";

  @IsInt()
  @Min(50)
  @Max(5000)
  CP_REDIS_TIMEOUT_MS: number = 250;

  @IsInt()
  @Min(1)
  @Max(3600)
  CP_CATALOG_CACHE_TTL_SECONDS: number = 45;

  @IsInt()
  @Min(0)
  @Max(1)
  TRUST_PROXY_HOPS: number = 0;
}

export function validate(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, {
    skipMissingProperties: false,
    whitelist: true,
  });

  if (errors.length > 0) {
    const messages = errors
      .map((e) => Object.values(e.constraints ?? {}).join(", "))
      .join("\n  ");
    throw new Error(`Environment validation failed:\n  ${messages}`);
  }

  if (validated.NODE_ENV === Environment.Production) {
    if (validated.CSRF_SECRET === "cloudpilot-development-csrf-secret-change-me") {
      throw new Error("CSRF_SECRET must be explicitly configured in production");
    }
    if (validated.SESSION_COOKIE_SECURE !== "true") {
      throw new Error("SESSION_COOKIE_SECURE=true is required in production");
    }
    if (validated.EMAIL_DELIVERY_MODE !== "disabled") {
      throw new Error("A real email delivery adapter must replace capture mode in production");
    }
  }

  if (validated.SESSION_COOKIE_SAME_SITE === "none" && validated.SESSION_COOKIE_SECURE !== "true") {
    throw new Error("SameSite=None session cookies require Secure=true");
  }
  if (validated.SESSION_COOKIE_NAME.startsWith("__Host-") && validated.SESSION_COOKIE_SECURE !== "true") {
    throw new Error("__Host- session cookies require Secure=true");
  }
  if ((validated.CP_CACHE_ENABLED === "true" || validated.CP_BLOOM_ENABLED === "true") && validated.CP_REDIS_ENABLED !== "true") {
    throw new Error("CP_REDIS_ENABLED=true is required when cache or Bloom is enabled");
  }
  if (validated.CP_REDIS_ENABLED === "true") {
    try {
      const redisUrl = new URL(validated.CP_REDIS_URL);
      if (redisUrl.protocol !== "redis:" && redisUrl.protocol !== "rediss:") throw new Error("unsupported protocol");
    } catch {
      throw new Error("CP_REDIS_URL must be a redis:// or rediss:// URL when Redis is enabled");
    }
  }

  return validated;
}
