/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useCallback, useEffect } from 'react';
import { 
  Plus, 
  Image as ImageIcon, 
  Video as VideoIcon, 
  Settings, 
  History, 
  Upload, 
  Download, 
  Play, 
  Info, 
  ChevronRight,
  Sparkles,
  Camera,
  Film,
  Zap,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  Heart
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useDropzone } from 'react-dropzone';
import { cn } from './lib/utils';
import { 
  GenerationMode, 
  GenerationSettings, 
  GenerationResult, 
  STYLES, 
  ASPECT_RATIOS, 
  RESOLUTIONS 
} from './types';
import { generateImage, generateVideo } from './services/geminiService';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    }
  }
}

export default function App() {
  const [mode, setMode] = useState<GenerationMode>('image');
  const [settings, setSettings] = useState<GenerationSettings>({
    prompt: '',
    aspectRatio: '1:1',
    resolution: '1080p',
    style: 'cinematic',
  });
  const [history, setHistory] = useState<GenerationResult[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationProgress, setGenerationProgress] = useState<string>("");
  const [currentResult, setCurrentResult] = useState<GenerationResult | null>(null);
  const [identityImage, setIdentityImage] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(true);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const has = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(has);
      }
    };
    checkKey();
  }, []);

  // File Upload for Identity Preservation
  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    const reader = new FileReader();
    reader.onload = () => {
      setIdentityImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false
  } as any);

  const handleExport = useCallback(() => {
    if (!currentResult?.url) return;
    const link = document.createElement('a');
    link.href = currentResult.url;
    link.download = `cinegen-${currentResult.type}-${currentResult.id}.${currentResult.type === 'image' ? 'png' : 'mp4'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [currentResult]);
  const handleSelectKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const handleGenerate = async () => {
    if (!settings.prompt) return;
    
    // For video, ensure key is selected (standard models often work with system key, but Veo/Pro need user key)
    if (mode === 'video' && !hasApiKey) {
      handleSelectKey();
      return;
    }

    setIsGenerating(true);
    setGenerationProgress("Iniciando motores de IA...");
    try {
      if (mode === 'image') {
        const imageUrl = await generateImage({ ...settings, identityImage: identityImage || undefined });
        const newResult: GenerationResult = {
          id: Math.random().toString(36).substr(2, 9),
          type: 'image',
          url: imageUrl,
          status: 'completed',
          timestamp: Date.now(),
        };
        setCurrentResult(newResult);
        setHistory(prev => [newResult, ...prev]);
      } else {
        const videoUrl = await generateVideo(settings, (msg) => setGenerationProgress(msg));
        
        const newResult: GenerationResult = {
          id: Math.random().toString(36).substr(2, 9),
          type: 'video',
          url: videoUrl,
          status: 'completed',
          timestamp: Date.now(),
        };
        setCurrentResult(newResult);
        setHistory(prev => [newResult, ...prev]);
      }
    } catch (error: any) {
      console.error(error);
      if (error.message?.includes("Requested entity was not found") || error.message?.includes("Chave API")) {
        setHasApiKey(false);
        alert('É necessário selecionar uma Chave API válida para continuar.');
        handleSelectKey();
      } else {
        alert(`Erro na geração: ${error.message || 'Tente novamente.'}`);
      }
    } finally {
      setIsGenerating(false);
      setGenerationProgress("");
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden selection:bg-orange-500/30">
      {/* Sidebar */}
      <aside className="w-80 flex flex-col glass border-r border-white/10 z-20">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
              <Sparkles className="text-white w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 font-display">
              CineGen AI
            </h1>
          </div>

          <div className="flex bg-zinc-900/50 p-1 rounded-lg mb-8 border border-white/5">
            <button 
              onClick={() => setMode('image')}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all",
                mode === 'image' ? "bg-zinc-800 text-white shadow-sm" : "text-zinc-400 hover:text-white"
              )}
            >
              <ImageIcon className="w-4 h-4" />
              Imagens
            </button>
            <button 
              onClick={() => setMode('video')}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all",
                mode === 'video' ? "bg-zinc-800 text-white shadow-sm" : "text-zinc-400 hover:text-white"
              )}
            >
              <VideoIcon className="w-4 h-4" />
              Vídeos
            </button>
          </div>

          <div className="space-y-6 overflow-y-auto max-h-[calc(100vh-280px)] pr-1 custom-scrollbar">
            <section>
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 block">
                Prompt Positivo
              </label>
              <textarea 
                value={settings.prompt}
                onChange={(e) => setSettings({ ...settings, prompt: e.target.value })}
                placeholder="Ex: Cinematic shot of a futuristic city..."
                className="w-full bg-zinc-900 border border-white/5 rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500/50 transition-all min-h-[120px] resize-none"
              />
            </section>

            <section>
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 block">
                Estilo Visual
              </label>
              <div className="grid grid-cols-1 gap-2">
                {STYLES.map((style) => (
                  <button
                    key={style.id}
                    onClick={() => setSettings({ ...settings, style: style.id })}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-xl border text-left transition-all group",
                      settings.style === style.id 
                        ? "bg-orange-500/10 border-orange-500/50 text-orange-400" 
                        : "bg-zinc-900/50 border-white/5 text-zinc-400 hover:border-white/10"
                    )}
                  >
                    <div className={cn(
                      "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                      settings.style === style.id ? "bg-orange-500 text-white" : "bg-zinc-800 group-hover:bg-zinc-700"
                    )}>
                      {style.id === 'cinematic' && <Film className="w-4 h-4" />}
                      {style.id === 'realistic' && <Camera className="w-4 h-4" />}
                      {style.id === 'anime' && <Sparkles className="w-4 h-4" />}
                      {style.id === '3d-render' && <Zap className="w-4 h-4" />}
                      {style.id !== 'cinematic' && style.id !== 'realistic' && style.id !== 'anime' && style.id !== '3d-render' && <ImageIcon className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{style.name}</p>
                      <p className="text-[10px] opacity-60">{style.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 block">
                Configurações
              </label>
              <div className="space-y-4">
                <div>
                  <p className="text-[11px] text-zinc-500 mb-2">Proporção (Aspect Ratio)</p>
                  <div className="grid grid-cols-4 gap-2">
                    {ASPECT_RATIOS.map(ar => (
                      <button
                        key={ar.id}
                        onClick={() => setSettings({ ...settings, aspectRatio: ar.value })}
                        className={cn(
                          "py-2 text-[10px] font-bold rounded-md border transition-all",
                          settings.aspectRatio === ar.value ? "bg-white text-black border-white" : "border-white/10 text-zinc-400 hover:bg-white/5"
                        )}
                      >
                        {ar.name}
                      </button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <p className="text-[11px] text-zinc-500 mb-2">Resolução</p>
                  <select 
                    value={settings.resolution}
                    onChange={(e) => setSettings({ ...settings, resolution: e.target.value })}
                    className="w-full bg-zinc-900 border border-white/5 rounded-lg p-2 text-xs focus:outline-none"
                  >
                    {RESOLUTIONS.map(res => (
                      <option key={res.id} value={res.id}>{res.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section>
              <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 block">
                Identidade Facial (Face Lock)
              </label>
              <div 
                {...getRootProps()} 
                className={cn(
                  "border-2 border-dashed rounded-xl p-4 transition-all text-center cursor-pointer",
                  isDragActive ? "border-orange-500 bg-orange-500/5" : "border-white/5 hover:border-white/10 bg-zinc-900/50",
                  identityImage && "border-green-500/50 bg-green-500/5"
                )}
              >
                <input {...getInputProps()} />
                {identityImage ? (
                  <div className="relative group">
                    <img src={identityImage} className="w-full h-32 object-cover rounded-lg shadow-lg" />
                    <button 
                      onClick={(e) => { e.stopPropagation(); setIdentityImage(null); }}
                      className="absolute top-2 right-2 p-1.5 bg-black/60 backdrop-blur-md rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="w-3.3 h-3.3" />
                    </button>
                    <div className="mt-2 text-[10px] text-green-400 font-medium">Rosto Vinculado</div>
                  </div>
                ) : (
                  <div className="py-2">
                    <User className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
                    <p className="text-xs text-zinc-400">Arraste uma foto frontal</p>
                    <p className="text-[10px] text-zinc-600 mt-1">Garante consistência de rosto</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        <div className="mt-auto p-6 border-t border-white/5 bg-black/20">
          <button
            onClick={handleGenerate}
            disabled={isGenerating || !settings.prompt}
            className={cn(
              "w-full py-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all shadow-xl shadow-orange-500/10",
              isGenerating || !settings.prompt 
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" 
                : "bg-gradient-to-r from-orange-500 to-rose-500 text-white hover:scale-[1.02] active:scale-[0.98]"
            )}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Gerando...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Gerar {mode === 'image' ? 'Imagem' : 'Vídeo'}
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative flex flex-col items-center justify-center overflow-hidden bg-black">
        {/* Background Effects */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          <div className="atmosphere absolute inset-0 opacity-40" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,_transparent_0%,_black_90%)]" />
        </div>

        <div className="relative z-10 w-full h-full flex flex-col p-8">
          <header className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="px-3 py-1 bg-white/5 rounded-full border border-white/10 text-[10px] font-bold tracking-widest uppercase text-zinc-500 flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                100% Grátis & Ilimitado
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 hover:bg-white/5 rounded-full transition-colors relative group">
                <Info className="w-5 h-5 text-zinc-400" />
                <span className="absolute right-full mr-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-zinc-800 text-white text-[10px] rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Dicas de Prompts</span>
              </button>
              <div className="flex items-center gap-2 bg-gradient-to-r from-orange-500/20 to-rose-500/20 border border-orange-500/30 rounded-full px-4 py-1.5 backdrop-blur-md">
                <Sparkles className="w-3 h-3 text-orange-400" />
                <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider">Acesso Total Liberado</span>
              </div>
            </div>
          </header>

          <div className="flex-1 flex items-center justify-center relative">
            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.05 }}
                  className="relative group w-full max-w-4xl max-h-full aspect-square md:aspect-video bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl shadow-black/50 border border-white/5 flex flex-col items-center justify-center gap-6"
                >
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-zinc-900/80 backdrop-blur-md">
                    <div className="relative">
                      <div className="w-20 h-20 rounded-full border-2 border-orange-500/20 border-t-orange-500 animate-spin" />
                      <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-orange-500 w-8 h-8" />
                    </div>
                    <div className="text-center space-y-2 px-8">
                      <h3 className="text-xl font-bold font-display">{mode === 'video' ? 'Tecendo realidade cinematográfica...' : 'Renderizando imagem em 4K...'}</h3>
                      <p className="text-sm text-zinc-500 animate-pulse">{generationProgress}</p>
                    </div>
                  </div>
                </motion.div>
              ) : currentResult ? (
                <motion.div 
                  key={currentResult.id}
                  initial={{ opacity: 0, scale: 0.95, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.05, y: -20 }}
                  className="relative group w-full max-w-4xl max-h-full aspect-square md:aspect-video bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl shadow-black/50 border border-white/5"
                >
                  <>
                    {currentResult.type === 'image' ? (
                      <img src={currentResult.url} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                    ) : (
                      <video src={currentResult.url} className="w-full h-full object-contain" controls autoPlay loop />
                    )}
                    
                    {/* Hover Overlay */}
                    <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-all transform translate-y-4 group-hover:translate-y-0 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button 
                          onClick={handleExport}
                          className="bg-white hover:bg-zinc-200 text-black px-6 py-2 rounded-full text-sm font-bold flex items-center gap-2 transition-all active:scale-95 shadow-lg shadow-black/20"
                        >
                          <Download className="w-4 h-4" />
                          Exportar {currentResult.type === 'image' ? 'PNG' : 'MP4'}
                        </button>
                        <button 
                          onClick={() => {
                            if (settings.prompt) handleGenerate();
                          }}
                          className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white px-6 py-2 rounded-full text-sm font-bold flex items-center gap-2 transition-all border border-white/10 active:scale-95"
                        >
                          <Plus className="w-4 h-4" />
                          Variação
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="p-2.5 bg-black/60 rounded-full text-white hover:bg-red-500 transition-all active:scale-90">
                          <Heart className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col items-center text-center max-w-md"
                >
                  <div className="w-24 h-24 rounded-3xl bg-zinc-900 border border-white/10 flex items-center justify-center mb-8 relative">
                    <Sparkles className="w-12 h-12 text-zinc-700" />
                    <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-orange-500 flex items-center justify-center animate-bounce">
                      <Plus className="text-white w-5 h-5" />
                    </div>
                  </div>
                  <h2 className="text-3xl font-bold font-display mb-4">Crie sua obra-prima</h2>
                  <p className="text-zinc-500">
                    Insira um prompt detalhado e selecione o estilo cinematic para obter os melhores resultados cinematográficos.
                  </p>
                  <div className="grid grid-cols-2 gap-4 mt-8 w-full">
                    <div className="bg-zinc-900/50 p-4 rounded-xl border border-white/5 text-left">
                      <Camera className="w-5 h-5 text-orange-500 mb-2" />
                      <p className="text-xs font-bold text-zinc-300">Face Preservation</p>
                      <p className="text-[10px] text-zinc-500">Mantenha rostos idênticos em todas as cenas.</p>
                    </div>
                    <div className="bg-zinc-900/50 p-4 rounded-xl border border-white/5 text-left">
                      <Zap className="w-5 h-5 text-blue-500 mb-2" />
                      <p className="text-xs font-bold text-zinc-300">4K Render Engine</p>
                      <p className="text-[10px] text-zinc-500">Exportação em ultra alta definição nativa.</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <footer className="mt-8 flex items-center justify-center gap-4 overflow-x-auto pb-4 custom-scrollbar">
            {history.slice(0, 8).map(item => (
              <button 
                key={item.id}
                onClick={() => setCurrentResult(item)}
                className={cn(
                  "flex-shrink-0 w-24 h-24 rounded-xl overflow-hidden border-2 transition-all relative group",
                  currentResult?.id === item.id ? "border-orange-500 scale-110 z-10" : "border-white/5 hover:border-white/20 grayscale hover:grayscale-0"
                )}
              >
                {item.type === 'image' ? (
                  <img src={item.url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-full h-full bg-zinc-900 flex items-center justify-center">
                    <Play className="w-6 h-6 text-white/50" />
                  </div>
                )}
                {item.type === 'video' && (
                  <div className="absolute top-1 right-1 px-1 py-0.5 bg-black/60 rounded text-[8px] font-bold text-white uppercase">Video</div>
                )}
              </button>
            ))}
            {history.length > 0 && (
              <button 
                onClick={() => setHistory([])}
                className="w-10 h-24 flex flex-col items-center justify-center gap-1 text-zinc-600 hover:text-red-500 transition-colors"
                title="Limpar Histórico"
              >
                <Trash2 className="w-4 h-4" />
                <span className="text-[8px] font-bold uppercase">Clear</span>
              </button>
            )}
          </footer>
        </div>
      </main>

      {/* Stats Panel */}
      <aside className="w-16 glass border-l border-white/10 flex flex-col items-center py-6 gap-6 z-20">
        <button className="p-3 text-zinc-500 hover:text-white hover:bg-white/5 rounded-xl transition-all">
          <History className="w-6 h-6" />
        </button>
        <button className="p-3 text-zinc-500 hover:text-white hover:bg-white/5 rounded-xl transition-all">
          <Download className="w-6 h-6" />
        </button>
        <div className="flex-1" />
        <button className="p-3 text-zinc-500 hover:text-white hover:bg-white/5 rounded-xl transition-all">
          <Settings className="w-6 h-6" />
        </button>
      </aside>
    </div>
  );
}
