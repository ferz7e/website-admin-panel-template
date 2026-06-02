-- CreateTable
CREATE TABLE "Page" (
    "uuid" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE "Section" (
    "uuid" TEXT NOT NULL PRIMARY KEY,
    "pageUuid" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "codeKey" TEXT,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Section_pageUuid_fkey" FOREIGN KEY ("pageUuid") REFERENCES "Page" ("uuid") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Section_pageUuid_idx" ON "Section"("pageUuid");
