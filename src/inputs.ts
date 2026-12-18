export function isId(value: number) {
  return Number.isInteger(value) && value > 0 && value <= 2147483647;
}

export function isPrice(value: number) {
  return Number.isInteger(value) && value >= 0 && value <= 2147483647;
}

export function isText(value: unknown) {
  return typeof value === "string" && value.trim() !== "";
}
