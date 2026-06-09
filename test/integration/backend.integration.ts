import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import * as assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { randomUUID } from "node:crypto";
import * as bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import request = require("supertest");
import { AppModule } from "../../src/app.module";
import { PrismaService } from "../../src/prisma/prisma.service";

const ids = {
  admin: "11111111-1111-4111-8111-111111111111",
  otherAdmin: "22222222-2222-4222-8222-222222222222",
  message: "33333333-3333-4333-8333-333333333333",
  pinnedMessage: "44444444-4444-4444-8444-444444444444",
  contactPage: "55555555-5555-4555-8555-555555555555",
  hiddenPage: "66666666-6666-4666-8666-666666666666",
  normalPage: "77777777-7777-4777-8777-777777777777",
  contactSection: "88888888-8888-4888-8888-888888888888",
  hiddenSection: "99999999-9999-4999-8999-999999999999",
  normalSection: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
};

const validMissingUuid = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("backend endpoints integration", () => {
  let app: INestApplication;
  let prisma: FakePrismaService;
  let agent: TestClient;
  let authCookie = "";

  beforeEach(async () => {
    process.env.JWT_SECRET = "integration-test-jwt-secret";
    process.env.SUPERUSER_PASSWORD = "super-secret";
    delete process.env.MAIL_HOST;
    delete process.env.MAIL_PORT;
    delete process.env.MAIL_SECURE;
    delete process.env.MAIL_FROM_NAME;
    delete process.env.MAIL_USER;
    delete process.env.MAIL_PASS;
    delete process.env.MAIL_TO;
    delete process.env.TRUST_PROXY;

    prisma = await FakePrismaService.createSeeded();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    await app.init();
    await app.listen(0, "127.0.0.1");

    agent = createTestClient(app.getHttpServer(), () => authCookie);
  });

  afterEach(async () => {
    await app.close();
  });

  const loginAsAdmin = async () => {
    await login(agent, (cookie) => {
      authCookie = cookie;
    });
  };

  it("serves public health and public structure endpoints", async () => {
    await agent
      .get("/api/health")
      .expect(200)
      .expect(({ body }) => {
        assert.equal(body.status, "ok");
      });

    await agent
      .get("/api/public/structure")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(
          body.pages.map((page: { uuid: string }) => page.uuid),
          [ids.contactPage, ids.normalPage],
        );
        assert.deepEqual(
          body.pages[0].sections.map(
            (section: { uuid: string }) => section.uuid,
          ),
          [ids.contactSection],
        );
      });

    await agent
      .get(`/api/public/structure?uuid=${ids.hiddenPage}`)
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(body.pages, []);
      });

    await agent.get("/api/public/structure?uuid=not-a-uuid").expect(400);

    await agent
      .get("/api/public/resources")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(body, []);
      });
  });

  it("rejects protected endpoints without an active session", async () => {
    await agent.get("/api/auth/me").expect(401);
    await agent.post("/api/auth/logout").expect(401);
    await agent.get("/api/admins").expect(401);
    await agent.post("/api/admins").send({}).expect(401);
    await agent.delete(`/api/admins/${ids.otherAdmin}`).send({}).expect(401);
    await agent.get("/api/pages").expect(401);
    await agent.post("/api/pages").send({}).expect(401);
    await agent.patch(`/api/pages/${ids.normalPage}`).send({}).expect(401);
    await agent.delete(`/api/pages/${ids.normalPage}`).expect(401);
    await agent.get(`/api/pages/${ids.normalPage}/sections`).expect(401);
    await agent
      .post(`/api/pages/${ids.normalPage}/sections`)
      .send({})
      .expect(401);
    await agent
      .patch(`/api/sections/${ids.normalSection}`)
      .send({})
      .expect(401);
    await agent.delete(`/api/sections/${ids.normalSection}`).expect(401);
    await agent.get("/api/contact/messages").expect(401);
    await agent.get(`/api/contact/messages/${ids.message}`).expect(401);
    await agent.delete(`/api/contact/messages/${ids.message}`).expect(401);
    await agent
      .patch(`/api/contact/messages/${ids.message}/pin`)
      .send({ pinned: true })
      .expect(401);
    await agent.get("/api/resources").expect(401);
    await agent.get("/api/resources/customers/items").expect(401);
    await agent.post("/api/resources/customers/items").send({}).expect(401);
    await agent
      .patch(`/api/resources/items/${validMissingUuid}`)
      .send({})
      .expect(401);
    await agent.delete(`/api/resources/items/${validMissingUuid}`).expect(401);
  });

  it("handles auth login, me and logout with HTTP-only cookie sessions", async () => {
    await agent
      .post("/api/auth/login")
      .send({ user: "admin", password: "wrong" })
      .expect(401);

    await loginAsAdmin();

    await agent
      .get("/api/auth/me")
      .expect(200)
      .expect(({ body }) => {
        assert.equal(body.user.uuid, ids.admin);
        assert.equal(body.user.user, "admin");
        assert.ok(body.session.uuid);
      });

    await agent
      .post("/api/auth/logout")
      .expect(200)
      .expect(({ body }) => {
        assert.equal(body.message, "Sesion cerrada correctamente.");
      });

    await agent.get("/api/auth/me").expect(401);
  });

  it("rate limits failed login attempts per client address", async () => {
    for (let index = 0; index < 2; index += 1) {
      await agent
        .post("/api/auth/login")
        .send({ user: "admin", password: "wrong" })
        .expect(401);
    }

    await loginAsAdmin();
    authCookie = "";

    for (let index = 0; index < 10; index += 1) {
      await agent
        .post("/api/auth/login")
        .send({ user: "admin", password: "wrong" })
        .expect(401);
    }

    await agent
      .post("/api/auth/login")
      .send({ user: "admin", password: "wrong" })
      .expect(429);
  });

  it("manages admins with superuser validation", async () => {
    await loginAsAdmin();

    await agent
      .get("/api/admins")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(
          body.map((admin: { user: string }) => admin.user),
          ["admin", "other"],
        );
        assert.equal(body[0].passwordHash, undefined);
      });

    await agent
      .post("/api/admins")
      .send({
        user: "admin",
        password: "Admin123!",
        superuserPassword: "super-secret",
      })
      .expect(409);

    await agent
      .post("/api/admins")
      .send({
        user: "new-admin",
        password: "Admin123!",
        superuserPassword: "bad-secret",
      })
      .expect(401);

    await agent
      .post("/api/admins")
      .send({
        user: "new-admin",
        password: "Admin123!",
        superuserPassword: "super-secret",
      })
      .expect(201)
      .expect(({ body }) => {
        assert.equal(body.user.user, "new-admin");
      });

    await agent
      .delete("/api/admins/not-a-uuid")
      .send({ superuserPassword: "super-secret" })
      .expect(400);
    await agent
      .delete(`/api/admins/${ids.admin}`)
      .send({ superuserPassword: "super-secret" })
      .expect(400);

    await agent
      .delete(`/api/admins/${ids.otherAdmin}`)
      .send({ superuserPassword: "super-secret" })
      .expect(200)
      .expect(({ body }) => {
        assert.equal(body.user.uuid, ids.otherAdmin);
      });
  });

  it("accepts, filters, opens and pins contact messages", async () => {
    await agent
      .post("/api/contact/send")
      .send({
        name: "  Jane Doe  ",
        mail: "JANE@EXAMPLE.COM",
        reason: "Consulta",
        context: "Mensaje de prueba",
      })
      .expect(201)
      .expect(({ body }) => {
        assert.equal(body.name, "Jane Doe");
        assert.equal(body.mail, "jane@example.com");
        assert.equal(body.seen, false);
      });

    await agent
      .post("/api/contact/send")
      .send({ name: "A", mail: "bad", reason: "No", context: "corto" })
      .expect(400);

    await loginAsAdmin();

    await agent
      .get("/api/contact/messages?search=soporte&seen=false&pinned=false")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(
          body.map((message: { uuid: string }) => message.uuid),
          [ids.message],
        );
      });

    await agent.get("/api/contact/messages?seen=yes").expect(400);
    await agent.get("/api/contact/messages?from=bad-date").expect(400);
    await agent
      .get(
        "/api/contact/messages?from=2026-06-03T00:00:00.000Z&to=2026-06-01T00:00:00.000Z",
      )
      .expect(400);

    await agent.get("/api/contact/messages/not-a-uuid").expect(400);
    await agent.get(`/api/contact/messages/${validMissingUuid}`).expect(404);
    await agent
      .get(`/api/contact/messages/${ids.message}`)
      .expect(200)
      .expect(({ body }) => {
        assert.equal(body.seen, true);
      });

    await agent
      .patch(`/api/contact/messages/${ids.message}/pin`)
      .send({ pinned: "yes" })
      .expect(400);
    await agent
      .patch(`/api/contact/messages/${validMissingUuid}/pin`)
      .send({ pinned: true })
      .expect(404);
    await agent
      .patch(`/api/contact/messages/${ids.message}/pin`)
      .send({ pinned: true })
      .expect(200)
      .expect(({ body }) => {
        assert.equal(body.pinned, true);
      });

    await agent.delete("/api/contact/messages/not-a-uuid").expect(400);
    await agent.delete(`/api/contact/messages/${validMissingUuid}`).expect(404);
    await agent
      .delete(`/api/contact/messages/${ids.message}`)
      .expect(200)
      .expect(({ body }) => {
        assert.equal(body.uuid, ids.message);
      });

    await agent.get(`/api/contact/messages/${ids.message}`).expect(404);
  });

  it("rate limits public contact submissions per client address", async () => {
    for (let index = 0; index < 5; index += 1) {
      await agent
        .post("/api/contact/send")
        .set("x-forwarded-for", `203.0.113.${index}`)
        .send({
          name: `Tester ${index}`,
          mail: `tester${index}@example.com`,
          reason: "Consulta",
          context: "Mensaje suficientemente largo",
        })
        .expect(201);
    }

    await agent
      .post("/api/contact/send")
      .set("x-forwarded-for", "203.0.113.99")
      .send({
        name: "Tester final",
        mail: "tester-final@example.com",
        reason: "Consulta",
        context: "Mensaje suficientemente largo",
      })
      .expect(429);

    process.env.TRUST_PROXY = "true";

    for (let index = 0; index < 5; index += 1) {
      await agent
        .post("/api/contact/send")
        .set("x-forwarded-for", "198.51.100.10")
        .send({
          name: `Proxy Tester ${index}`,
          mail: `proxy-tester${index}@example.com`,
          reason: "Consulta",
          context: "Mensaje suficientemente largo",
        })
        .expect(201);
    }

    await agent
      .post("/api/contact/send")
      .set("x-forwarded-for", "198.51.100.10")
      .send({
        name: "Proxy Tester final",
        mail: "proxy-tester-final@example.com",
        reason: "Consulta",
        context: "Mensaje suficientemente largo",
      })
      .expect(429);

    await agent
      .post("/api/contact/send")
      .set("x-forwarded-for", "198.51.100.11")
      .send({
        name: "Proxy Tester nuevo",
        mail: "proxy-tester-new@example.com",
        reason: "Consulta",
        context: "Mensaje suficientemente largo",
      })
      .expect(201);
  });

  it("manages pages and sections with system delete protections", async () => {
    await loginAsAdmin();

    await agent
      .get("/api/pages?visible=true")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(
          body.map((page: { uuid: string }) => page.uuid),
          [ids.contactPage, ids.normalPage],
        );
      });

    await agent.get("/api/pages?visible=maybe").expect(400);
    await agent
      .post("/api/pages")
      .send({ codeKey: "", name: "", visible: true, order: 1 })
      .expect(400);
    await agent
      .post("/api/pages")
      .send({ codeKey: "contact", name: "Duplicada", visible: true, order: 1 })
      .expect(409);

    let createdPageUuid = "";

    await agent
      .post("/api/pages")
      .send({ codeKey: "services", name: "Servicios", visible: true, order: 3 })
      .expect(201)
      .expect(({ body }) => {
        createdPageUuid = body.uuid;
        assert.equal(body.codeKey, "services");
        assert.equal(body.name, "Servicios");
        assert.equal(body.isSystem, false);
      });

    await agent.patch("/api/pages/not-a-uuid").send({ name: "X" }).expect(400);
    await agent
      .patch(`/api/pages/${createdPageUuid}`)
      .send({ visible: false, order: 4 })
      .expect(200);
    await agent
      .patch(`/api/pages/${createdPageUuid}`)
      .send({ codeKey: "contact" })
      .expect(409);
    await agent.patch(`/api/pages/${createdPageUuid}`).send({}).expect(400);

    await agent
      .get(`/api/pages/${ids.contactPage}/sections?visible=true`)
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(
          body.map((section: { uuid: string }) => section.uuid),
          [ids.contactSection],
        );
      });

    await agent
      .get(`/api/pages/${ids.contactPage}/sections?visible=bad`)
      .expect(400);
    await agent.post("/api/pages/not-a-uuid/sections").send({}).expect(400);

    let createdSectionUuid = "";

    await agent
      .post(`/api/pages/${createdPageUuid}/sections`)
      .send({ name: "Hero", codeKey: "home.hero", visible: true, order: 1 })
      .expect(201)
      .expect(({ body }) => {
        createdSectionUuid = body.uuid;
        assert.equal(body.codeKey, "home.hero");
      });

    await agent
      .patch("/api/sections/not-a-uuid")
      .send({ name: "X" })
      .expect(400);
    await agent
      .patch(`/api/sections/${createdSectionUuid}`)
      .send({ codeKey: "", visible: false })
      .expect(200);
    await agent
      .patch(`/api/sections/${createdSectionUuid}`)
      .send({})
      .expect(400);

    await agent.delete(`/api/sections/${ids.contactSection}`).expect(403);
    await agent.delete(`/api/sections/${createdSectionUuid}`).expect(200);

    await agent.delete(`/api/pages/${ids.contactPage}`).expect(403);
    await agent.delete(`/api/pages/${createdPageUuid}`).expect(200);
  });

  it("keeps resources dynamic and allows repeated item code keys", async () => {
    await agent
      .get("/api/public/resources/customers/items")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(body, []);
      });

    await loginAsAdmin();

    await agent
      .get("/api/resources")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(body, []);
      });

    await agent
      .patch("/api/resources/items/not-a-uuid")
      .send({ visible: false })
      .expect(400);
    await agent.delete("/api/resources/items/not-a-uuid").expect(400);

    let firstItemUuid = "";

    await agent
      .post("/api/resources/contact-info/items")
      .send({
        codeKey: "phone",
        name: "Telefono comercial",
        value: "+542641111111",
        visible: true,
        order: 1,
      })
      .expect(201)
      .expect(({ body }) => {
        firstItemUuid = body.uuid;
        assert.equal(body.codeKey, "phone");
      });

    await agent
      .post("/api/resources/contact-info/items")
      .send({
        codeKey: "phone",
        name: "Telefono soporte",
        value: "+542642222222",
        visible: true,
        order: 2,
      })
      .expect(201);

    await agent
      .get("/api/public/resources/contact-info/items")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(
          body.map((item: { codeKey: string; name: string }) => [
            item.codeKey,
            item.name,
          ]),
          [
            ["phone", "Telefono comercial"],
            ["phone", "Telefono soporte"],
          ],
        );
      });

    await agent
      .patch(`/api/resources/items/${firstItemUuid}`)
      .send({ visible: false })
      .expect(200);

    await agent
      .get("/api/public/resources/contact-info/items")
      .expect(200)
      .expect(({ body }) => {
        assert.deepEqual(
          body.map((item: { name: string }) => item.name),
          ["Telefono soporte"],
        );
      });

    await agent.delete(`/api/resources/items/${firstItemUuid}`).expect(200);
    await agent.get("/api/public/resources/bad key/items").expect(404);
  });
});

