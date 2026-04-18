/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";
import { GenerationSettings, STYLES } from "../types";

export const generateImage = async (settings: GenerationSettings) => {
  // Use user key if available, fallback to system key. 
  const apiKey = (import.meta as any).env?.VITE_API_KEY || (process as any).env?.VITE_API_KEY || (process as any).env?.GEMINI_API_KEY || (process as any).env?.VITE_GEMINI_API_KEY || '';
  const ai = new GoogleGenAI({ apiKey });
  
  // Mapping 'Nano Banana' to gemini-2.0-flash-exp for speed and quality
  const model = 'gemini-2.0-flash-exp';
  
  const faceInstruction = settings.identityImage 
    ? "EXTREMELY IMPORTANT: The person in the attached image is the subject. Maintain their facial features, identity, and appearance perfectly in the generated image. Avoid any facial distortion." 
    : "";

  const contents = {
    parts: [
      { text: `${faceInstruction} Create a high-quality ${settings.style} image. Style nuances: ${STYLES.find(s => s.id === settings.style)?.description}. Prompt: ${settings.prompt}. Resolution: ${settings.resolution}.` },
      ...(settings.identityImage ? [{ inlineData: { data: settings.identityImage.split(',')[1], mimeType: 'image/png' } }] : []),
    ],
  };

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      imageConfig: {
        aspectRatio: settings.aspectRatio as any,
      },
    },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
};

export const generateVideo = async (settings: GenerationSettings, onProgress?: (msg: string) => void) => {
  // Veo models MANDATORILY require user-selected API key
  const apiKey = (import.meta as any).env?.VITE_API_KEY || (process as any).env?.VITE_API_KEY || (process as any).env?.GEMINI_API_KEY || (process as any).env?.VITE_GEMINI_API_KEY || '';
  if (!apiKey) throw new Error("Chave API não encontrada. Por favor, selecione uma chave no diálogo superior.");
  
  const ai = new GoogleGenAI({ apiKey });
  const modelName = settings.resolution === '4K' ? 'veo-3.1-generate-preview' : 'veo-3.1-lite-generate-preview';
  
  const faceInstruction = settings.identityImage 
    ? "Maintain the facial identity of the person provided in the reference image throughout the video." 
    : "";

  let operation = await ai.models.generateVideos({
    model: modelName,
    prompt: `${faceInstruction} Cinematic professional video in ${settings.style} style. ${settings.prompt}. Movement: 24fps motion, steady cam tracking, professional lighting.`,
    config: {
      numberOfVideos: 1,
      resolution: (settings.resolution.includes('4K') ? '4k' : settings.resolution.includes('1080') ? '1080p' : '720p') as any,
      aspectRatio: (settings.aspectRatio === '9:16' ? '9:16' : '16:9') as any,
    }
  });

  // Polling loop as per Gemini API rules
  while (!operation.done) {
    onProgress?.("O motor de IA está renderizando os frames... (isto pode levar 1-2 minutos)");
    await new Promise(resolve => setTimeout(resolve, 10000));
    operation = await (ai as any).operations.getVideosOperation({ operation });
  }

  const downloadLink = (operation as any).response?.generatedVideos?.[0]?.video?.uri;
  if (!downloadLink) throw new Error("Vídeo não pôde ser recuperado.");

  // Fetch the video with the API key in headers to avoid 403
  const fetchResponse = await fetch(downloadLink, {
    method: 'GET',
    headers: {
      'x-goog-api-key': apiKey,
    },
  });

  if (!fetchResponse.ok) throw new Error("Erro ao baixar o vídeo gerado.");
  
  const blob = await fetchResponse.blob();
  return URL.createObjectURL(blob);
};
