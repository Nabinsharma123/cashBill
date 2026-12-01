export type TLedgerSchema = {
  Doc: {
    id: number;
    partyId: number;
    partyName: string;
    partyGstin: string;
    invoiceId?: number | null;
    invoiceNo?: string | null;
    entryDate: string;
    description: string;
    debit: number;
    credit: number;
    createdAt?: string;
  };

  CreatePayload: {
    partyId: number;
    entryDate: string;
    description?: string;
    debit?: number;
    credit?: number;
  };
};