async function login(
  agent: TestClient,
  setAuthCookie: (cookie: string) => void,
) {
  const response = await agent
    .post("/api/auth/login")
    .send({ user: "admin", password: "Admin123!" })
    .expect(200)
    .expect(({ headers }) => {
      assert.match(headers["set-cookie"][0], /access_token=/);
    });

  setAuthCookie(response.headers["set-cookie"][0].split(";")[0]);
}

type TestClient = {
  delete(path: string): request.Test;
  get(path: string): request.Test;
  patch(path: string): request.Test;
  post(path: string): request.Test;
};

function createTestClient(server: any, getCookie: () => string): TestClient {
  const withCookie = (test: request.Test) => {
    const cookie = getCookie();

    return cookie ? test.set("Cookie", cookie) : test;
  };

  return {
    delete: (path: string) => withCookie(request(server).delete(path)),
    get: (path: string) => withCookie(request(server).get(path)),
    patch: (path: string) => withCookie(request(server).patch(path)),
    post: (path: string) => withCookie(request(server).post(path)),
  };
}

type AdminRecord = {
  uuid: string;
  user: string;
  passwordHash: string;
};

type SessionRecord = {
  uuid: string;
  adminUuid: string;
  tokenHash: string;
  createdAt: Date;
  expiresAt: Date;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
};

