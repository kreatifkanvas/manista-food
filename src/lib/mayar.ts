export interface CreateMayarInvoiceInput {
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  totalAmount: number;
  description: string;
  items: {
    name: string;
    quantity: number;
    rate: number;
  }[];
  redirectUrl: string;
  expiredAt: Date;
}

export interface CreateMayarInvoiceResult {
  mode: "live" | "simulation";
  mayarPaymentId: string;
  mayarPaymentUrl: string;
}

export async function createMayarInvoice(
  input: CreateMayarInvoiceInput
): Promise<CreateMayarInvoiceResult> {
  const apiKey = process.env.MAYAR_API_KEY?.trim();
  const baseUrl = (process.env.MAYAR_BASE_URL || "https://api.mayar.io").replace(
    /\/$/,
    ""
  );

  // If API Key is configured, call real Mayar Headless API v2
  if (apiKey) {
    const fallbackEmail =
      input.customerEmail && input.customerEmail.includes("@")
        ? input.customerEmail
        : `${input.customerPhone}@customer.manistafoodbali.com`;

    const response = await fetch(`${baseUrl}/hl/v2/invoice/create`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: input.customerName,
        email: fallbackEmail,
        mobile: input.customerPhone,
        redirectUrl: input.redirectUrl,
        description: input.description,
        expiredAt: input.expiredAt.toISOString(),
        items: input.items.map((item) => ({
          quantity: item.quantity,
          rate: item.rate,
          description: item.name,
        })),
        extraData: {
          invoiceNumber: input.invoiceNumber,
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Mayar API error:", response.status, errorText);
      throw new Error(
        `Gagal membuat invoice Mayar (${response.status}). Pastikan MAYAR_API_KEY valid.`
      );
    }

    const json = await response.json();
    const data = json?.data || {};
    const paymentId = data.id || data.transactionId || `mayar-${Date.now()}`;
    const paymentUrl =
      data.link ||
      data.paymentUrl ||
      `${process.env.NEXT_PUBLIC_APP_URL || ""}/payment/${input.invoiceNumber}`;

    return {
      mode: "live",
      mayarPaymentId: String(paymentId),
      mayarPaymentUrl: String(paymentUrl),
    };
  }

  // Local Sandbox Simulation Mode (works seamlessly without live Mayar credentials)
  return {
    mode: "simulation",
    mayarPaymentId: `mayar-sim-${Date.now()}`,
    mayarPaymentUrl: `/payment/${input.invoiceNumber}`,
  };
}

