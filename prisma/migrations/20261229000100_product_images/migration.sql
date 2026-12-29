-- Older installations may already have the gallery column from prisma db push.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "images" TEXT[];