type MessageRecord = {
  uuid: string;
  name: string;
  mail: string;
  reason: string;
  context: string;
  createdAt: Date;
  seen: boolean;
  pinned: boolean;
};

type PageRecord = {
  uuid: string;
  codeKey: string;
  name: string;
  visible: boolean;
  isSystem: boolean;
  order: number;
};

type SectionRecord = {
  uuid: string;
  pageUuid: string;
  name: string;
  codeKey: string | null;
  visible: boolean;
  isSystem: boolean;
  order: number;
};

type ResourceRecord = {
  uuid: string;
  key: string;
  name: string;
  order: number;
  visible: boolean;
  createdAt: Date;
  updatedAt: Date;
};

type ResourceItemRecord = {
  uuid: string;
  resourceUuid: string;
  name: string;
  codeKey: string | null;
  value: string | null;
  description: string | null;
  imageUrl: string | null;
  order: number;
  visible: boolean;
  metadata: unknown | null;
  createdAt: Date;
  updatedAt: Date;
};

class FakePrismaService {
  private admins: AdminRecord[] = [];
  private sessions: SessionRecord[] = [];
  private messages: MessageRecord[] = [];
  private pages: PageRecord[] = [];
  private sections: SectionRecord[] = [];
  private resources: ResourceRecord[] = [];
  private resourceItems: ResourceItemRecord[] = [];

