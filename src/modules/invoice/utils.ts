import { TInvoiceSchema } from "./schema";

/** Converts a persisted invoice DB record into the preview shape expected by InvoiceViewModal. */
export function mapInvoiceDocToPreview(
  inv: TInvoiceSchema["Doc"],
): TInvoiceSchema["Preview"] {
  return {
    company: {
      address: inv?.companyAddress,
      gstin: inv?.companyGstin,
      id: inv?.companyId,
      name: inv?.companyName,
      stateName: inv?.companyStateName,
    },
    party: {
      address: inv?.partyAddress,
      gstin: inv?.partyGstin,
      id: inv?.partyId,
      name: inv?.partyName,
      stateName: inv?.partyStateName,
    },
    transport: inv?.transport ?? "",
    declaration: inv?.declaration,
    gstEntries: inv?.gstEntries,
    invoiceDate: inv?.invoiceDate,
    invoiceNo: inv?.invoiceNo,
    invoiceTitle: inv?.invoiceTitle,
    roundOff: inv?.roundOff,
    items: (inv?.items || [])?.map((item) => ({
      amount: item?.amount,
      id: item?.id,
      per: item?.per,
      product: {
        id: item?.productId,
        name: item?.productName,
      },
      quantity: item?.quantity,
      rate: item?.rate,
    })),
    subtotal: inv?.subtotal,
    totalAmount: inv?.totalAmount,
  };
}
