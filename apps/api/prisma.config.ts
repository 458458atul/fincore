import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Ye line GitHub Actions (port 5432) aur local (port 5433) dono par kaam karegi
    url: process.env.DATABASE_URL,
  },
});