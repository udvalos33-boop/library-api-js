import "dotenv/config";

const secret = process.env.JWT_SECRET;
if (!secret) throw new Error("JWT_SECRET .env-д алга");

export const JWT_SECRET = secret;
