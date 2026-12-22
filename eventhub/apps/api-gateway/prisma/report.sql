-- Звіт організатора: продані місця та виручка для кожної події одним запитом.
-- Виручка рахується з OrderItem.priceCents (ціна на момент покупки).
SELECT e."id",
       e."title",
       COUNT(os."seatId")::int             AS sold_seats,
       COALESCE(SUM(os."priceCents"), 0)::int AS revenue_cents
FROM "Event" e
LEFT JOIN "Order" o      ON o."eventId" = e."id" AND o."status" = 'PAID'
LEFT JOIN "OrderItem" os ON os."orderId" = o."id"
GROUP BY e."id", e."title"
ORDER BY revenue_cents DESC, e."title";