  static async createSeeded() {
    const prisma = new FakePrismaService();

    prisma.admins = [
      {
        uuid: ids.admin,
        user: "admin",
        passwordHash: await bcrypt.hash("Admin123!", 10),
      },
      {
        uuid: ids.otherAdmin,
        user: "other",
        passwordHash: await bcrypt.hash("Other123!", 10),
      },
    ];
    prisma.messages = [
      {
        uuid: ids.message,
        name: "Cliente Soporte",
        mail: "cliente@example.com",
        reason: "Soporte",
        context: "Necesito ayuda con el sitio",
        createdAt: new Date("2026-06-01T10:00:00.000Z"),
        seen: false,
        pinned: false,
      },
      {
        uuid: ids.pinnedMessage,
        name: "Cliente Fijado",
        mail: "fijado@example.com",
        reason: "Ventas",
        context: "Mensaje ya fijado",
        createdAt: new Date("2026-06-02T10:00:00.000Z"),
        seen: true,
        pinned: true,
      },
    ];
    prisma.pages = [
      {
        uuid: ids.contactPage,
        codeKey: "contact",
        name: "Contacto",
        visible: true,
        isSystem: true,
        order: 1,
      },
      {
        uuid: ids.hiddenPage,
        codeKey: "hidden",
        name: "Oculta",
        visible: false,
        isSystem: false,
        order: 2,
      },
      {
        uuid: ids.normalPage,
        codeKey: "normal",
        name: "Normal",
        visible: true,
        isSystem: false,
        order: 3,
      },
    ];
    prisma.sections = [
      {
        uuid: ids.contactSection,
        pageUuid: ids.contactPage,
        name: "Formulario",
        codeKey: "contact.form",
        visible: true,
        isSystem: true,
        order: 1,
      },
      {
        uuid: ids.hiddenSection,
        pageUuid: ids.contactPage,
        name: "Oculta",
        codeKey: null,
        visible: false,
        isSystem: false,
        order: 2,
      },
      {
        uuid: ids.normalSection,
        pageUuid: ids.normalPage,
        name: "Normal",
        codeKey: "normal.section",
        visible: true,
        isSystem: false,
        order: 1,
      },
    ];

    return prisma;
  }

