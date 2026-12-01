import { numberSchema, stringSchema } from "@/lib/zod";
import { z } from "zod";

export const ledgerFormSchema = z.object({
  partyId: numberSchema("Party").int().positive("Please select a party"),
  entryDate: stringSchema("Entry date", 1, 50),
  type: z.enum(["DEBIT", "CREDIT"]),
  amount: numberSchema("Amount").positive("Amount must be greater than 0"),
  description: z
    .string()
    .trim()
    .max(500, "Description can't be more than 500 characters long")
    .optional(),
});

export type LedgerFormSchemaType = z.infer<typeof ledgerFormSchema>;
