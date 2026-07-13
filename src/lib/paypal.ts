import "server-only";

/**
 * Intégration PayPal via l'API REST v2 (Orders).
 * Flux : create order → redirection approbation → capture au retour.
 */

const BASE =
  process.env.PAYPAL_ENV === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";

async function getAccessToken(): Promise<string> {
  const auth = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString("base64");

  const res = await fetch(`${BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`PayPal OAuth échoué (${res.status})`);
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export interface PayPalOrderResult {
  id: string;
  approveUrl: string;
}

/** Crée une commande PayPal et renvoie l'URL d'approbation. */
export async function createPayPalOrder(params: {
  amountTotal: number; // centimes
  reference: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<PayPalOrderResult> {
  const token = await getAccessToken();
  const res = await fetch(`${BASE}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: params.reference,
          amount: {
            currency_code: "EUR",
            value: (params.amountTotal / 100).toFixed(2),
          },
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            shipping_preference: "GET_FROM_FILE",
            user_action: "PAY_NOW",
            return_url: params.returnUrl,
            cancel_url: params.cancelUrl,
          },
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`PayPal create order échoué (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as {
    id: string;
    links: { rel: string; href: string }[];
  };
  const approveUrl =
    data.links.find((l) => l.rel === "payer-action")?.href ??
    data.links.find((l) => l.rel === "approve")?.href;
  if (!approveUrl) throw new Error("PayPal: URL d'approbation absente.");
  return { id: data.id, approveUrl };
}

export interface PayPalCaptureResult {
  status: string;
  payerEmail: string;
  payerName: string;
  shipping: {
    name: string;
    line1: string;
    line2?: string;
    postalCode: string;
    city: string;
    country: string;
  } | null;
}

/** Capture le paiement d'une commande PayPal approuvée. */
export async function capturePayPalOrder(orderId: string): Promise<PayPalCaptureResult> {
  const token = await getAccessToken();
  const res = await fetch(`${BASE}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    throw new Error(`PayPal capture échouée (${res.status}): ${await res.text()}`);
  }

  const data = (await res.json()) as {
    status: string;
    payer?: { email_address?: string; name?: { given_name?: string; surname?: string } };
    purchase_units?: {
      shipping?: {
        name?: { full_name?: string };
        address?: {
          address_line_1?: string;
          address_line_2?: string;
          postal_code?: string;
          admin_area_2?: string;
          country_code?: string;
        };
      };
    }[];
  };

  const shipping = data.purchase_units?.[0]?.shipping;
  return {
    status: data.status,
    payerEmail: data.payer?.email_address ?? "",
    payerName: [data.payer?.name?.given_name, data.payer?.name?.surname].filter(Boolean).join(" "),
    shipping: shipping?.address
      ? {
          name: shipping.name?.full_name ?? "",
          line1: shipping.address.address_line_1 ?? "",
          line2: shipping.address.address_line_2,
          postalCode: shipping.address.postal_code ?? "",
          city: shipping.address.admin_area_2 ?? "",
          country: shipping.address.country_code ?? "FR",
        }
      : null,
  };
}
