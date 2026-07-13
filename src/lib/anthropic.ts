import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { PosterTheme } from "@/types";

/**
 * Génération IA des contenus du poster via l'API Anthropic.
 * Modèle : Claude Haiku (claude-haiku-4-5) — choisi pour son coût minimal,
 * conformément au cahier des charges.
 *
 * Contrat : si le véhicule est inconnu ou incertain, l'IA renvoie des champs
 * vides (`known: false`) → les champs de l'éditeur restent vides.
 */

const MODEL = "claude-haiku-4-5";

export interface AiPosterContent {
  known: boolean;
  title: string;
  subtitle: string;
  body: string;
  specs: { label: string; value: string }[];
  stats: { label: string; value: number }[];
}

const OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    known: {
      type: "boolean",
      description:
        "true uniquement si le véhicule est identifié avec certitude. false sinon (tous les autres champs restent vides).",
    },
    title: { type: "string", description: "Nom complet du modèle, ex: 'PORSCHE 911 GT3 RS'" },
    subtitle: {
      type: "string",
      description: "Sous-titre court : génération/années de production, ex: '992 — 2022 à aujourd'hui'",
    },
    body: {
      type: "string",
      description:
        "Pour le thème 'heritage' : histoire du modèle en 60-90 mots, français soigné. Sinon: phrase d'accroche courte.",
    },
    specs: {
      type: "array",
      description:
        "6 caractéristiques techniques vérifiables (Moteur, Puissance, 0-100 km/h, Vitesse max, Transmission, Poids). Valeurs vides si incertaines.",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "string" },
        },
        required: ["label", "value"],
        additionalProperties: false,
      },
    },
    stats: {
      type: "array",
      description:
        "4 notes sur 100 pour la carte collection : Vitesse, Accélération, Tenue de route, Rareté.",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "integer" },
        },
        required: ["label", "value"],
        additionalProperties: false,
      },
    },
  },
  required: ["known", "title", "subtitle", "body", "specs", "stats"],
  additionalProperties: false,
} as const;

const EMPTY: AiPosterContent = {
  known: false,
  title: "",
  subtitle: "",
  body: "",
  specs: [],
  stats: [],
};

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}

/**
 * Génère la fiche technique / l'histoire / les stats d'un véhicule.
 * Renvoie des champs vides si le modèle n'est pas identifié avec certitude.
 */
export async function generatePosterContent(params: {
  make: string;
  model: string;
  year?: string;
  theme: PosterTheme;
}): Promise<AiPosterContent> {
  const { make, model, year, theme } = params;

  const themeHint =
    theme === "heritage"
      ? "Le thème est 'Histoire du Modèle' : soigne particulièrement le champ `body` (histoire et héritage du modèle, 60-90 mots)."
      : theme === "collector_card"
        ? "Le thème est 'Carte Collection' : soigne particulièrement `stats` (notes réalistes sur 100) et un `body` d'une phrase."
        : "Le thème est 'Fiche Technique' : soigne particulièrement `specs` (valeurs chiffrées exactes).";

  try {
    const response = await getClient().messages.create({
      model: MODEL,
      max_tokens: 1024,
      system:
        "Tu es un expert automobile encyclopédique. Tu produis des contenus factuels et vérifiables pour des posters " +
        "d'art automobile, en français. Si tu n'identifies pas le véhicule avec certitude, réponds known=false et " +
        "laisse tous les champs vides — n'invente JAMAIS de données.",
      messages: [
        {
          role: "user",
          content: `Véhicule : ${make} ${model}${year ? ` (${year})` : ""}.\n${themeHint}`,
        },
      ],
      output_config: {
        format: {
          type: "json_schema",
          schema: OUTPUT_SCHEMA as unknown as Record<string, unknown>,
        },
      },
    });

    if (response.stop_reason === "refusal") return EMPTY;

    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return EMPTY;

    const parsed = JSON.parse(text.text) as AiPosterContent;
    if (!parsed.known) return EMPTY;
    return parsed;
  } catch (err) {
    console.error("[anthropic] génération échouée:", err);
    return EMPTY;
  }
}
