ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "discountId" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "deliveryZoneId" TEXT;
ALTER TABLE "Order" ADD COLUMN IF NOT EXISTS "refundPence" INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS "DeliveryZone" (
  "id" TEXT NOT NULL, "name" TEXT NOT NULL, "postcodes" TEXT[] NOT NULL,
  "pricePence" INTEGER NOT NULL, "freeOverPence" INTEGER, "enabled" BOOLEAN NOT NULL DEFAULT true,
  "position" INTEGER NOT NULL DEFAULT 0, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "DeliveryZone_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "OrderRefund" (
  "id" TEXT NOT NULL, "orderId" TEXT NOT NULL, "amountPence" INTEGER NOT NULL,
  "note" TEXT, "restocked" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderRefund_pkey" PRIMARY KEY ("id")
);
CREATE TABLE IF NOT EXISTS "DiscountRedemption" (
  "id" TEXT NOT NULL, "discountId" TEXT NOT NULL, "orderId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "DiscountRedemption_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "DiscountRedemption_orderId_key" ON "DiscountRedemption"("orderId");
CREATE INDEX IF NOT EXISTS "DiscountRedemption_discountId_idx" ON "DiscountRedemption"("discountId");
DO $$ BEGIN
  ALTER TABLE "Order" ADD CONSTRAINT "Order_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "Discount"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Order" ADD CONSTRAINT "Order_deliveryZoneId_fkey" FOREIGN KEY ("deliveryZoneId") REFERENCES "DeliveryZone"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "OrderRefund" ADD CONSTRAINT "OrderRefund_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "DiscountRedemption" ADD CONSTRAINT "DiscountRedemption_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "Discount"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "BlogPost" ADD CONSTRAINT "BlogPost_coverId_fkey" FOREIGN KEY ("coverId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
