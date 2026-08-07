/**
 * Pure, no-I/O gift card constants — kept separate from
 * services/gift-card.service.ts (which pulls in Prisma and the email
 * service) specifically so a "use client" component can import the
 * denomination list without dragging server-only modules (mariadb,
 * ioredis) into the browser bundle. See gift-card-purchase-form.tsx.
 */
export const GIFT_CARD_DENOMINATIONS = [25, 50, 100, 200] as const;
