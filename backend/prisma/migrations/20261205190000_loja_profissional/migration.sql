-- CreateEnum
CREATE TYPE "Role" AS ENUM ('customer', 'admin');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('pending', 'paid', 'refunded');

-- Valores em reais (double) viram centavos (inteiro), preservando os pedidos existentes.
ALTER TABLE "order_items" RENAME COLUMN "price" TO "priceCents";
ALTER TABLE "order_items" ALTER COLUMN "priceCents" TYPE INTEGER USING ROUND("priceCents" * 100)::INTEGER;

ALTER TABLE "orders" RENAME COLUMN "deliveryFee" TO "deliveryFeeCents";
ALTER TABLE "orders" RENAME COLUMN "discount" TO "discountCents";
ALTER TABLE "orders" RENAME COLUMN "subtotal" TO "subtotalCents";
ALTER TABLE "orders" RENAME COLUMN "total" TO "totalCents";
ALTER TABLE "orders"
  ALTER COLUMN "deliveryFeeCents" TYPE INTEGER USING ROUND("deliveryFeeCents" * 100)::INTEGER,
  ALTER COLUMN "discountCents" TYPE INTEGER USING ROUND("discountCents" * 100)::INTEGER,
  ALTER COLUMN "subtotalCents" TYPE INTEGER USING ROUND("subtotalCents" * 100)::INTEGER,
  ALTER COLUMN "totalCents" TYPE INTEGER USING ROUND("totalCents" * 100)::INTEGER,
  ADD COLUMN "changeForCents" INTEGER,
  ADD COLUMN "notes" TEXT,
  ADD COLUMN "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'pending',
  ADD COLUMN "pixCode" TEXT,
  ADD COLUMN "pixExpiresAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "failedLogins" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lockedUntil" TIMESTAMP(3),
ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'customer',
ADD COLUMN     "tokenVersion" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "products" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "originalPriceCents" INTEGER,
    "unit" TEXT NOT NULL,
    "weight" TEXT,
    "image" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "categorySlug" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "departmentSlug" TEXT NOT NULL,
    "isOffer" BOOLEAN NOT NULL DEFAULT false,
    "isBestSeller" BOOLEAN NOT NULL DEFAULT false,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "brand" TEXT,
    "tags" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_events" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT,
    "entityId" TEXT,
    "meta" JSONB,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_departmentSlug_categorySlug_idx" ON "products"("departmentSlug", "categorySlug");

-- CreateIndex
CREATE INDEX "products_active_idx" ON "products"("active");

-- CreateIndex
CREATE INDEX "order_events_orderId_idx" ON "order_events"("orderId");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_actorId_idx" ON "audit_logs"("actorId");

-- CreateIndex
CREATE INDEX "orders_status_idx" ON "orders"("status");

-- CreateIndex
CREATE INDEX "orders_deliveryDate_deliveryTime_idx" ON "orders"("deliveryDate", "deliveryTime");

-- AddForeignKey
ALTER TABLE "order_events" ADD CONSTRAINT "order_events_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

