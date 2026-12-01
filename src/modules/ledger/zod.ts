import { z } from "zod";

export const ledgerFormSchema = z.object({
  partyId: z
    .number({ required_error: "Please select a party" })
    .int()
    .positive("Please select a party"),
  entryDate: z.string().min(1, "Date is required"),
  type: z.enum(["DEBIT", "CREDIT"]),
  amount: z.number().positive("Amount must be greater than 0"),
  description: z.string().optional(),
});

export type LedgerFormSchemaType = z.infer<typeof ledgerFormSchema>;