  admin = {
    create: async ({
      data,
      select,
    }: {
      data: { user: string; passwordHash: string };
      select?: SelectShape;
    }) => {
      const record: AdminRecord = {
        uuid: randomUUID(),
        user: data.user,
        passwordHash: data.passwordHash,
      };

      this.admins.push(record);
      return applySelect(record, select);
    },
    findUnique: async ({
      where,
      select,
    }: {
      where: { uuid?: string; user?: string };
      select?: SelectShape;
    }) => {
      const record = this.admins.find((admin) =>
        where.uuid ? admin.uuid === where.uuid : admin.user === where.user,
      );

      return record ? applySelect(record, select) : null;
    },
    findMany: async ({ select }: { select?: SelectShape } = {}) =>
      [...this.admins]
        .sort((left, right) => left.user.localeCompare(right.user))
        .map((admin) => applySelect(admin, select)),
    count: async () => this.admins.length,
    delete: async ({
      where,
      select,
    }: {
      where: { uuid: string };
      select?: SelectShape;
    }) => {
      const index = this.admins.findIndex((admin) => admin.uuid === where.uuid);

      if (index === -1) {
        throw new Error("Admin not found");
      }

      const [deleted] = this.admins.splice(index, 1);
      this.sessions = this.sessions.filter(
        (session) => session.adminUuid !== deleted.uuid,
      );

      return applySelect(deleted, select);
    },
  };

  session = {
    create: async ({
      data,
    }: {
      data: {
        uuid: string;
        adminUuid: string;
        tokenHash: string;
        expiresAt: Date;
      };
    }) => {
      const session: SessionRecord = {
        uuid: data.uuid,
        adminUuid: data.adminUuid,
        tokenHash: data.tokenHash,
        createdAt: new Date(),
        expiresAt: data.expiresAt,
        lastUsedAt: null,
        revokedAt: null,
      };

      this.sessions.push(session);
      return session;
    },
    findFirst: async ({
      where,
      include,
    }: {
      where: SessionWhere;
      include?: SessionInclude;
    }) => {
      const session = this.sessions.find(
        (item) =>
          item.uuid === where.uuid &&
          item.adminUuid === where.adminUuid &&
          item.tokenHash === where.tokenHash &&
          item.revokedAt === where.revokedAt &&
          item.expiresAt > where.expiresAt.gt,
      );

      return session ? this.withSessionInclude(session, include) : null;
    },
    update: async ({
      where,
      data,
      include,
    }: {
      where: { uuid: string };
      data: Partial<SessionRecord>;
      include?: SessionInclude;
    }) => {
      const session = this.sessions.find((item) => item.uuid === where.uuid);

      if (!session) {
        throw new Error("Session not found");
      }

      Object.assign(session, data);
      return this.withSessionInclude(session, include);
    },
    updateMany: async ({
      where,
      data,
    }: {
      where: Partial<SessionRecord>;
      data: Partial<SessionRecord>;
    }) => {
      let count = 0;

      for (const session of this.sessions) {
        if (
          session.uuid === where.uuid &&
          session.adminUuid === where.adminUuid &&
          session.revokedAt === where.revokedAt
        ) {
          Object.assign(session, data);
          count += 1;
        }
      }

      return { count };
    },
  };

