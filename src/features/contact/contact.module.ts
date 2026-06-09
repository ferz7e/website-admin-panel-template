import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { MailModule } from "../mail/mail.module";
import { ContactRateLimitService } from "./contact-rate-limit.service";
import { ContactRepository } from "./contact.repository";
import { ContactService } from "./contact.service";
import { ContactController } from "./contact.controller";

@Module({
  imports: [AuthModule, MailModule],
  providers: [ContactService, ContactRepository, ContactRateLimitService],
  controllers: [ContactController],
})
export class ContactModule {}
