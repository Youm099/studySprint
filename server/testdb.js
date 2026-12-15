import "dotenv/config";
import mariadb from "mariadb";

const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL } = process.env;

// JSON.stringify reveals stray quotes or spaces. The password is never printed.
console.log("Settings:", JSON.stringify({ DB_HOST, DB_PORT, DB_USER, DB_NAME, DB_SSL }));
console.log("Password length:", DB_PASSWORD?.length);

try {
  const connection = await mariadb.createConnection({
    host: DB_HOST,
    port: Number(DB_PORT),
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    ssl: DB_SSL === "true",
    connectTimeout: 10000,
  });
  console.log("TEST: connected successfully");
  await connection.end();
} catch (error) {
  console.log("TEST FAILED:", error.code, error.message);
}