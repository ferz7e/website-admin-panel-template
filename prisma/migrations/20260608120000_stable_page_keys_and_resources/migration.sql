PRAGMA foreign_keys=OFF;

-- Rebuild Page to add a stable non-null codeKey.
CREATE TABLE "new_Page" (
    "uuid" TEXT NOT NULL PRIMARY KEY,
    "codeKey" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0
);

INSERT INTO "new_Page" ("uuid", "codeKey", "name", "visible", "isSystem", "order")
SELECT
    "uuid",
    CASE
        WHEN lower("name") = 'contacto' THEN 'contact'
        WHEN lower("name") = 'inicio' THEN 'home'
        ELSE lower(replace(trim("name"), ' ', '-'))
    END,
    "name",
    "visible",
    "isSystem",
    "order"
FROM "Page";

DROP TABLE "Page";
ALTER TABLE "new_Page" RENAME TO "Page";

CREATE UNIQUE INDEX "Page_codeKey_key" ON "Page"("codeKey");

-- Keep one component-backed section per codeKey.
CREATE UNIQUE INDEX "Section_codeKey_key" ON "Section"("codeKey");

CREATE TABLE "Resource" (
    "uuid" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "ResourceItem" (
    "uuid" TEXT NOT NULL PRIMARY KEY,
    "resourceUuid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "codeKey" TEXT,
    "value" TEXT,
    "description" TEXT,
    "imageUrl" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "metadata" JSONB,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ResourceItem_resourceUuid_fkey" FOREIGN KEY ("resourceUuid") REFERENCES "Resource" ("uuid") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Resource_key_key" ON "Resource"("key");
CREATE INDEX "ResourceItem_resourceUuid_idx" ON "ResourceItem"("resourceUuid");
CREATE UNIQUE INDEX "ResourceItem_resourceUuid_codeKey_key" ON "ResourceItem"("resourceUuid", "codeKey");

PRAGMA foreign_keys=ON;
