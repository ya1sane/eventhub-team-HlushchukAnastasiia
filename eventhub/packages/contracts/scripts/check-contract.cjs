// ADR-002: правила в openapi.yaml і Zod-схемах не мають розходитися.
// Будь-яка розбіжність завершує збірку з кодом 1.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { parse } = require("yaml");
const s = require("../dist/schemas");

const spec = parse(readFileSync(join(__dirname, "../openapi.yaml"), "utf8"));
const errors = [];
const same = (what, a, b) => {
  if (JSON.stringify(a) !== JSON.stringify(b))
    errors.push(`${what}: openapi=${JSON.stringify(a)} zod=${JSON.stringify(b)}`);
};

const params = spec.paths["/events"].get.parameters.filter((p) => p.in === "query");
const shape = s.listEventsQuery.shape;
same("параметри /events", params.map((p) => p.name).sort(), Object.keys(shape).sort());

const limit = params.find((p) => p.name === "limit").schema;
const number = shape.limit.removeDefault();
same("limit.minimum", limit.minimum, number.minValue);
same("limit.maximum", limit.maximum, number.maxValue);
same("limit.default", limit.default, shape.limit.parse(undefined));

const category = params.find((p) => p.name === "category").schema.enum;
same("category.enum", category, s.eventCategory.options);

const order = spec.components.schemas.CreateOrderRequest;
same("CreateOrder.required", [...order.required].sort(), Object.keys(s.createOrderBody.shape).sort());
same("seatIds.minItems", order.properties.seatIds.minItems, s.createOrderBody.shape.seatIds._def.schema._def.minLength.value);

if (errors.length) {
  console.error("Zod-схеми розходяться з openapi.yaml:\n" + errors.join("\n"));
  process.exit(1);
}
console.log("Контракт і Zod-схеми узгоджені");
