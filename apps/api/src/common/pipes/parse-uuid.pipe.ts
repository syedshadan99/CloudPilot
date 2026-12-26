import { BadRequestException, Injectable, type PipeTransform } from "@nestjs/common";

/** Matches PostgreSQL UUID syntax, including deterministic seeded IDs. */
export const UUID_SHAPE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ParseUuidPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (typeof value !== "string" || !UUID_SHAPE.test(value)) {
      throw new BadRequestException("Validation failed (uuid is expected)");
    }
    return value;
  }
}
