import type { Order, OrderEvent, OrderItem, Product, User } from '@prisma/client'
import { toReais } from './money'

export function serializeProduct(p: Product) {
  const hasDiscount = p.originalPriceCents != null && p.originalPriceCents > p.priceCents
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    price: toReais(p.priceCents),
    originalPrice: hasDiscount ? toReais(p.originalPriceCents!) : undefined,
    discountPercent: hasDiscount
      ? Math.round((1 - p.priceCents / p.originalPriceCents!) * 100)
      : undefined,
    unit: p.unit,
    weight: p.weight ?? undefined,
    image: p.image,
    category: p.category,
    categorySlug: p.categorySlug,
    department: p.department,
    departmentSlug: p.departmentSlug,
    isOffer: p.isOffer,
    isBestSeller: p.isBestSeller,
    isFeatured: p.isFeatured,
    stock: p.stock,
    brand: p.brand ?? undefined,
    tags: p.tags,
  }
}

export function serializeAdminProduct(p: Product) {
  return { ...serializeProduct(p), active: p.active, createdAt: p.createdAt, updatedAt: p.updatedAt }
}

export function serializeUser(u: Pick<User, 'id' | 'name' | 'email' | 'phone' | 'role'>) {
  return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role }
}

type FullOrder = Order & { items: OrderItem[]; events?: OrderEvent[] }

export function serializeOrder(o: FullOrder) {
  return {
    id: o.id,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    subtotal: toReais(o.subtotalCents),
    discount: toReais(o.discountCents),
    deliveryFee: toReais(o.deliveryFeeCents),
    total: toReais(o.totalCents),
    changeFor: o.changeForCents != null ? toReais(o.changeForCents) : null,
    pix:
      o.paymentMethod === 'pix' && o.paymentStatus === 'pending' && o.status === 'pending' && o.pixCode
        ? { code: o.pixCode, expiresAt: o.pixExpiresAt }
        : null,
    deliveryDate: o.deliveryDate,
    deliveryTime: o.deliveryTime,
    address: o.address,
    notes: o.notes,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    items: o.items.map(i => ({
      id: i.id,
      productId: i.productId,
      productName: i.productName,
      productImage: i.productImage,
      price: toReais(i.priceCents),
      unit: i.unit,
      quantity: i.quantity,
    })),
    events: (o.events ?? [])
      .slice()
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map(e => ({ status: e.status, note: e.note, createdAt: e.createdAt })),
  }
}
