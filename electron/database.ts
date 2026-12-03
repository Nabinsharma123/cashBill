import type Database from "better-sqlite3";
import { desc, sql } from "drizzle-orm";
import { BetterSQLite3Database, drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { app } from "electron";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import * as schema from "./db/schema";

const require = createRequire(import.meta.url);
const DatabaseConstructor = require("better-sqlite3");

const drizzleMigrationsTable = sqliteTable("__drizzle_migrations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  hash: text("hash").notNull(),
  createdAt: integer("created_at"),
});

let drizzleDb: BetterSQLite3Database<typeof schema> | null = null;
let sqliteInstance: Database.Database | null = null;
let currentDatabaseFolderPath = "";
let currentDatabasePath = "";

export interface PendingMigrationInfo {
  tag: string;
  createdAt: number;
}

export interface MigrationStatusResult {
  hasPending: boolean;
  pendingMigrations: PendingMigrationInfo[];
  backupPreviewPath: string;
  databasePath: string;
}

export interface RunMigrationsResult {
  success: boolean;
  backupPath: string;
  appliedCount?: number;
  error?: string;
}

function resolveDatabaseFolderPath(): string {
  if (!app.isPackaged) {
    return path.join(process.cwd(), "database");
  }

  // Windows portable (.exe) sets PORTABLE_EXECUTABLE_DIR to the folder containing the .exe
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    return path.join(process.env.PORTABLE_EXECUTABLE_DIR, "database");
  }

  // Linux AppImage sets APPIMAGE to the full path of the .AppImage file
  if (process.env.APPIMAGE) {
    return path.join(path.dirname(process.env.APPIMAGE), "database");
  }

  return path.join(path.dirname(app.getPath("exe")), "database");
}

function resolveMigrationsFolderPath(): string {
  if (!app.isPackaged) {
    return path.join(process.cwd(), "drizzle");
  }
  return path.join(process.resourcesPath, "drizzle");
}

function formatTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

export function getDatabase() {
  if (drizzleDb) return;

  const databaseFolderPath = resolveDatabaseFolderPath();
  const databasePath = path.join(databaseFolderPath, "cashbill.db");

  if (!fs.existsSync(databaseFolderPath)) {
    fs.mkdirSync(databaseFolderPath, { recursive: true });
  }

  console.log("Opening SQLite database at:", databasePath);

  const instance: Database.Database = new DatabaseConstructor(databasePath);
  instance.pragma("journal_mode = WAL");
  instance.pragma("foreign_keys = ON");

  sqliteInstance = instance;
  currentDatabaseFolderPath = databaseFolderPath;
  currentDatabasePath = databasePath;
  drizzleDb = drizzle(instance, { schema });
}

export function getDrizzleDb(): BetterSQLite3Database<typeof schema> {
  if (drizzleDb) return drizzleDb;
  getDatabase();
  return drizzleDb!;
}

export function getMigrationStatus(): MigrationStatusResult {
  if (!drizzleDb) {
    getDatabase();
  }

  const migrationsFolder = resolveMigrationsFolderPath();
  const backupPreviewPath = path.join(
    currentDatabaseFolderPath,
    "backup",
    `database{timestamp}.db`,
  );

  if (!fs.existsSync(migrationsFolder)) {
    return {
      hasPending: false,
      pendingMigrations: [],
      backupPreviewPath,
      databasePath: currentDatabasePath,
    };
  }

  const migrationFiles = readMigrationFiles({ migrationsFolder });
  const journalPath = path.join(migrationsFolder, "meta", "_journal.json");
  let journalEntries: { idx: number; when: number; tag: string }[] = [];
  if (fs.existsSync(journalPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(journalPath, "utf-8"));
      journalEntries = Array.isArray(parsed?.entries) ? parsed.entries : [];
    } catch {
      journalEntries = [];
    }
  }

  let lastAppliedMillis = 0;
  const hasMigrationsTable = drizzleDb!.get<{ name: string }>(
    sql`SELECT name FROM sqlite_master WHERE type='table' AND name='__drizzle_migrations'`,
  );

  if (hasMigrationsTable) {
    const row = drizzleDb!
      .select({ createdAt: drizzleMigrationsTable.createdAt })
      .from(drizzleMigrationsTable)
      .orderBy(desc(drizzleMigrationsTable.createdAt))
      .limit(1)
      .get();
    lastAppliedMillis = Number(row?.createdAt ?? 0);
  }

  const pendingMigrations: PendingMigrationInfo[] = migrationFiles
    .filter((m) => m.folderMillis > lastAppliedMillis)
    .map((m) => {
      const entry = journalEntries.find((e) => e.when === m.folderMillis);
      return {
        tag: entry?.tag || `migration_${m.folderMillis}`,
        createdAt: m.folderMillis,
      };
    });

  return {
    hasPending: pendingMigrations.length > 0,
    pendingMigrations,
    backupPreviewPath,
    databasePath: currentDatabasePath,
  };
}

export async function runPendingMigrations(): Promise<RunMigrationsResult> {
  if (!sqliteInstance || !drizzleDb) {
    getDatabase();
  }

  const statusBefore = getMigrationStatus();
  const backupDir = path.join(currentDatabaseFolderPath, "backup");
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = formatTimestamp();
  const backupPath = path.join(backupDir, `database${timestamp}.db`);

  try {
    await sqliteInstance!.backup(backupPath);
  } catch (err: any) {
    return {
      success: false,
      backupPath,
      error: `Backup failed: ${err?.message || String(err)}`,
    };
  }

  try {
    const migrationsFolder = resolveMigrationsFolderPath();
    migrate(drizzleDb!, { migrationsFolder });
    return {
      success: true,
      backupPath,
      appliedCount: statusBefore.pendingMigrations.length,
    };
  } catch (err: any) {
    return {
      success: false,
      backupPath,
      error: err?.message || String(err),
    };
  }
}