  message = {
    create: async ({
      data,
    }: {
      data: Omit<MessageRecord, "uuid" | "createdAt" | "seen" | "pinned">;
    }) => {
      const message: MessageRecord = {
        ...data,
        uuid: randomUUID(),
        createdAt: new Date(),
        seen: false,
        pinned: false,
      };

      this.messages.push(message);
      return message;
    },
    findMany: async ({ where }: { where: MessageWhere }) =>
      [...this.messages]
        .filter((message) => matchesMessageWhere(message, where))
        .sort(sortMessages),
    findUnique: async ({ where }: { where: { uuid: string } }) =>
      this.messages.find((message) => message.uuid === where.uuid) ?? null,
    delete: async ({ where }: { where: { uuid: string } }) => {
      const index = this.messages.findIndex(
        (message) => message.uuid === where.uuid,
      );

      if (index === -1) {
        throw new Error("Message not found");
      }

      const [deleted] = this.messages.splice(index, 1);
      return deleted;
    },
    update: async ({
      where,
      data,
    }: {
      where: { uuid: string };
      data: Partial<MessageRecord>;
    }) => {
      const message = this.messages.find((item) => item.uuid === where.uuid);

      if (!message) {
        throw new Error("Message not found");
      }

      Object.assign(message, data);
      return message;
    },
  };

  page = {
    findMany: async ({
      where = {},
      include,
    }: { where?: PageWhere; include?: PageInclude } = {}) =>
      [...this.pages]
        .filter((page) => matchesPageWhere(page, where))
        .sort(sortByOrderAndName)
        .map((page) => this.withPageInclude(page, include)),
    findUnique: async ({
      where,
    }: {
      where: { codeKey?: string; uuid?: string };
    }) =>
      this.pages.find((page) =>
        where.uuid ? page.uuid === where.uuid : page.codeKey === where.codeKey,
      ) ?? null,
    create: async ({ data }: { data: Partial<PageRecord> }) => {
      if (this.pages.some((page) => page.codeKey === data.codeKey)) {
        throw createPrismaKnownRequestError("P2002");
      }

      const page: PageRecord = {
        uuid: randomUUID(),
        codeKey: data.codeKey ?? "",
        name: data.name ?? "",
        visible: data.visible ?? true,
        isSystem: data.isSystem ?? false,
        order: data.order ?? 0,
      };

      this.pages.push(page);
      return page;
    },
    update: async ({
      where,
      data,
      include,
    }: {
      where: { uuid: string };
      data: Partial<PageRecord>;
      include?: PageInclude;
    }) => {
      const page = this.pages.find((item) => item.uuid === where.uuid);

      if (!page) {
        throw new Error("Page not found");
      }

      if (
        data.codeKey &&
        this.pages.some(
          (item) => item.uuid !== where.uuid && item.codeKey === data.codeKey,
        )
      ) {
        throw createPrismaKnownRequestError("P2002");
      }

      Object.assign(page, data);
      return this.withPageInclude(page, include);
    },
    delete: async ({ where }: { where: { uuid: string } }) => {
      const index = this.pages.findIndex((page) => page.uuid === where.uuid);

      if (index === -1) {
        throw new Error("Page not found");
      }

      const [deleted] = this.pages.splice(index, 1);
      this.sections = this.sections.filter(
        (section) => section.pageUuid !== deleted.uuid,
      );

      return deleted;
    },
  };

