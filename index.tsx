
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type, GenerateContentResponse } from '@google/genai';
import { 
  ChefHat, 
  PlusCircle, 
  Heart, 
  Search, 
  Clock, 
  Utensils, 
  BookOpen, 
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Share2,
  Trash2,
  Sparkles,
  Loader2,
  Play,
  Flame,
  Filter,
  Info,
  Globe
} from 'lucide-react';

// --- Tipos de Datos ---
interface Ingredient {
  name: string;
  quantity: string;
  checked?: boolean;
}

interface Step {
  number: number;
  description: string;
}

interface GroundingSource {
  title?: string;
  uri?: string;
}

interface Recipe {
  id: string;
  title: string;
  thumbnail: string;
  videoUrl: string;
  source: string;
  category: string;
  ingredients: Ingredient[];
  steps: Step[];
  prepTime: string;
  cookTime: string;
  totalTime: string;
  tips: string[];
  tags: string[];
  isFavorite: boolean;
  groundingSources?: GroundingSource[];
}

const GourmetAI = () => {
  const [activeTab, setActiveTab] = useState<'cookbook' | 'capture' | 'favorites' | 'assistant'>('cookbook');
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [captureUrl, setCaptureUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  // Inicialización segura de la IA
  const ai = useMemo(() => new GoogleGenAI({ apiKey: process.env.API_KEY }), []);

  // Cargar datos y manejar Share Target
  useEffect(() => {
    const saved = localStorage.getItem('gourmet_recipes');
    if (saved) setRecipes(JSON.parse(saved));

    const handleSharedContent = () => {
      const params = new URLSearchParams(window.location.search);
      const sharedUrl = params.get('url') || params.get('text');
      
      if (sharedUrl) {
        const urlMatch = sharedUrl.match(/\bhttps?:\/\/\S+/gi);
        if (urlMatch) {
          const urlToProcess = urlMatch[0];
          setCaptureUrl(urlToProcess);
          setActiveTab('capture');
          setTimeout(() => processWithAI(urlToProcess), 800);
        }
        // Limpiar URL sin perder el path del repositorio (importante para GitHub Pages)
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };

    handleSharedContent();
  }, []);

  useEffect(() => {
    localStorage.setItem('gourmet_recipes', JSON.stringify(recipes));
  }, [recipes]);

  const processWithAI = async (url: string) => {
    if (!url.trim() || isProcessing) return;
    setIsProcessing(true);

    try {
      const prompt = `Analiza detalladamente esta receta desde este enlace o contexto: ${url}. 
      Extrae TODA la información y devuélvela estrictamente en JSON (sin markdown adicional):
      {
        "title": "Nombre atractivo",
        "category": "Desayuno/Almuerzo/Cena/Postre/Snack",
        "ingredients": [{"name": "Ingrediente", "quantity": "Cantidad"}],
        "steps": [{"number": 1, "description": "Paso detallado"}],
        "prepTime": "minutos",
        "cookTime": "minutos",
        "totalTime": "minutos",
        "tips": ["Consejo útil"],
        "tags": ["Tag1", "Tag2"],
        "source": "Nombre de la Plataforma"
      }
      IDIOMA: ESPAÑOL. Si el contenido original está en otro idioma, tradúcelo.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: prompt,
        config: { 
          responseMimeType: "application/json",
          tools: [{ googleSearch: {} }] 
        }
      });

      const data = JSON.parse(response.text || "{}");
      
      // Extraer fuentes de grounding según reglas de Google
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
      const sources: GroundingSource[] = groundingChunks?.map((chunk: any) => ({
        title: chunk.web?.title,
        uri: chunk.web?.uri
      })).filter((s: GroundingSource) => s.uri) || [];

      const newRecipe: Recipe = {
        id: Date.now().toString(36),
        title: data.title || 'Nueva Receta',
        thumbnail: `https://images.unsplash.com/photo-1495195129352-aec32977057e?auto=format&fit=crop&w=1000&q=80`, // Placeholder temático
        videoUrl: url,
        source: data.source || 'Enlace Externo',
        category: data.category || 'Varios',
        ingredients: data.ingredients || [],
        steps: data.steps || [],
        prepTime: data.prepTime || '?',
        cookTime: data.cookTime || '?',
        totalTime: data.totalTime || '?',
        tips: data.tips || [],
        tags: data.tags || [],
        isFavorite: false,
        groundingSources: sources
      };

      setRecipes(prev => [newRecipe, ...prev]);
      setCaptureUrl('');
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setActiveTab('cookbook');
      }, 1500);
    } catch (error) {
      console.error("AI Extraction Error:", error);
      alert("Lo sentimos, no pudimos procesar este enlace. Comprueba que sea un enlace válido de receta.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManualCapture = () => processWithAI(captureUrl);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRecipes(prev => prev.map(r => r.id === id ? { ...r, isFavorite: !r.isFavorite } : r));
  };

  const deleteRecipe = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('¿Deseas eliminar esta receta para siempre?')) {
      setRecipes(prev => prev.filter(r => r.id !== id));
      if (selectedRecipe?.id === id) setSelectedRecipe(null);
    }
  };

  // --- Componentes de Vista ---

  const CookbookView = () => (
    <div className="p-6 pb-32 pt-24 animate-in">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-4xl font-black text-white tracking-tighter">COCINA</h2>
          <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">Tu colección personal</p>
        </div>
        <button className="bg-slate-800 p-3 rounded-2xl border border-slate-700 active:scale-90 transition-transform">
          <Filter className="w-5 h-5 text-orange-400" />
        </button>
      </div>

      <div className="relative mb-8 group">
        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5 group-focus-within:text-orange-500 transition-colors" />
        <input 
          type="text" 
          placeholder="Buscar platos o ingredientes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-800/40 border border-slate-700/50 rounded-[2rem] py-5 pl-14 pr-6 text-white focus:ring-2 focus:ring-orange-500 outline-none backdrop-blur-xl transition-all shadow-2xl"
        />
      </div>

      <div className="grid grid-cols-1 gap-8">
        {recipes
          .filter(r => 
            r.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
            r.ingredients.some(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()))
          )
          .map(recipe => (
          <div 
            key={recipe.id} 
            onClick={() => setSelectedRecipe(recipe)}
            className="group relative bg-slate-800/40 rounded-[3rem] overflow-hidden shadow-2xl border border-white/5 active:scale-95 transition-all cursor-pointer backdrop-blur-md"
          >
            <div className="h-72 overflow-hidden relative">
              <img src={recipe.thumbnail} className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-1000" alt={recipe.title} />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/10 to-transparent" />
              <div className="absolute top-5 right-5">
                <button 
                  onClick={(e) => toggleFavorite(recipe.id, e)}
                  className={`p-4 rounded-2xl backdrop-blur-2xl border border-white/10 ${recipe.isFavorite ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20' : 'bg-black/30 text-white'}`}
                >
                  <Heart className={`w-6 h-6 ${recipe.isFavorite ? 'fill-current' : ''}`} />
                </button>
              </div>
              <div className="absolute bottom-6 left-8 right-8">
                <span className="px-3 py-1 bg-orange-600 rounded-lg text-[10px] font-black text-white uppercase tracking-[0.2em] mb-3 inline-block">
                  {recipe.category}
                </span>
                <h3 className="text-3xl font-black text-white leading-none tracking-tight">{recipe.title}</h3>
              </div>
            </div>
            <div className="p-6 flex justify-between items-center text-slate-400 text-xs font-bold uppercase tracking-widest">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-400" />
                {recipe.totalTime} MIN
              </div>
              <div className="flex items-center gap-2">
                <Utensils className="w-4 h-4 text-violet-400" />
                {recipe.ingredients.length} ING
              </div>
              <div className="flex items-center gap-2">
                <Play className="w-4 h-4 text-sky-400" />
                {recipe.source}
              </div>
            </div>
          </div>
        ))}
        {recipes.length === 0 && (
          <div className="flex flex-col items-center justify-center py-32 text-center opacity-40">
            <ChefHat className="w-20 h-20 mb-6 text-slate-700" />
            <h3 className="text-xl font-black text-white mb-2">RECETARIO VACÍO</h3>
            <p className="max-w-xs mx-auto text-sm font-medium">Pulsa el botón central para capturar tu primera receta desde redes sociales.</p>
          </div>
        )}
      </div>
    </div>
  );

  const CaptureView = () => (
    <div className="p-8 pt-24 h-full flex flex-col items-center justify-center text-center space-y-12 animate-in">
      <div className="relative">
        <div className={`absolute inset-0 bg-orange-500 rounded-full blur-[60px] opacity-20 ${isProcessing ? 'animate-pulse scale-150' : ''}`} />
        <div className="relative w-32 h-32 bg-gradient-to-br from-orange-500 to-rose-600 rounded-[3rem] flex items-center justify-center shadow-2xl shadow-orange-500/40 group">
          {isProcessing ? <Loader2 className="w-16 h-16 text-white animate-spin" /> : <Sparkles className="w-16 h-16 text-white group-hover:rotate-12 transition-transform" />}
        </div>
      </div>
      
      <div className="space-y-4">
        {showSuccess ? (
          <div className="animate-bounce">
            <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-4xl font-black text-white">¡LISTO!</h2>
          </div>
        ) : (
          <>
            <h2 className="text-5xl font-black text-white tracking-tighter leading-none">
              {isProcessing ? 'EXTRAYENDO...' : 'CAPTURA IA'}
            </h2>
            <p className="text-slate-400 max-w-xs mx-auto font-bold text-sm tracking-wide leading-relaxed">
              {isProcessing 
                ? 'Nuestra inteligencia artificial está leyendo el video y organizando los pasos por ti.' 
                : 'Pega el link de TikTok, Reels o YouTube para transformarlo en una receta estructurada.'}
            </p>
          </>
        )}
      </div>

      {!showSuccess && (
        <div className="w-full max-w-md space-y-6">
          <div className="relative">
            <input 
              type="text" 
              value={captureUrl}
              onChange={(e) => setCaptureUrl(e.target.value)}
              placeholder="https://tiktok.com/..."
              className="w-full bg-slate-800/60 border-2 border-slate-700/50 rounded-[2.5rem] py-6 px-10 text-white focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition-all pr-16 shadow-2xl text-center font-medium"
            />
            {captureUrl && (
              <button onClick={() => setCaptureUrl('')} className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-500 p-2 hover:text-white transition-colors">
                <Trash2 className="w-6 h-6" />
              </button>
            )}
          </div>

          <button 
            onClick={handleManualCapture}
            disabled={isProcessing || !captureUrl}
            className="w-full bg-orange-600 hover:bg-orange-500 disabled:bg-slate-800 py-6 rounded-[2.5rem] text-white font-black text-xl shadow-2xl shadow-orange-900/40 flex items-center justify-center gap-4 transition-all active:scale-95 group"
          >
            {isProcessing ? (
              <Loader2 className="w-7 h-7 animate-spin" />
            ) : (
              <Play className="w-7 h-7 fill-current group-hover:scale-110 transition-transform" />
            )}
            {isProcessing ? 'PROCESANDO...' : 'GENERAR RECETA'}
          </button>
        </div>
      )}
    </div>
  );

  const DetailView = ({ recipe }: { recipe: Recipe }) => (
    <div className="fixed inset-0 z-[200] bg-slate-900 overflow-y-auto animate-in-up">
      <div className="relative h-[28rem]">
        <img src={recipe.thumbnail} className="w-full h-full object-cover" alt={recipe.title} />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
        
        <button 
          onClick={() => setSelectedRecipe(null)}
          className="absolute top-14 left-8 p-5 bg-black/40 backdrop-blur-3xl rounded-[2rem] text-white border border-white/10 active:scale-90 transition-transform"
        >
          <ArrowLeft className="w-7 h-7" />
        </button>

        <div className="absolute bottom-10 left-10 right-10">
          <div className="flex gap-3 mb-4">
            {recipe.tags.slice(0, 3).map(t => (
              <span key={t} className="px-4 py-1.5 bg-white/10 backdrop-blur-2xl rounded-xl text-[10px] font-black text-white uppercase tracking-[0.2em] border border-white/10">
                {t}
              </span>
            ))}
          </div>
          <h1 className="text-5xl font-black text-white mb-4 tracking-tighter leading-[0.9]">{recipe.title}</h1>
          <div className="flex items-center gap-8 text-slate-300 text-xs font-black uppercase tracking-widest">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-orange-400" />
              {recipe.totalTime} MINUTOS
            </div>
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-600" />
              {recipe.category}
            </div>
          </div>
        </div>
      </div>

      <div className="px-10 py-12 space-y-16 pb-40 max-w-3xl mx-auto">
        <div className="flex gap-6">
          <a href={recipe.videoUrl} target="_blank" className="flex-[4] bg-white text-black py-6 rounded-[2.5rem] font-black flex items-center justify-center gap-4 shadow-2xl active:scale-95 transition-all text-lg tracking-tight">
            <Play className="w-6 h-6 fill-current" />
            VER EN {recipe.source.toUpperCase()}
          </a>
          <button 
            onClick={(e) => toggleFavorite(recipe.id, e as any)} 
            className={`flex-1 rounded-[2.5rem] flex items-center justify-center border transition-all active:scale-95 ${recipe.isFavorite ? 'bg-orange-500 border-orange-500 text-white' : 'bg-slate-800 border-slate-700 text-orange-500'}`}
          >
            <Heart className={`w-8 h-8 ${recipe.isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Ingredientes */}
        <section className="space-y-8">
          <div className="flex justify-between items-end border-b border-slate-800 pb-4">
             <h3 className="text-3xl font-black text-white flex items-center gap-4">
              <Utensils className="w-8 h-8 text-orange-500" />
              INGREDIENTES
            </h3>
            <span className="text-slate-500 text-xs font-black tracking-widest uppercase">{recipe.ingredients.length} ITEMS</span>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {recipe.ingredients.map((ing, i) => (
              <div key={i} className="flex items-center justify-between p-6 bg-slate-800/30 rounded-[2rem] border border-white/5 group hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center gap-5">
                  <div className="w-7 h-7 rounded-xl border-2 border-orange-500/30 flex items-center justify-center text-transparent group-hover:border-orange-500 transition-colors">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <span className="text-slate-200 font-bold text-lg tracking-tight">{ing.name}</span>
                </div>
                <span className="text-orange-400 font-black bg-orange-400/10 px-5 py-2 rounded-2xl text-sm">{ing.quantity}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Pasos */}
        <section className="space-y-8">
          <h3 className="text-3xl font-black text-white flex items-center gap-4 border-b border-slate-800 pb-4">
            <BookOpen className="w-8 h-8 text-violet-500" />
            ELABORACIÓN
          </h3>
          <div className="space-y-8">
            {recipe.steps.map((step, i) => (
              <div key={i} className="relative pl-20 group">
                <div className="absolute left-0 top-0 w-14 h-14 bg-violet-600 rounded-[1.2rem] flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-violet-900/30 group-hover:scale-110 transition-transform">
                  {step.number}
                </div>
                <div className="bg-slate-800/20 p-8 rounded-[2.5rem] border border-white/5 backdrop-blur-sm">
                  <p className="text-slate-300 leading-relaxed font-bold text-lg tracking-tight">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Tips y Secretos */}
        {recipe.tips.length > 0 && (
          <section className="bg-orange-500/10 border border-orange-500/20 p-10 rounded-[3rem] space-y-6 shadow-inner relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <Sparkles className="w-24 h-24 text-orange-500" />
            </div>
            <h4 className="text-orange-500 font-black flex items-center gap-3 text-xl tracking-tighter">
              <Sparkles className="w-6 h-6" />
              SECRETOS DEL CHEF
            </h4>
            <div className="space-y-4">
              {recipe.tips.map((tip, i) => (
                <div key={i} className="flex gap-4 text-slate-300 font-bold text-base leading-snug">
                  <span className="text-orange-500 text-2xl leading-none">•</span>
                  <p>{tip}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Fuentes (Grounding) */}
        {recipe.groundingSources && recipe.groundingSources.length > 0 && (
          <section className="pt-8 border-t border-slate-800">
            <h4 className="text-slate-500 font-black text-[10px] tracking-[0.3em] uppercase mb-4 flex items-center gap-2">
              <Globe className="w-3 h-3" />
              FUENTES Y VERIFICACIÓN
            </h4>
            <div className="flex flex-wrap gap-3">
              {recipe.groundingSources.map((source, i) => (
                <a 
                  key={i} 
                  href={source.uri} 
                  target="_blank" 
                  className="bg-slate-800/50 hover:bg-slate-800 px-4 py-2 rounded-xl text-[10px] font-bold text-slate-400 flex items-center gap-2 transition-colors border border-slate-700/50"
                >
                  <ExternalLink className="w-3 h-3" />
                  {source.title || 'Referencia Web'}
                </a>
              ))}
            </div>
          </section>
        )}
        
        <div className="pt-12 text-center">
           <button 
            onClick={(e) => deleteRecipe(recipe.id, e as any)}
            className="px-8 py-5 rounded-[2rem] bg-red-500/5 text-red-500 font-black border border-red-500/10 hover:bg-red-500/10 transition-all flex items-center justify-center gap-3 mx-auto active:scale-95"
          >
            <Trash2 className="w-5 h-5" />
            BORRAR RECETA DEFINITIVAMENTE
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 flex flex-col bg-slate-900 font-sans select-none overflow-hidden text-slate-200">
      
      {/* Header Fijo Estilo iOS */}
      <div className="fixed top-0 left-0 right-0 h-24 bg-slate-900/40 backdrop-blur-3xl border-b border-white/5 z-[150] flex items-center justify-between px-10">
        <div className="flex items-center gap-5">
          <div className="w-12 h-12 bg-orange-600 rounded-[1.2rem] flex items-center justify-center shadow-2xl shadow-orange-600/30 -rotate-6">
            <ChefHat className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white tracking-tighter uppercase leading-none">GOURMET<span className="text-orange-500">AI</span></h1>
            <p className="text-[8px] font-black text-slate-500 tracking-[0.4em] uppercase mt-1">Recetario Inteligente</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button className="w-12 h-12 rounded-2xl bg-slate-800/40 border border-slate-700 flex items-center justify-center text-slate-400 active:scale-90 transition-transform">
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'cookbook' && <CookbookView />}
        {activeTab === 'capture' && <CaptureView />}
        {activeTab === 'favorites' && (
          <div className="p-10 pt-32 text-center animate-in">
            <h2 className="text-4xl font-black text-white mb-10 tracking-tighter">FAVORITOS</h2>
            <div className="grid grid-cols-1 gap-8">
              {recipes.filter(r => r.isFavorite).map(r => (
                <div key={r.id} onClick={() => setSelectedRecipe(r)} className="bg-slate-800/50 rounded-[2.5rem] overflow-hidden h-48 flex border border-white/5 active:scale-95 transition-all shadow-xl">
                  <img src={r.thumbnail} className="w-2/5 object-cover" alt={r.title} />
                  <div className="p-8 flex flex-col justify-center flex-1 text-left">
                    <span className="text-orange-500 text-[9px] font-black uppercase tracking-[0.2em] mb-2">{r.category}</span>
                    <h3 className="text-white font-black text-2xl leading-none tracking-tight line-clamp-2">{r.title}</h3>
                    <p className="text-slate-500 text-xs mt-3 font-black uppercase tracking-widest">{r.totalTime} MIN</p>
                  </div>
                </div>
              ))}
              {recipes.filter(r => r.isFavorite).length === 0 && (
                <div className="py-32 opacity-20">
                  <Heart className="w-20 h-20 mx-auto mb-6" />
                  <p className="text-xl font-black">NADA GUARDADO AQUÍ</p>
                </div>
              )}
            </div>
          </div>
        )}
        {activeTab === 'assistant' && (
          <div className="p-10 pt-40 text-center max-w-sm mx-auto animate-in">
             <div className="w-28 h-28 bg-violet-600/10 rounded-[3rem] flex items-center justify-center mx-auto mb-10 border border-violet-500/20 shadow-2xl">
                <Sparkles className="w-14 h-14 text-violet-500 animate-pulse" />
             </div>
             <h2 className="text-4xl font-black text-white mb-5 leading-none tracking-tighter">CHEF NOVA</h2>
             <p className="text-slate-400 mb-12 font-bold text-sm tracking-wide leading-relaxed uppercase">Próximamente: Cocina paso a paso guiada por voz e inteligencia artificial en tiempo real.</p>
             <div className="bg-slate-800/60 p-10 rounded-[2.5rem] border-2 border-slate-800 border-dashed text-slate-600 font-black uppercase tracking-[0.3em] text-[10px]">
               Módulo en Desarrollo
             </div>
          </div>
        )}
      </div>

      {selectedRecipe && <DetailView recipe={selectedRecipe} />}

      {/* Navegación Inferior Estilo iOS 18 */}
      <div className="h-28 bg-slate-900/60 backdrop-blur-3xl border-t border-white/5 flex justify-around items-center px-10 pb-8 safe-area-bottom z-[150]">
        <button 
          onClick={() => setActiveTab('cookbook')}
          className={`flex flex-col items-center gap-3 transition-all ${activeTab === 'cookbook' ? 'text-orange-500 scale-110' : 'text-slate-500 hover:text-slate-400'}`}
        >
          <div className={`p-3 rounded-2xl ${activeTab === 'cookbook' ? 'bg-orange-500/10' : ''}`}>
            <BookOpen className="w-7 h-7" />
          </div>
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Recetas</span>
        </button>
        
        <button 
          onClick={() => setActiveTab('capture')}
          className={`relative -top-8 w-20 h-20 bg-gradient-to-br from-orange-500 to-rose-600 rounded-[2.5rem] flex items-center justify-center shadow-[0_20px_50px_rgba(234,88,12,0.4)] transition-all active:scale-90 border-[6px] border-slate-900`}
        >
          {isProcessing ? <Loader2 className="w-10 h-10 text-white animate-spin" /> : <PlusCircle className="w-10 h-10 text-white" />}
        </button>

        <button 
          onClick={() => setActiveTab('favorites')}
          className={`flex flex-col items-center gap-3 transition-all ${activeTab === 'favorites' ? 'text-orange-500 scale-110' : 'text-slate-500 hover:text-slate-400'}`}
        >
          <div className={`p-3 rounded-2xl ${activeTab === 'favorites' ? 'bg-orange-500/10' : ''}`}>
            <Heart className="w-7 h-7" />
          </div>
          <span className="text-[8px] font-black uppercase tracking-[0.2em]">Favoritos</span>
        </button>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .animate-in { animation: fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1); }
        .animate-in-up { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
        ::-webkit-scrollbar { display: none; }
      `}</style>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<GourmetAI />);
