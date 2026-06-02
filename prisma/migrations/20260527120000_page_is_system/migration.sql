ALTER TABLE "Page" ADD COLUMN "isSystem" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Page"
SET "isSystem" = true
WHERE "uuid" IN (
  SELECT "pageUuid"
  FROM "Section"
  WHERE "codeKey" = 'contact.form'
);
