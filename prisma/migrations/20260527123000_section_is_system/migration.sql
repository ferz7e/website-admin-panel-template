ALTER TABLE "Section" ADD COLUMN "isSystem" BOOLEAN NOT NULL DEFAULT false;

UPDATE "Section"
SET "isSystem" = true
WHERE "codeKey" = 'contact.form';
