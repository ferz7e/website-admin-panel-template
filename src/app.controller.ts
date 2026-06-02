import { Controller, Get } from "@nestjs/common";

@Controller()
export class AppController {
  @Get("health")
  getHealth() {
    return {
      status: "ok",
      app: "web-institucional-adm-panel-template",
      timestamp: new Date().toISOString(),
    };
  }
}