  section = {
    count: async ({ where }: { where: Partial<SectionRecord> }) =>
      this.sections.filter((section) => matchesSectionWhere(section, where))
        .length,
    findMany: async ({ where = {} }: { where?: Partial<SectionRecord> } = {}) =>
      [...this.sections]
        .filter((section) => matchesSectionWhere(section, where))
        .sort(sortByOrderAndName),
    findUnique: async ({ where }: { where: { uuid: string } }) =>
      this.sections.find((section) => section.uuid === where.uuid) ?? null,
    create: async ({ data }: { data: Partial<SectionRecord> }) => {
      const section: SectionRecord = {
        uuid: randomUUID(),
        pageUuid: data.pageUuid ?? "",
        name: data.name ?? "",
        codeKey: data.codeKey ?? null,
        visible: data.visible ?? true,
        isSystem: data.isSystem ?? false,
        order: data.order ?? 0,
      };

      this.sections.push(section);
      return section;
    },
    update: async ({
      where,
      data,
    }: {
      where: { uuid: string };
      data: Partial<SectionRecord>;
    }) => {
      const section = this.sections.find((item) => item.uuid === where.uuid);

      if (!section) {
        throw new Error("Section not found");
      }

      Object.assign(section, data);
      return section;
    },
    delete: async ({ where }: { where: { uuid: string } }) => {
      const index = this.sections.findIndex(
        (section) => section.uuid === where.uuid,
      );

      if (index === -1) {
        throw new Error("Section not found");
      }

      const [deleted] = this.sections.splice(index, 1);
      return deleted;
    },
  };

