import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { timingSafeEqual } from "node:crypto";
import { AdminRepository } from "./admin.repository";

export interface AdminUser {
  uuid: string;
  user: string;
}

export interface CreateAdminResponse {
  message: string;
  user: AdminUser;
}

export interface DeleteAdminResponse {
  message: string;
  user: AdminUser;
}

const MIN_PASSWORD_LENGTH = 8;
const MAX_USER_LENGTH = 80;

@Injectable()
export class AdminService {
  constructor(private readonly adminRepository: AdminRepository) {}

  listAdmins() {
    return this.adminRepository.findAllAdmins();
  }

  async createAdmin(
    user: unknown,
    password: unknown,
    superuserPassword: unknown,
  ): Promise<CreateAdminResponse> {
    this.verifySuperuserPassword(superuserPassword);

    const cleanUser = this.cleanUser(user);
    const cleanPassword = this.cleanPassword(password);
    const existingAdmin = await this.adminRepository.findByUser(cleanUser);

    if (existingAdmin) {
      throw new ConflictException("El administrador ya existe.");
    }

    const passwordHash = await bcrypt.hash(cleanPassword, 10);

    try {
      const createdAdmin = await this.adminRepository.createAdmin(
        cleanUser,
        passwordHash,
      );

      return {
        message: "Administrador creado correctamente.",
        user: createdAdmin,
      };
    } catch (error) {
      if (isPrismaKnownRequestError(error, "P2002")) {
        throw new ConflictException("El administrador ya existe.");
      }

      throw error;
    }
  }

  async deleteAdmin(
    uuid: string,
    superuserPassword: unknown,
    currentAdminUuid: string,
  ): Promise<DeleteAdminResponse> {
    this.verifySuperuserPassword(superuserPassword);

    if (uuid === currentAdminUuid) {
      throw new BadRequestException(
        "No puedes eliminar el administrador actualmente autenticado.",
      );
    }

    const existingAdmin = await this.adminRepository.findByUuid(uuid);

    if (!existingAdmin) {
      throw new NotFoundException("Administrador no encontrado.");
    }

    const adminCount = await this.adminRepository.countAdmins();

    if (adminCount <= 1) {
      throw new BadRequestException(
        "No puedes eliminar el ultimo administrador.",
      );
    }

    let deletedAdmin: AdminUser;

    try {
      deletedAdmin = await this.adminRepository.deleteAdmin(uuid);
    } catch (error) {
      if (isPrismaKnownRequestError(error, "P2025")) {
        throw new NotFoundException("Administrador no encontrado.");
      }

      throw error;
    }

    return {
      message: "Administrador eliminado correctamente.",
      user: deletedAdmin,
    };
  }

  private cleanUser(value: unknown): string {
    if (typeof value !== "string") {
      throw new BadRequestException("El usuario es obligatorio.");
    }

    const cleanValue = value.trim();

    if (!cleanValue) {
      throw new BadRequestException("El usuario es obligatorio.");
    }

    if (cleanValue.length > MAX_USER_LENGTH) {
      throw new BadRequestException(
        `El usuario no puede superar ${MAX_USER_LENGTH} caracteres.`,
      );
    }

    return cleanValue;
  }

  private cleanPassword(value: unknown): string {
    if (typeof value !== "string") {
      throw new BadRequestException("La password es obligatoria.");
    }

    if (value.length < MIN_PASSWORD_LENGTH) {
      throw new BadRequestException(
        `La password debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      );
    }

    return value;
  }

  private verifySuperuserPassword(superuserPassword: unknown): void {
    const configuredPassword = process.env.SUPERUSER_PASSWORD;

    if (!configuredPassword) {
      throw new InternalServerErrorException(
        "SUPERUSER_PASSWORD no esta configurada.",
      );
    }

    if (typeof superuserPassword !== "string" || !superuserPassword) {
      throw new UnauthorizedException("Password de superusuario requerida.");
    }

    const configuredPasswordBuffer = Buffer.from(configuredPassword);
    const receivedPasswordBuffer = Buffer.from(superuserPassword);

    if (configuredPasswordBuffer.length !== receivedPasswordBuffer.length) {
      throw new UnauthorizedException("Password de superusuario incorrecta.");
    }

    if (!timingSafeEqual(configuredPasswordBuffer, receivedPasswordBuffer)) {
      throw new UnauthorizedException("Password de superusuario incorrecta.");
    }
  }
}

function isPrismaKnownRequestError(
  error: unknown,
  code: string,
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}
