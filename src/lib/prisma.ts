
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured");
}

const dbUrl = new URL(databaseUrl);

const isLocalDatabase = [
  "localhost",
  "127.0.0.1",
  "::1",
].includes(dbUrl.hostname);

const adapter = new PrismaMariaDb({
  host: dbUrl.hostname,
  port: Number(dbUrl.port || 3306),
  user: decodeURIComponent(dbUrl.username),
  password: decodeURIComponent(dbUrl.password),
  database: decodeURIComponent(dbUrl.pathname.slice(1)),
  ssl: !isLocalDatabase,
  connectionLimit: 5,
});

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const basePrisma =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

export const prisma = basePrisma.$extends({
  query: {
    async $allOperations({ model, operation, args, query }) {
      const startedAt = performance.now();

      try {
        return await query(args);
      } finally {
        const durationMs = performance.now() - startedAt;

        if (durationMs >= 100) {
          console.info("[prisma] Slow query", {
            event: "prisma.slow_query",
            model: model ?? "raw",
            operation,
            durationMs: Number(durationMs.toFixed(2)),
          });
        }
      }
    },
  },
});

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = basePrisma;
}
