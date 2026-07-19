/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { getGeminiClient } from "./decisionEngine.ts";

/**
 * Deterministic fallback multilingual assistant logic.
 * Detects keywords in English, Spanish, French, or Arabic and returns responsive phrases.
 * @param query - Sanitized query from the user
 * @returns Pre-programmed multilingual responses split into chunks for simulated streaming.
 */
export function getMultilingualFallbackResponse(query: string): string[] {
  const text = query.toLowerCase();

  // Spanish Detection
  if (
    text.includes("hola") ||
    text.includes("bano") ||
    text.includes("baño") ||
    text.includes("estadio") ||
    text.includes("comida") ||
    text.includes("ayuda") ||
    text.includes("donde") ||
    text.includes("dónde")
  ) {
    if (text.includes("bano") || text.includes("baño")) {
      return [
        "¡Hola! ",
        "Los baños accesibles están disponibles en todos los niveles del estadio. ",
        "En la zona de comida (Zona C), los encontrará justo detrás del sector de concesiones 4.",
      ];
    }
    if (text.includes("comida") || text.includes("hambre")) {
      return [
        "¡Hola! ",
        "La plaza de comidas principal está en la Zona C (Gradas Sur). ",
        "Ofrecemos opciones veganas, sin gluten y comida halal.",
      ];
    }
    return [
      "¡Hola! ",
      "Bienvenido a StadiumIQ para la Copa Mundial de la FIFA 2026. ",
      "¿En qué puedo ayudarle hoy con respecto a la navegación, reglas del estadio o transporte?",
    ];
  }

  // French Detection
  if (
    text.includes("bonjour") ||
    text.includes("toilette") ||
    text.includes("stade") ||
    text.includes("nourriture") ||
    text.includes("billet") ||
    text.includes("aide") ||
    text.includes("ou") ||
    text.includes("où")
  ) {
    if (text.includes("toilette")) {
      return [
        "Bonjour! ",
        "Des toilettes adaptées et accessibles sont disponibles à chaque niveau du stade. ",
        "Près de l'aire de restauration (Zone C), elles se trouvent juste derrière le kiosque n°4.",
      ];
    }
    if (text.includes("nourriture") || text.includes("manger")) {
      return [
        "Bonjour! ",
        "La zone principale de restauration se trouve en Zone C. ",
        "Des repas végétariens, sans gluten et halal y sont servis.",
      ];
    }
    return [
      "Bonjour! ",
      "Bienvenue sur StadiumIQ pour la Coupe du Monde de la FIFA 2026. ",
      "Comment puis-je vous aider aujourd'hui pour votre orientation ou vos questions logistiques?",
    ];
  }

  // Arabic Detection
  if (
    text.includes("مرحبا") ||
    text.includes("حمام") ||
    text.includes("اين") ||
    text.includes("أين") ||
    text.includes("ملعب") ||
    text.includes("مساعدة") ||
    text.includes("طعام")
  ) {
    if (text.includes("حمام")) {
      return [
        "مرحباً! ",
        "تتوفر دورات المياه المخصصة لذوي الاحتياجات الخاصة في جميع مستويات الملعب. ",
        "في منطقة الطعام (المنطقة C)، ستجدها خلف منصة الأطعمة رقم 4 مباشرةً.",
      ];
    }
    if (text.includes("طعام") || text.includes("أكل")) {
      return [
        "مرحباً! ",
        "منطقة الطعام الرئيسية تقع في المنطقة C (المدرجات الجنوبية). ",
        "نوفر خيارات نباتية، خالية من الغلوتين، وأطعمة حلال.",
      ];
    }
    return [
      "مرحباً بك ",
      "في منصة StadiumIQ لكأس العالم FIFA 2026. ",
      "كيف يمكنني مساعدتك اليوم في التنقل، أو معرفة قواعد الملعب والخدمات اللوجستية؟",
    ];
  }

  // Default English responses
  if (text.includes("restroom") || text.includes("bathroom") || text.includes("toilet")) {
    return [
      "Hello! ",
      "Accessible restrooms are located on all concourse levels of the stadium. ",
      "In the South Stands Food Court (Zone C), restrooms can be found directly behind concessions counter #4.",
    ];
  }
  if (text.includes("food") || text.includes("eat") || text.includes("concession")) {
    return [
      "Hello! ",
      "The main food court is in Zone C (South Stands). ",
      "All stadium concessions offer diverse dietary menus including halal, vegetarian, and gluten-free items.",
    ];
  }
  if (text.includes("accessible") || text.includes("wheelchair") || text.includes("sensory")) {
    return [
      "Hello! ",
      "StadiumIQ provides fully accessible step-free routes across all zones. ",
      "Sensory-friendly quiet rooms are located in Zone A (Main Entrance Plaza) and Zone D (VIP Suite Level).",
    ];
  }

  return [
    "Hello! ",
    "Welcome to StadiumIQ for the FIFA World Cup 2026. ",
    "I can assist you in English, Spanish, French, or Arabic. How can I help you with navigation, transport wait-times, or stadium logistics today?",
  ];
}

/**
 * Handles streaming response from the AI or fallback engine.
 * @param query - The user chat input
 * @param onChunk - Callback triggered for every text chunk generated
 */
export async function streamAssistantResponse(
  query: string,
  onChunk: (chunkText: string) => void
): Promise<void> {
  const ai = getGeminiClient();
  if (!ai) {
    const fallbackChunks = getMultilingualFallbackResponse(query);
    for (const chunk of fallbackChunks) {
      onChunk(chunk);
      // Introduce a slight delay to simulate streaming response
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    return;
  }

  try {
    const responseStream = await ai.models.generateContentStream({
      model: "gemini-3.5-flash",
      contents: query,
      config: {
        systemInstruction: `You are the StadiumIQ Multilingual Assistant for FIFA World Cup 2026 stadium fans.
Your goal is to answer fan wayfinding, seating, transport, concessions, rules, and logistics questions.
IMPORTANT: You MUST detect the language of the user's input (e.g. English, Spanish, French, Arabic, etc.) and reply in that EXACT language.
Keep your answers highly professional, positive, concise (under 3 sentences), and focused on the World Cup stadium context.`,
      },
    });

    for await (const chunk of responseStream) {
      if (chunk.text) {
        onChunk(chunk.text);
      }
    }
  } catch (err) {
    console.error("AI Assistant streaming failed, using fallback:", err);
    const fallbackChunks = getMultilingualFallbackResponse(query);
    for (const chunk of fallbackChunks) {
      onChunk(chunk);
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
  }
}
