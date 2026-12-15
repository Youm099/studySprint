import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client.ts";

// Falls back to local values; deployment sets these as environment variables
const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "studysprint",
  ssl: process.env.DB_SSL === "true",
  connectTimeout: 10000, // allow 10 seconds to reach a remote database
});

const prisma = new PrismaClient({ adapter });

export default prisma;