import { and, count, desc, eq, gte, lte, or, SQL, sql } from "drizzle-orm";
import { BrowserWindow, dialog, ipcMain } from "electron";
import fs from "node:fs";
import path from "node:path";
import {
  getDrizzleDb,
  getMigrationStatus,
  runPendingMigrations,
} from "./database";
import * as schema from "./db/schema";

function toFiniteNumber(value: unknown, fallback = 0): number {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

/** Returns local wall-clock date and time (`YYYY-MM-DD HH:mm:ss`) without timezone. */
function getLocalDateTimeString(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function registerIpcHandlers() {
  const db = getDrizzleDb();

  // ==================== MIGRATIONS ====================
  ipcMain.handle("migrations:getStatus", () => {
    return getMigrationStatus();
  });

  ipcMain.handle("migrations:run", async () => {
    return await runPendingMigrations();
  });

  // ==================== COMPANIES ====================
  ipcMain.handle("companies:getAll", () => {
    return db
      .select()
      .from(schema.companies)
      .orderBy(desc(schema.companies.id))
      .all();
  });

  ipcMain.handle(
    "companies:create",
    (
      _,
      data: {
        name: string;
        address: string;
        gstin?: string;
        stateName: string;
      },
    ) => {
      return db
        .insert(schema.companies)
        .values({
          name: data.name,
          address: data.address,
          gstin: data.gstin ?? "",
          stateName: data.stateName,
        })
        .returning()
        .get();
    },
  );

  ipcMain.handle(
    "companies:update",
    (
      _,
      id: number,
      data: {
        name: string;
        address: string;
        gstin?: string;
        stateName: string;
      },
    ) => {
      const updated = db
        .update(schema.companies)
        .set({
          name: data.name,
          address: data.address,
          gstin: data.gstin ?? "",
          stateName: data.stateName,
        })
        .where(eq(schema.companies.id, id))
        .returning()
        .get();

      if (!updated) {
        throw new Error("Company not found");
      }
      return updated;
    },
  );

  ipcMain.handle("companies:delete", (_, id: number) => {
    const result = db
      .delete(schema.companies)
      .where(eq(schema.companies.id, id))
      .run();
    return { success: result.changes > 0 };
  });

  // ==================== PARTIES ====================
  ipcMain.handle("parties:getAll", () => {
    return db
      .select()
      .from(schema.parties)
      .orderBy(desc(schema.parties.id))
      .all();
  });

  ipcMain.handle(
    "parties:create",
    (
      _,
      data: {
        name: string;
        address: string;
        gstin?: string;
        stateName: string;
      },
    ) => {
      return db
        .insert(schema.parties)
        .values({
          name: data.name,
          address: data.address,
          gstin: data.gstin ?? "",
          stateName: data.stateName,
        })
        .returning()
        .get();
    },
  );

  ipcMain.handle(
    "parties:update",
    (
      _,
      id: number,
      data: {
        name: string;
        address: string;
        gstin?: string;
        stateName: string;
      },
    ) => {
      const updated = db
        .update(schema.parties)
        .set({
          name: data.name,
          address: data.address,
          gstin: data.gstin ?? "",
          stateName: data.stateName,
        })
        .where(eq(schema.parties.id, id))
        .returning()
        .get();

      if (!updated) {
        throw new Error("Party not found");
      }
      return updated;
    },
  );

  ipcMain.handle("parties:delete", (_, id: number) => {
    const result = db
      .delete(schema.parties)
      .where(eq(schema.parties.id, id))
      .run();
    return { success: result.changes > 0 };
  });

  // ==================== PRODUCTS ====================
  ipcMain.handle("products:getAll", () => {
    return db
      .select()
      .from(schema.products)
      .orderBy(desc(schema.products.id))
      .all();
  });

  ipcMain.handle("products:create", (_, data: { name: string }) => {
    return db
      .insert(schema.products)
      .values({
        name: data.name,
      })
      .returning()
      .get();
  });

  ipcMain.handle("products:update", (_, id: number, data: { name: string }) => {
    const updated = db
      .update(schema.products)
      .set({
        name: data.name,
      })
      .where(eq(schema.products.id, id))
      .returning()
      .get();

    if (!updated) {
      throw new Error("Product not found");
    }
    return updated;
  });

  ipcMain.handle("products:delete", (_, id: number) => {
    const result = db
      .delete(schema.products)
      .where(eq(schema.products.id, id))
      .run();
    return { success: result.changes > 0 };
  });

  // ==================== INVOICES ====================
  ipcMain.handle(
    "invoices:getAll",
    (
      _,
      params?: {
        page?: number;
        limit?: number;
        search?: string;
        partyId?: number;
        companyId?: number;
        fromDate?: string;
        toDate?: string;
      },
    ) => {
      const requestedPage = Math.max(1, Math.floor(Number(params?.page) || 1));
      const limit = Math.max(1, Math.floor(Number(params?.limit) || 10));
      const search = params?.search?.trim();

      const filterClauses: SQL[] = [];
      if (search) {
        const escapedSearch = search.replace(/[\\%_]/g, "\\$&");
        const searchPattern = `%${escapedSearch}%`;
        const searchCond = or(
          sql`${schema.invoices.invoiceNo} LIKE ${searchPattern} ESCAPE '\\'`,
          sql`${schema.invoices.partyName} LIKE ${searchPattern} ESCAPE '\\'`,
          sql`${schema.invoices.companyName} LIKE ${searchPattern} ESCAPE '\\'`,
          sql`${schema.invoices.invoiceDate} LIKE ${searchPattern} ESCAPE '\\'`,
        );
        if (searchCond) filterClauses.push(searchCond);
      }
      if (params?.partyId) {
        filterClauses.push(eq(schema.invoices.partyId, Number(params.partyId)));
      }
      if (params?.companyId) {
        filterClauses.push(
          eq(schema.invoices.companyId, Number(params.companyId)),
        );
      }
      if (params?.fromDate) {
        filterClauses.push(gte(schema.invoices.invoiceDate, params.fromDate));
      }
      if (params?.toDate) {
        filterClauses.push(lte(schema.invoices.invoiceDate, params.toDate));
      }

      const conditions =
        filterClauses.length > 0 ? and(...filterClauses) : undefined;

      // Count total matching records for pagination
      const countQuery = db
        .select({
          total: count(),
        })
        .from(schema.invoices);

      const [countResult] = conditions
        ? countQuery.where(conditions).all()
        : countQuery.all();
      const total = countResult?.total || 0;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const page = Math.min(requestedPage, totalPages);
      const offset = (page - 1) * limit;

      // Fetch page records
      const itemsQuery = db
        .select()
        .from(schema.invoices)
        .orderBy(desc(schema.invoices.id))
        .limit(limit)
        .offset(offset);

      const data = conditions
        ? itemsQuery.where(conditions).all()
        : itemsQuery.all();

      return {
        data,
        total,
        page,
        limit,
        totalPages,
      };
    },
  );

  ipcMain.handle("invoices:getById", (_, id: number) => {
    return (
      db
        .select()
        .from(schema.invoices)
        .where(eq(schema.invoices.id, id))
        .get() || null
    );
  });

  ipcMain.handle("invoices:create", (_, invoice: schema.InsertInvoice) => {
    try {
      const totalAmount = toFiniteNumber(invoice.totalAmount);
      return db
        .insert(schema.invoices)
        .values({
          invoiceNo: invoice.invoiceNo,
          invoiceTitle: invoice.invoiceTitle,
          invoiceDate: invoice.invoiceDate,
          companyId: invoice.companyId ?? null,
          partyId: invoice.partyId ?? null,
          companyName: invoice.companyName,
          companyAddress: invoice.companyAddress,
          companyGstin: invoice.companyGstin ?? "",
          companyStateName: invoice.companyStateName,
          partyName: invoice.partyName,
          partyAddress: invoice.partyAddress,
          partyGstin: invoice.partyGstin ?? "",
          partyStateName: invoice.partyStateName,
          items: Array.isArray(invoice.items) ? invoice.items : [],
          subtotal: toFiniteNumber(invoice.subtotal),
          gstEntries: Array.isArray(invoice.gstEntries)
            ? invoice.gstEntries
            : [],
          roundOff: toFiniteNumber(invoice.roundOff),
          totalAmount,
          transport: invoice.transport ?? "",
          declaration: invoice.declaration ?? "",
          status: "draft",
          isCanceled: false,
          cancelReason: "",
          createdAt: getLocalDateTimeString(),
        })
        .returning()
        .get();
    } catch (err: any) {
      if (err?.code === "SQLITE_CONSTRAINT_UNIQUE") {
        throw new Error(
          `Invoice number "${invoice.invoiceNo}" already exists.`,
        );
      }
      throw err;
    }
  });

  ipcMain.handle(
    "invoices:update",
    (_, id: number, invoice: schema.InsertInvoice) => {
      try {
        const existing = db
          .select()
          .from(schema.invoices)
          .where(eq(schema.invoices.id, id))
          .get();

        if (!existing) {
          throw new Error("Invoice not found");
        }
        if (existing.status !== "draft") {
          throw new Error("Only draft invoices can be updated");
        }

        const totalAmount = toFiniteNumber(invoice.totalAmount);
        return db
          .update(schema.invoices)
          .set({
            invoiceNo: invoice.invoiceNo,
            invoiceTitle: invoice.invoiceTitle,
            invoiceDate: invoice.invoiceDate,
            companyId: invoice.companyId ?? null,
            partyId: invoice.partyId ?? null,
            companyName: invoice.companyName,
            companyAddress: invoice.companyAddress,
            companyGstin: invoice.companyGstin ?? "",
            companyStateName: invoice.companyStateName,
            partyName: invoice.partyName,
            partyAddress: invoice.partyAddress,
            partyGstin: invoice.partyGstin ?? "",
            partyStateName: invoice.partyStateName,
            items: Array.isArray(invoice.items) ? invoice.items : [],
            subtotal: toFiniteNumber(invoice.subtotal),
            gstEntries: Array.isArray(invoice.gstEntries)
              ? invoice.gstEntries
              : [],
            roundOff: toFiniteNumber(invoice.roundOff),
            totalAmount,
            transport: invoice.transport ?? "",
            declaration: invoice.declaration ?? "",
          })
          .where(eq(schema.invoices.id, id))
          .returning()
          .get();
      } catch (err: any) {
        if (err?.code === "SQLITE_CONSTRAINT_UNIQUE") {
          throw new Error(
            `Invoice number "${invoice.invoiceNo}" already exists.`,
          );
        }
        throw err;
      }
    },
  );

  ipcMain.handle("invoices:publish", (_, id: number) => {
    return db.transaction((tx) => {
      const invoice = tx
        .select()
        .from(schema.invoices)
        .where(eq(schema.invoices.id, id))
        .get();

      if (!invoice) {
        throw new Error("Invoice not found");
      }
      if (invoice.status !== "draft") {
        throw new Error("Only draft invoices can be published");
      }

      const published = tx
        .update(schema.invoices)
        .set({ status: "published" })
        .where(eq(schema.invoices.id, id))
        .returning()
        .get();

      if (invoice.partyId != null) {
        const party = tx
          .select()
          .from(schema.parties)
          .where(eq(schema.parties.id, invoice.partyId))
          .get();

        if (!party) {
          throw new Error(
            "Associated party not found. Please edit the draft and select a valid party before publishing.",
          );
        }

        const totalAmount = toFiniteNumber(invoice.totalAmount);
        const newAmount = toFiniteNumber(party.amount) - totalAmount;
        tx.update(schema.parties)
          .set({ amount: newAmount })
          .where(eq(schema.parties.id, party.id))
          .run();

        tx.insert(schema.transactionLedgers)
          .values({
            partyId: party.id,
            partyName: party.name,
            partyGstin: party.gstin ?? "",
            invoiceId: invoice.id,
            invoiceNo: invoice.invoiceNo,
            entryDate: invoice.invoiceDate,
            description: `Invoice ${invoice.invoiceNo}`,
            debit: totalAmount,
            credit: 0,
            createdAt: getLocalDateTimeString(),
          })
          .run();
      }

      return published;
    });
  });

  ipcMain.handle(
    "invoices:cancel",
    (
      _,
      id: number,
      payload: { reason?: string; createReversalLedger?: boolean },
    ) => {
      return db.transaction((tx) => {
        const invoice = tx
          .select()
          .from(schema.invoices)
          .where(eq(schema.invoices.id, id))
          .get();

        if (!invoice) {
          throw new Error("Invoice not found");
        }
        if (invoice.status !== "published") {
          throw new Error("Only published invoices can be canceled");
        }

        const reason = (payload?.reason ?? "").trim();
        const updated = tx
          .update(schema.invoices)
          .set({
            status: "canceled",
            isCanceled: true,
            cancelReason: reason,
          })
          .where(eq(schema.invoices.id, id))
          .returning()
          .get();

        if (payload?.createReversalLedger && invoice.partyId != null) {
          const party = tx
            .select()
            .from(schema.parties)
            .where(eq(schema.parties.id, invoice.partyId))
            .get();

          if (party) {
            const creditAmount = toFiniteNumber(invoice.totalAmount);
            const newAmount = toFiniteNumber(party.amount) + creditAmount;
            tx.update(schema.parties)
              .set({ amount: newAmount })
              .where(eq(schema.parties.id, party.id))
              .run();

            tx.insert(schema.transactionLedgers)
              .values({
                partyId: party.id,
                partyName: party.name,
                partyGstin: party.gstin ?? "",
                invoiceId: invoice.id,
                invoiceNo: invoice.invoiceNo,
                entryDate: new Date().toISOString().slice(0, 10),
                description: reason
                  ? `Cancelled Invoice ${invoice.invoiceNo}: ${reason}`
                  : `Cancelled Invoice ${invoice.invoiceNo}`,
                debit: 0,
                credit: creditAmount,
                createdAt: getLocalDateTimeString(),
              })
              .run();
          }
        }

        return updated;
      });
    },
  );

  ipcMain.handle("invoices:delete", (_, id: number) => {
    const invoice = db
      .select()
      .from(schema.invoices)
      .where(eq(schema.invoices.id, id))
      .get();

    if (!invoice) {
      throw new Error("Invoice not found");
    }
    if (invoice.status !== "draft") {
      throw new Error("Only draft invoices can be deleted");
    }

    const result = db
      .delete(schema.invoices)
      .where(eq(schema.invoices.id, id))
      .run();
    return { success: result.changes > 0 };
  });

  // ==================== TRANSACTION LEDGERS ====================
  ipcMain.handle(
    "ledgers:getAll",
    (
      _,
      params?: {
        page?: number;
        limit?: number;
        search?: string;
        partyId?: number;
        companyId?: number;
        fromDate?: string;
        toDate?: string;
      },
    ) => {
      const requestedPage = Math.max(1, Math.floor(Number(params?.page) || 1));
      const limit = Math.max(1, Math.floor(Number(params?.limit) || 10));
      const search = params?.search?.trim();

      const filterClauses: SQL[] = [];
      if (search) {
        const escapedSearch = search.replace(/[\\%_]/g, "\\$&");
        const searchPattern = `%${escapedSearch}%`;
        const searchCond = or(
          sql`${schema.transactionLedgers.partyName} LIKE ${searchPattern} ESCAPE '\\'`,
          sql`${schema.transactionLedgers.partyGstin} LIKE ${searchPattern} ESCAPE '\\'`,
          sql`${schema.transactionLedgers.invoiceNo} LIKE ${searchPattern} ESCAPE '\\'`,
          sql`${schema.transactionLedgers.description} LIKE ${searchPattern} ESCAPE '\\'`,
          sql`${schema.transactionLedgers.entryDate} LIKE ${searchPattern} ESCAPE '\\'`,
        );
        if (searchCond) filterClauses.push(searchCond);
      }
      if (params?.partyId) {
        filterClauses.push(
          eq(schema.transactionLedgers.partyId, Number(params.partyId)),
        );
      }
      if (params?.companyId) {
        const companyId = Number(params.companyId);
        filterClauses.push(
          sql`EXISTS (SELECT 1 FROM ${schema.invoices} WHERE ${schema.invoices.id} = ${schema.transactionLedgers.invoiceId} AND ${schema.invoices.companyId} = ${companyId})`,
        );
      }
      if (params?.fromDate) {
        filterClauses.push(
          gte(schema.transactionLedgers.entryDate, params.fromDate),
        );
      }
      if (params?.toDate) {
        filterClauses.push(
          lte(schema.transactionLedgers.entryDate, params.toDate),
        );
      }

      const conditions =
        filterClauses.length > 0 ? and(...filterClauses) : undefined;

      const countQuery = db
        .select({ total: count() })
        .from(schema.transactionLedgers);

      const [countResult] = conditions
        ? countQuery.where(conditions).all()
        : countQuery.all();
      const total = countResult?.total || 0;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const page = Math.min(requestedPage, totalPages);
      const offset = (page - 1) * limit;

      const itemsQuery = db
        .select()
        .from(schema.transactionLedgers)
        .orderBy(desc(schema.transactionLedgers.id))
        .limit(limit)
        .offset(offset);

      const data = conditions
        ? itemsQuery.where(conditions).all()
        : itemsQuery.all();

      return {
        data,
        total,
        page,
        limit,
        totalPages,
      };
    },
  );

  ipcMain.handle(
    "ledgers:create",
    (
      _,
      data: {
        partyId: number;
        entryDate: string;
        description?: string;
        debit?: number;
        credit?: number;
      },
    ) => {
      const debit = Math.max(0, toFiniteNumber(data.debit));
      const credit = Math.max(0, toFiniteNumber(data.credit));

      if (debit <= 0 && credit <= 0) {
        throw new Error("Enter a debit or credit amount greater than 0");
      }
      if (debit > 0 && credit > 0) {
        throw new Error(
          "A ledger entry cannot have both debit and credit amounts",
        );
      }

      return db.transaction((tx) => {
        const party = tx
          .select()
          .from(schema.parties)
          .where(eq(schema.parties.id, data.partyId))
          .get();

        if (!party) {
          throw new Error("Party not found");
        }

        const newAmount = toFiniteNumber(party.amount) - debit + credit;
        tx.update(schema.parties)
          .set({ amount: newAmount })
          .where(eq(schema.parties.id, party.id))
          .run();

        return tx
          .insert(schema.transactionLedgers)
          .values({
            partyId: party.id,
            partyName: party.name,
            partyGstin: party.gstin ?? "",
            invoiceId: null,
            invoiceNo: null,
            entryDate: data.entryDate,
            description: (data.description ?? "").trim(),
            debit,
            credit,
            createdAt: getLocalDateTimeString(),
          })
          .returning()
          .get();
      });
    },
  );

  // ==================== PDF & PRINT ====================
  ipcMain.handle(
    "invoices:exportPdf",
    async (event, defaultFilename: string) => {
      const win = BrowserWindow.fromWebContents(event.sender);
      if (!win) return { success: false, error: "Window not found" };

      const safeFilename =
        path
          .basename(defaultFilename || "Invoice.pdf")
          .replace(/[<>:"/\\|?*]/g, "_") || "Invoice.pdf";

      const { filePath, canceled } = await dialog.showSaveDialog(win, {
        title: "Save Invoice as PDF",
        defaultPath: safeFilename,
        filters: [{ name: "PDF Files", extensions: ["pdf"] }],
      });

      if (canceled || !filePath) {
        return { success: false, canceled: true };
      }

      try {
        const pdfData = await event.sender.printToPDF({
          printBackground: true,
          pageSize: "A4",
          margins: {
            top: 0.3,
            bottom: 0.3,
            left: 0.3,
            right: 0.3,
          },
        });

        await fs.promises.writeFile(filePath, pdfData);
        return { success: true, filePath };
      } catch (err: any) {
        console.error("PDF generation failed:", err);
        return { success: false, error: err?.message || String(err) };
      }
    },
  );

  ipcMain.handle("invoices:print", async (event) => {
    const printers = await event.sender.getPrintersAsync();
    if (!printers || printers.length === 0) {
      return {
        success: false,
        noPrinters: true,
        error: "No printer found on this system",
      };
    }

    return new Promise<{
      success: boolean;
      canceled?: boolean;
      noPrinters?: boolean;
      error?: string;
    }>((resolve) => {
      event.sender.print(
        {
          silent: false,
          printBackground: true,
          usePrinterDefaultPageSize: true,
        },
        (success, failureReason) => {
          if (success) {
            resolve({ success: true });
          } else if (failureReason?.toLowerCase().includes("cancel")) {
            resolve({ success: false, canceled: true });
          } else {
            resolve({
              success: false,
              error: failureReason || "Unable to open print dialog.",
            });
          }
        },
      );
    });
  });
}
