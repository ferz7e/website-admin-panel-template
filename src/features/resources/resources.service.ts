import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";

export type ResourceItemPayload = {
  codeKey?: unknown;
  description?: unknown;
  imageUrl?: unknown;
  metadata?: unknown;
  name?: unknown;
  order?: unknown;
  value?: unknown;
  visible?: unknown;
};

const MAX_KEY_LENGTH = 120;
const MAX_TEXT_LENGTH = 500;
const KEY_PATTERN = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

@Injectable()
export class ResourcesService {
  constructor(private readonly prisma: PrismaService) {}

  getPublicResources(key?: string) {
    const cleanKey = key ? this.cleanKey(key) : undefined;

    return this.prisma.resource.findMany({
      where: {
        visible: true,
        ...(cleanKey ? { key: cleanKey } : {}),
      },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        items: {
          where: {
            visible: true,
          },
          orderBy: [{ order: "asc" }, { name: "asc" }],
        },
      },
    });
  }

  async getPublicItems(key: string) {
    const resource = await this.findResourceByKey(this.cleanKey(key));

    if (!resource?.visible) {
      return [];
    }

    return this.prisma.resourceItem.findMany({
      where: {
        resourceUuid: resource.uuid,
        visible: true,
      },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    });
  }

  getAdminResources() {
    return this.prisma.resource.findMany({
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        items: {
          orderBy: [{ order: "asc" }, { name: "asc" }],
        },
      },
    });
  }

  async getAdminItems(key: string) {
    const resource = await this.ensureResource(this.cleanKey(key));

    return this.prisma.resourceItem.findMany({
      where: {
        resourceUuid: resource.uuid,
      },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    });
  }

  async createItem(key: string, payload: ResourceItemPayload) {
    const resource = await this.ensureResource(this.cleanKey(key));

    return this.prisma.resourceItem.create({
      data: {
        resourceUuid: resource.uuid,
        ...this.cleanCreatePayload(payload),
      },
    });
  }

  async updateItem(uuid: string, payload: ResourceItemPayload) {
    await this.assertItemExists(uuid);

    return this.prisma.resourceItem.update({
      where: {
        uuid,
      },
      data: this.cleanUpdatePayload(payload),
    });
  }

  async deleteItem(uuid: string) {
    await this.assertItemExists(uuid);

    return this.prisma.resourceItem.delete({
      where: {
        uuid,
      },
    });
  }

  private findResourceByKey(key: string) {
    return this.prisma.resource.findUnique({
      where: {
        key,
      },
    });
  }

  private ensureResource(key: string) {
    return this.prisma.resource.upsert({
      create: {
        key,
        name: this.getResourceName(key),
      },
      update: {},
      where: {
        key,
      },
    });
  }

  private async assertItemExists(uuid: string) {
    const item = await this.prisma.resourceItem.findUnique({
      where: {
        uuid,
      },
    });

    if (!item) {
      throw new NotFoundException("Recurso no encontrado.");
    }

    return item;
  }

  private cleanCreatePayload(
    payload: ResourceItemPayload,
  ): Omit<Prisma.ResourceItemUncheckedCreateInput, "resourceUuid"> {
    return {
      codeKey: this.cleanOptionalKey(payload.codeKey),
      description: this.cleanOptionalText(payload.description, MAX_TEXT_LENGTH),
      imageUrl: this.cleanOptionalText(payload.imageUrl, MAX_TEXT_LENGTH),
      metadata: this.cleanOptionalMetadata(payload.metadata),
      name: this.cleanRequiredText(payload.name, "nombre", MAX_KEY_LENGTH),
      order: this.cleanOptionalOrder(payload.order, 0),
      value: this.cleanOptionalText(payload.value, MAX_TEXT_LENGTH),
      visible: this.cleanOptionalBoolean(payload.visible, true),
    };
  }

  private cleanUpdatePayload(
    payload: ResourceItemPayload,
  ): Prisma.ResourceItemUpdateInput {
    const data: Prisma.ResourceItemUpdateInput = {};

    if (payload.codeKey !== undefined) {
      data.codeKey = this.cleanOptionalKey(payload.codeKey);
    }

    if (payload.description !== undefined) {
      data.description = this.cleanOptionalText(
        payload.description,
        MAX_TEXT_LENGTH,
      );
    }

    if (payload.imageUrl !== undefined) {
      data.imageUrl = this.cleanOptionalText(payload.imageUrl, MAX_TEXT_LENGTH);
    }

    if (payload.metadata !== undefined) {
      data.metadata = this.cleanOptionalMetadata(payload.metadata);
    }

    if (payload.name !== undefined) {
      data.name = this.cleanRequiredText(
        payload.name,
        "nombre",
        MAX_KEY_LENGTH,
      );
    }

    if (payload.order !== undefined) {
      data.order = this.cleanOptionalOrder(payload.order);
    }

    if (payload.value !== undefined) {
      data.value = this.cleanOptionalText(payload.value, MAX_TEXT_LENGTH);
    }

    if (payload.visible !== undefined) {
      data.visible = this.cleanOptionalBoolean(payload.visible);
    }

    if (!Object.keys(data).length) {
      throw new BadRequestException(
        "Debe enviar al menos un campo para actualizar.",
      );
    }

    return data;
  }

  private cleanKey(value: unknown) {
    const cleanValue = this.cleanRequiredText(value, "key", MAX_KEY_LENGTH);

    if (!KEY_PATTERN.test(cleanValue)) {
      throw new NotFoundException("Recurso no encontrado.");
    }

    return cleanValue;
  }

  private cleanOptionalKey(value: unknown) {
    if (value === undefined || value === null || value === "") {
      return null;
    }

    const cleanValue = this.cleanRequiredText(value, "codeKey", MAX_KEY_LENGTH);

    if (!KEY_PATTERN.test(cleanValue)) {
      throw new BadRequestException(
        "El campo codeKey solo puede usar minusculas, numeros, puntos y guiones.",
      );
    }

    return cleanValue;
  }

  private cleanRequiredText(
    value: unknown,
    fieldName: string,
    maxLength: number,
  ) {
    if (typeof value !== "string") {
      throw new BadRequestException(`El campo ${fieldName} es obligatorio.`);
    }

    const cleanValue = value.trim();

    if (!cleanValue) {
      throw new BadRequestException(`El campo ${fieldName} es obligatorio.`);
    }

    if (cleanValue.length > maxLength) {
      throw new BadRequestException(
        `El campo ${fieldName} no puede superar ${maxLength} caracteres.`,
      );
    }

    return cleanValue;
  }

  private cleanOptionalText(value: unknown, maxLength: number) {
    if (value === undefined || value === null || value === "") {
      return null;
    }

    return this.cleanRequiredText(value, "valor", maxLength);
  }

  private cleanOptionalMetadata(
    value: unknown,
  ): Prisma.InputJsonValue | typeof Prisma.JsonNull {
    if (value === undefined || value === null || value === "") {
      return Prisma.JsonNull;
    }

    if (typeof value === "string") {
      try {
        return JSON.parse(value) as Prisma.InputJsonValue;
      } catch {
        throw new BadRequestException(
          "El campo metadata debe ser JSON valido.",
        );
      }
    }

    if (typeof value === "object") {
      return value as Prisma.InputJsonValue;
    }

    throw new BadRequestException("El campo metadata debe ser JSON valido.");
  }

  private cleanOptionalBoolean(value: unknown, defaultValue?: boolean) {
    if (value === undefined || value === null || value === "") {
      if (defaultValue === undefined) {
        throw new BadRequestException("El campo visible es obligatorio.");
      }

      return defaultValue;
    }

    if (typeof value === "boolean") {
      return value;
    }

    if (value === "true") {
      return true;
    }

    if (value === "false") {
      return false;
    }

    throw new BadRequestException("El campo visible debe ser booleano.");
  }

  private cleanOptionalOrder(value: unknown, defaultValue?: number) {
    if (value === undefined || value === null || value === "") {
      if (defaultValue === undefined) {
        throw new BadRequestException("El campo orden es obligatorio.");
      }

      return defaultValue;
    }

    const order = Number(value);

    if (!Number.isInteger(order) || order < 0) {
      throw new BadRequestException(
        "El campo orden debe ser un entero positivo.",
      );
    }

    return order;
  }

  private getResourceName(key: string) {
    return key
      .split(/[.-]/)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }
}
