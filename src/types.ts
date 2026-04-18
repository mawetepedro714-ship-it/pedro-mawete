/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GenerationMode = 'image' | 'video';

export interface GenerationSettings {
  prompt: string;
  negativePrompt?: string;
  aspectRatio: string;
  resolution: string;
  fps?: number;
  style: string;
  identityImage?: string; // base64
}

export interface GenerationResult {
  id: string;
  type: GenerationMode;
  url: string;
  status: 'pending' | 'completed' | 'failed';
  timestamp: number;
}

export const STYLES = [
  { id: 'cinematic', name: 'Cinematográfico', description: 'Hollywood / Netflix style', icon: 'Film' },
  { id: 'realistic', name: 'Realista Ultra HD', description: 'Fiel à realidade', icon: 'Camera' },
  { id: 'anime', name: 'Anime / Manga', description: 'Estilo artístico japonês', icon: 'Sparkles' },
  { id: 'advertising', name: 'Publicidade Premium', description: 'Look comercial limpo', icon: 'ShoppingBag' },
  { id: '3d-render', name: '3D Render / CGI', description: 'Estilo Pixar/Gaming', icon: 'Box' },
  { id: 'scifi', name: 'Futurista / Sci-Fi', description: 'Estilo cyberpunk', icon: 'Zap' },
  { id: 'vintage', name: 'Vintage / Filme Antigo', description: 'Grão de película', icon: 'History' },
];

export const ASPECT_RATIOS = [
  { id: '1:1', name: '1:1', description: 'Instagram', value: '1:1' },
  { id: '9:16', name: '9:16', description: 'TikTok/Reels', value: '9:16' },
  { id: '16:9', name: '16:9', description: 'YouTube', value: '16:9' },
  { id: '21:9', name: '21:9', description: 'Cinema', value: '21:9' },
];

export const RESOLUTIONS = [
  { id: '720p', name: 'HD (720p)' },
  { id: '1080p', name: 'Full HD (1080p)' },
  { id: '2K', name: '2K (2560px)' },
  { id: '4K', name: '4K (Ultra HD)' },
];
