import { BadRequestException } from "@nestjs/common";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function assertUuid(value: string, fieldName = "uuid"): string {
  if (!UUID_PATTERN.test(value)) {
    throw new BadRequestException(
      `El parametro ${fieldName} debe ser un uuid valido.`,
    );
  }

  return value;
}

export function assertOptionalUuid(
  value: string | undefined,
  fieldName = "uuid",
): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  return assertUuid(value, fieldName);
}
