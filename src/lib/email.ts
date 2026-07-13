import "server-only";
import { Resend } from "resend";
import { formatPrice } from "@/lib/products";

/**
 * Emails transactionnels (Resend) :
 *  - confirmation de commande après paiement,
 *  - email de suivi dès réception du tracking Printoclock.
 */

let resend: Resend | null = null;
function getResend(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null;
  if (!resend) resend = new Resend(process.env.RESEND_API_KEY);
  return resend;
}

const FROM = process.env.EMAIL_FROM ?? "POD Posters <onboarding@resend.dev>";

function layout(title: string, inner: string): string {
  return `<!doctype html>
<html><body style="margin:0;background:#0a0a0c;font-family:Helvetica,Arial,sans-serif;color:#e8e8ea;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;">
    <p style="letter-spacing:4px;font-size:12px;color:#d4af37;margin:0 0 8px;">POD POSTERS</p>
    <h1 style="font-size:22px;margin:0 0 24px;color:#ffffff;">${title}</h1>
    ${inner}
    <p style="margin-top:40px;font-size:12px;color:#77777d;">
      POD Posters — Posters automobiles personnalisés, imprimés en France.
    </p>
  </div>
</body></html>`;
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  amountTotal: number;
  items: { label: string; quantity: number }[];
}) {
  const client = getResend();
  if (!client) {
    console.warn("[email] RESEND_API_KEY absent — email de confirmation non envoyé.");
    return;
  }

  const rows = params.items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #232328;">${i.label}</td>
         <td style="padding:8px 0;border-bottom:1px solid #232328;text-align:right;">× ${i.quantity}</td></tr>`
    )
    .join("");

  await client.emails.send({
    from: FROM,
    to: params.to,
    subject: `Commande ${params.orderNumber} confirmée — votre poster part en impression 🏁`,
    html: layout(
      `Merci ${params.customerName || ""} !`,
      `<p style="line-height:1.6;color:#b7b7bd;">Votre paiement est confirmé. Votre poster personnalisé est transmis
       à notre atelier d'impression. Vous recevrez un email avec le numéro de suivi dès l'expédition.</p>
       <table style="width:100%;border-collapse:collapse;margin:24px 0;font-size:14px;color:#e8e8ea;">${rows}</table>
       <p style="font-size:16px;"><strong>Total : ${formatPrice(params.amountTotal)}</strong></p>
       <p style="font-size:13px;color:#77777d;">Référence : ${params.orderNumber}</p>`
    ),
  });
}

export async function sendShippingEmail(params: {
  to: string;
  orderNumber: string;
  customerName: string;
  trackingNumber: string;
  trackingUrl?: string | null;
  carrier?: string | null;
}) {
  const client = getResend();
  if (!client) {
    console.warn("[email] RESEND_API_KEY absent — email de suivi non envoyé.");
    return;
  }

  const trackingBlock = params.trackingUrl
    ? `<a href="${params.trackingUrl}" style="display:inline-block;background:#d4af37;color:#0a0a0c;text-decoration:none;
       padding:12px 24px;border-radius:6px;font-weight:bold;margin:16px 0;">Suivre mon colis</a>`
    : "";

  await client.emails.send({
    from: FROM,
    to: params.to,
    subject: `Votre poster est en route 🚚 — Commande ${params.orderNumber}`,
    html: layout(
      "Votre poster a été expédié !",
      `<p style="line-height:1.6;color:#b7b7bd;">Bonne nouvelle ${params.customerName || ""} : votre poster vient de
       quitter l'atelier${params.carrier ? ` via ${params.carrier}` : ""}.</p>
       <p style="font-size:15px;">Numéro de suivi : <strong>${params.trackingNumber}</strong></p>
       ${trackingBlock}
       <p style="font-size:13px;color:#77777d;">Référence : ${params.orderNumber}</p>`
    ),
  });
}
