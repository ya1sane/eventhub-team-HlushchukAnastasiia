import { ArgumentMetadata, Injectable, PipeTransform } from "@nestjs/common";
import { RequestValidationFailed } from "../problem/domain-errors";
import type { ZodDtoClass } from "./zod-dto";

const hasZodSchema = (dto: unknown): dto is ZodDtoClass =>
  typeof dto === "function" && "zodSchema" in dto;

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    const dto: unknown = metadata.metatype;
    if (!hasZodSchema(dto)) return value;
    const result = dto.zodSchema.safeParse(value);
    if (result.success) return result.data;
    throw new RequestValidationFailed(
      result.error.issues.map((i) => ({
        field: i.path.join(".") || "(корінь)",
        code: i.code,
        message: i.message,
      })),
    );
  }
}
