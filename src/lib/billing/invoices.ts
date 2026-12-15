/**
 * Invoices / receipts (10e): one interface, so the issuer can be chosen later
 * (the provider's own documents, or a service like Green Invoice / iCount / Rivhit).
 * Until then nothing is issued and the payment simply has no invoice number.
 */
export type InvoiceInput = {
  paymentId: string;
  userEmail: string;
  userName: string;
  amountAgorot: number;
  description: string;
  paidAt: string;
};

export type IssuedInvoice = { number: string; url: string };

export interface InvoiceIssuer {
  readonly id: string;
  /** null = not issued (not configured). */
  issue(input: InvoiceInput): Promise<IssuedInvoice | null>;
}

export const noInvoices: InvoiceIssuer = {
  id: "none",
  async issue() {
    return null;
  },
};

export function getInvoiceIssuer(): InvoiceIssuer {
  return noInvoices;
}