  resource = {
    findMany: async ({
      where = {},
      include,
    }: {
      where?: Partial<Pick<ResourceRecord, "key" | "visible">>;
      include?: ResourceInclude;
    } = {}) =>
      [...this.resources]
        .filter((resource) => matchesResourceWhere(resource, where))
        .sort(sortByOrderAndName)
        .map((resource) => this.withResourceInclude(resource, include)),
    findUnique: async ({ where }: { where: { key: string } }) =>
      this.resources.find((resource) => resource.key === where.key) ?? null,
    upsert: async ({
      create,
      update,
      where,
    }: {
      create: { key: string; name: string };
      update: Partial<ResourceRecord>;
      where: { key: string };
    }) => {
      const existingResource = this.resources.find(
        (resource) => resource.key === where.key,
      );

      if (existingResource) {
        Object.assign(existingResource, update, { updatedAt: new Date() });
        return existingResource;
      }

      const resource: ResourceRecord = {
        uuid: randomUUID(),
        key: create.key,
        name: create.name,
        order: 0,
        visible: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.resources.push(resource);
      return resource;
    },
  };

  resourceItem = {
    findMany: async ({
      where = {},
    }: {
      where?: Partial<Pick<ResourceItemRecord, "resourceUuid" | "visible">>;
    } = {}) =>
      [...this.resourceItems]
        .filter((item) => matchesResourceItemWhere(item, where))
        .sort(sortByOrderAndName),
    create: async ({
      data,
    }: {
      data: Partial<ResourceItemRecord> & {
        name: string;
        resourceUuid: string;
      };
    }) => {
      const item: ResourceItemRecord = {
        uuid: randomUUID(),
        resourceUuid: data.resourceUuid,
        name: data.name,
        codeKey: data.codeKey ?? null,
        value: data.value ?? null,
        description: data.description ?? null,
        imageUrl: data.imageUrl ?? null,
        order: data.order ?? 0,
        visible: data.visible ?? true,
        metadata: data.metadata ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      this.resourceItems.push(item);
      return item;
    },
    findUnique: async ({ where }: { where: { uuid: string } }) =>
      this.resourceItems.find((item) => item.uuid === where.uuid) ?? null,
    update: async ({
      where,
      data,
    }: {
      where: { uuid: string };
      data: Partial<ResourceItemRecord>;
    }) => {
      const item = this.resourceItems.find(
        (record) => record.uuid === where.uuid,
      );

      if (!item) {
        throw new Error("Resource item not found");
      }

      Object.assign(item, data, { updatedAt: new Date() });
      return item;
    },
    delete: async ({ where }: { where: { uuid: string } }) => {
      const index = this.resourceItems.findIndex(
        (item) => item.uuid === where.uuid,
      );

      if (index === -1) {
        throw new Error("Resource item not found");
      }

      const [deleted] = this.resourceItems.splice(index, 1);
      return deleted;
    },
  };

  async $disconnect() {}

  private withSessionInclude(session: SessionRecord, include?: SessionInclude) {
    if (!include?.admin) {
      return session;
    }

    const admin = this.admins.find((item) => item.uuid === session.adminUuid);

    return {
      ...session,
      admin: admin ? applySelect(admin, include.admin.select) : null,
    };
  }

  private withPageInclude(page: PageRecord, include?: PageInclude) {
    if (!include?.sections) {
      return page;
    }

    const sectionWhere = include.sections.where ?? {};

    return {
      ...page,
      sections: this.sections
        .filter((section) => section.pageUuid === page.uuid)
        .filter((section) => matchesSectionWhere(section, sectionWhere))
        .sort(sortByOrderAndName),
    };
  }

  private withResourceInclude(
    resource: ResourceRecord,
    include?: ResourceInclude,
  ) {
    if (!include?.items) {
      return resource;
    }

    const itemWhere = include.items.where ?? {};

    return {
      ...resource,
      items: this.resourceItems
        .filter((item) => item.resourceUuid === resource.uuid)
        .filter((item) => matchesResourceItemWhere(item, itemWhere))
        .sort(sortByOrderAndName),
    };
  }
}

type SelectShape = Record<string, boolean> | undefined;
type SessionInclude = { admin?: { select?: SelectShape } };
type PageInclude = { sections?: { where?: Partial<SectionRecord> } };
type ResourceInclude = { items?: { where?: Partial<ResourceItemRecord> } };
type SessionWhere = {
  uuid: string;
  adminUuid: string;
  tokenHash: string;
  revokedAt: Date | null;
  expiresAt: { gt: Date };
};
type PageWhere = Partial<Pick<PageRecord, "codeKey" | "uuid" | "visible">>;
type MessageWhere = {
  seen?: boolean;
  pinned?: boolean;
  createdAt?: { gte?: Date; lte?: Date };
  OR?: Array<{
    name?: ContainsFilter;
    mail?: ContainsFilter;
    reason?: ContainsFilter;
  }>;
};
type ContainsFilter = { contains: string };

function applySelect<T extends Record<string, unknown>>(
  record: T,
  select?: SelectShape,
) {
  if (!select) {
    return { ...record };
  }

  return Object.fromEntries(
    Object.entries(select)
      .filter(([, enabled]) => enabled)
      .map(([key]) => [key, record[key]]),
  );
}

function matchesMessageWhere(message: MessageRecord, where: MessageWhere) {
  if (where.seen !== undefined && message.seen !== where.seen) {
    return false;
  }

  if (where.pinned !== undefined && message.pinned !== where.pinned) {
    return false;
  }

  if (where.createdAt?.gte && message.createdAt < where.createdAt.gte) {
    return false;
  }

  if (where.createdAt?.lte && message.createdAt > where.createdAt.lte) {
    return false;
  }

  if (where.OR?.length) {
    return where.OR.some((condition) => {
      if (condition.name) {
        return contains(message.name, condition.name);
      }

      if (condition.mail) {
        return contains(message.mail, condition.mail);
      }

      if (condition.reason) {
        return contains(message.reason, condition.reason);
      }

      return false;
    });
  }

  return true;
}

function matchesPageWhere(page: PageRecord, where: PageWhere) {
  if (where.codeKey !== undefined && page.codeKey !== where.codeKey) {
    return false;
  }

  if (where.uuid !== undefined && page.uuid !== where.uuid) {
    return false;
  }

  if (where.visible !== undefined && page.visible !== where.visible) {
    return false;
  }

  return true;
}

function matchesResourceWhere(
  resource: ResourceRecord,
  where: Partial<Pick<ResourceRecord, "key" | "visible">>,
) {
  if (where.key !== undefined && resource.key !== where.key) {
    return false;
  }

  if (where.visible !== undefined && resource.visible !== where.visible) {
    return false;
  }

  return true;
}

function matchesResourceItemWhere(
  item: ResourceItemRecord,
  where: Partial<Pick<ResourceItemRecord, "resourceUuid" | "visible">>,
) {
  if (
    where.resourceUuid !== undefined &&
    item.resourceUuid !== where.resourceUuid
  ) {
    return false;
  }

  if (where.visible !== undefined && item.visible !== where.visible) {
    return false;
  }

  return true;
}

function matchesSectionWhere(
  section: SectionRecord,
  where: Partial<SectionRecord>,
) {
  return Object.entries(where).every(
    ([key, value]) => section[key as keyof SectionRecord] === value,
  );
}

function contains(value: string, filter: ContainsFilter) {
  return value.toLowerCase().includes(filter.contains.toLowerCase());
}

function createPrismaKnownRequestError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("Fake Prisma error", {
    clientVersion: "test",
    code,
  });
}

function sortMessages(left: MessageRecord, right: MessageRecord) {
  if (left.pinned !== right.pinned) {
    return left.pinned ? -1 : 1;
  }

  if (left.seen !== right.seen) {
    return left.seen ? 1 : -1;
  }

  return right.createdAt.getTime() - left.createdAt.getTime();
}

function sortByOrderAndName<T extends { order: number; name: string }>(
  left: T,
  right: T,
) {
  return left.order - right.order || left.name.localeCompare(right.name);
}
