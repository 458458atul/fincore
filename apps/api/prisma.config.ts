import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
  url: "postgresql://fincore:password@localhost:5433/fincore?schema=public",
  },
});