-- Запросы и расстройства справочника, отмеченные терапевтом в концептуализации клиента.
ALTER TABLE "ClientConceptualization" ADD COLUMN IF NOT EXISTS "concernIds" JSONB NOT NULL DEFAULT '[]';
