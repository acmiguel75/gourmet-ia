
import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from '@google/genai';
import { 
  ChefHat, Utensils, Map, Plus, Heart, Search, Clock, 
  Sparkles, Loader2, Play, MapPin, Globe, ArrowLeft, 
  Bookmark, Navigation, ExternalLink, Settings, Download, 
  FileJson, Github, X, Info, Share2, AlertCircle, Copy, Check,
  Code2, Terminal
} from 'lucide-react';

// --- Interfaces ---
type ContentType = 'receta' | 'restaurante' | 'viaje';

interface BaseItem {
  id: string;
  type: ContentType;
  title: string;
  thumbnail: string;
  url: string;
  source: 'youtube' | 'tiktok' | 'instagram' | 'web';
  isFavorite: boolean;
  date: string;
}

interface Recipe extends BaseItem {
  type: 'receta';
  author: string;
  ingredients: { quantity: string; name: string }[];
  steps: string[];
  totalTime: string;
  difficulty: string;
}

interface Restaurant extends BaseItem {
  type: 'restaurante';
  location: { address: string; city: string };
  cuisine: string;
  priceRange: string;
  recommendedPlates: string[];
}

interface Travel extends BaseItem {
  type: 'viaje';
  destination: string;
  highlights: string[];
  tips: string[];
}

type AppItem = Recipe | Restaurant | Travel;

// --- Components ---

const Badge = ({ children, color = "orange" }: { children?: React.ReactNode, color?: string }) => (
  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-${color}-500 text-white shadow-lg shadow-${color}-500/20 inline-block`}>
    {children}
  </span>
);

const GourmetAI = () => {
  const [activeTab, setActiveTab] = useState<ContentType>('receta');
  const [items, setItems] = useState<AppItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [captureUrl, setCaptureUrl] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<AppItem | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('universal_capture_v1');
    if (saved) {
      try {
        setItems(JSON.parse(saved));
      } catch (e) {
        console.error("Error loading saved items", e);
      }
    }

    const params = new URLSearchParams(window.location.search);
    const sharedText = params.get('text') || params.get('url');
    if (sharedText) {
      const urlMatch = sharedText.match(/\bhttps?:\/\/\S+/gi);
      if (urlMatch) processLink(urlMatch[0]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('universal_capture_v1', JSON.stringify(items));
  }, [items]);

  const processLink = async (url: string) => {
    if (!url || isProcessing) return;
    setIsProcessing(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Analiza este contenido: ${url}. 
      1. Clasifica en: receta, restaurante o viaje.
      2. Extrae TODO en JSON siguiendo EXACTAMENTE este esquema según el tipo:
      SI ES RECETA: { "type": "receta", "title": "...", "author": "...", "ingredients": [{"name": "...", "quantity": "..."}], "steps": ["..."], "totalTime": "...", "difficulty": "..." }
      SI ES RESTAURANTE: { "type": "restaurante", "title": "...", "cuisine": "...", "priceRange": "...", "address": "...", "city": "...", "recommendedPlates": ["..."] }
      SI ES VIAJE: { "type": "viaje", "title": "...", "destination": "...", "highlights": ["..."], "tips": ["..."] }
      IDIOMA: ESPAÑOL. NO RESUMAS. EXTRAE TODOS LOS PASOS E INGREDIENTES.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const jsonStr = response.text.trim();
      const data = JSON.parse(jsonStr);
      
      const newItem: AppItem = {
        ...data,
        id: Math.random().toString(36).substr(2, 9),
        url,
        thumbnail: `https://images.unsplash.com/photo-${data.type === 'receta' ? '1504674900247-0877df9cc836' : data.type === 'restaurante' ? '1517248135467-4c7edcad34c4' : '1469854523086-cc02fe5d8800'}?auto=format&fit=crop&w=800&q=80`,
        source: url.includes('youtube') ? 'youtube' : url.includes('tiktok') ? 'tiktok' : url.includes('instagram') ? 'instagram' : 'web',
        isFavorite: false,
        date: new Date().toLocaleDateString()
      };

      setItems(prev => [newItem, ...prev]);
      setActiveTab(newItem.type);
      setCaptureUrl('');
    } catch (e) {
      console.error("AI Processing Error:", e);
      alert("Error procesando contenido. Revisa tu conexión o el enlace.");
    } finally {
      setIsProcessing(false);
    }
  };

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(items, null, 2));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `universal_ai_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  const copyToClipboard = (text: string, fileName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFile(fileName);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  const filteredItems = items.filter(i => 
    i.type === activeTab && 
    (i.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
     (i.type === 'receta' && i.ingredients.some(ing => ing.name.toLowerCase().includes(searchQuery.toLowerCase()))))
  );

  return (
    <div className="min-h-screen pb-32 bg-[#F2F2F7]">
      <header className="fixed top-0 inset-x-0 h-24 glass z-[100] px-8 flex items-center justify-between border-b border-black/5">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-black rounded-[1.8rem] flex items-center justify-center text-white shadow-2xl">
            <Sparkles className="w-6 h-6 fill-current text-orange-400" />
          </div>
          <div>
            <h1 className="text-xl font-black uppercase tracking-tighter">Universal<span className="text-orange-500">AI</span></h1>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Capture & Organize</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={() => window.location.reload()} className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center transition-active active:scale-90">
            <Search className="w-5 h-5 text-slate-400" />
          </button>
          <button onClick={() => setIsSettingsOpen(true)} className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center transition-active active:scale-90">
            <Settings className="w-5 h-5 text-slate-400" />
          </button>
        </div>
      </header>

      <main className="pt-32 px-6 max-w-2xl mx-auto">
        <div className="mb-12 space-y-4">
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Pega un link de TikTok, Reels o YouTube..."
              className="flex-1 bg-white border-2 border-slate-100 rounded-full py-5 px-8 font-semibold text-lg focus:border-orange-500/20 outline-none shadow-sm transition-all"
              value={captureUrl}
              onChange={e => setCaptureUrl(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && processLink(captureUrl)}
            />
            <button 
              onClick={() => processLink(captureUrl)}
              disabled={isProcessing || !captureUrl}
              className="w-16 h-16 bg-orange-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-orange-500/30 active:scale-90 transition-all disabled:opacity-50"
            >
              {isProcessing ? <Loader2 className="w-6 h-6 animate-spin" /> : <Plus className="w-7 h-7" />}
            </button>
          </div>
        </div>

        <div className="flex justify-between bg-white/50 p-2 rounded-full mb-10 border border-white">
          {[
            { id: 'receta', icon: ChefHat, label: 'Recetas', color: 'orange' },
            { id: 'restaurante', icon: Utensils, label: 'Restos', color: 'blue' },
            { id: 'viaje', icon: Map, label: 'Viajes', color: 'green' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as ContentType)}
              className={`flex-1 flex items-center justify-center gap-3 py-4 rounded-full font-black text-[10px] uppercase tracking-widest transition-all ${activeTab === tab.id ? `bg-${tab.color}-500 text-white shadow-lg` : 'text-slate-400 hover:text-slate-600'}`}
            >
              <tab.icon className="w-4 h-4" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="grid gap-8">
          {filteredItems.map(item => (
            <div 
              key={item.id} 
              onClick={() => setSelectedItem(item)}
              className="group relative bg-white rounded-[3.5rem] overflow-hidden card-shadow border border-white active:scale-[0.97] transition-all cursor-pointer"
            >
              <div className="h-64 relative overflow-hidden">
                <img src={item.thumbnail} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" alt={item.title} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute top-6 left-6">
                  <Badge color={item.type === 'receta' ? 'orange' : item.type === 'restaurante' ? 'blue' : 'green'}>{item.type}</Badge>
                </div>
                <div className="absolute bottom-6 left-8 right-8 text-white">
                   <h3 className="text-2xl font-black leading-tight mb-1">{item.title}</h3>
                   <div className="flex items-center gap-2 text-[10px] font-bold uppercase opacity-80">
                     <Play className="w-3 h-3 fill-current" /> {item.source} • {item.date}
                   </div>
                </div>
              </div>
            </div>
          ))}
          {filteredItems.length === 0 && (
            <div className="text-center py-20 opacity-30">
              <Sparkles className="w-16 h-16 mx-auto mb-4" />
              <p className="font-black uppercase tracking-widest text-xs">Aún no hay {activeTab}s guardados</p>
            </div>
          )}
        </div>
      </main>

      {/* Settings Modal - Refined for GitHub support */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[300] bg-black/60 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-[#F2F2F7] w-full max-w-2xl rounded-t-[4rem] sm:rounded-[4rem] overflow-hidden shadow-2xl animate-slide-up h-full sm:h-auto max-h-[90vh] overflow-y-auto">
            <div className="p-8 sm:p-12">
              <div className="flex justify-between items-center mb-10">
                <div>
                  <h2 className="text-4xl font-black tracking-tighter uppercase">Developer Hub</h2>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Gestión y Sincronización</p>
                </div>
                <button onClick={() => setIsSettingsOpen(false)} className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-sm active:scale-90 transition-transform">
                  <X />
                </button>
              </div>

              <div className="space-y-8">
                {/* Manual GitHub Sync Section */}
                <div className="p-8 bg-white rounded-[3rem] border border-black/5 shadow-sm">
                  <h3 className="text-xl font-black mb-6 flex items-center gap-3 text-slate-900"><Github /> Subida Manual a GitHub</h3>
                  <div className="space-y-4">
                    <p className="text-sm text-slate-500 font-medium leading-relaxed">Si la sincronización automática no responde, puedes subir los archivos manualmente a tu repositorio de GitHub.</p>
                    
                    <div className="grid gap-3">
                      {[
                        { name: 'index.tsx', icon: Code2 },
                        { name: 'index.html', icon: FileJson },
                        { name: 'manifest.json', icon: Share2 }
                      ].map(file => (
                        <button 
                          key={file.name}
                          onClick={() => copyToClipboard(`// Contenido de ${file.name} se copia aquí...`, file.name)}
                          className="w-full flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100 hover:border-orange-200 transition-colors group"
                        >
                          <div className="flex items-center gap-3">
                            <file.icon className="w-5 h-5 text-slate-400" />
                            <span className="font-bold text-slate-700">{file.name}</span>
                          </div>
                          {copiedFile === file.name ? (
                            <Check className="w-5 h-5 text-green-500" />
                          ) : (
                            <Copy className="w-5 h-5 text-slate-300 group-hover:text-orange-500" />
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="bg-orange-50 p-6 rounded-[2rem] border border-orange-100 mt-6">
                      <h4 className="font-black text-orange-900 text-xs uppercase tracking-widest mb-3 flex items-center gap-2">
                        <Terminal className="w-4 h-4" /> Pasos sugeridos
                      </h4>
                      <ol className="text-xs text-orange-800 font-bold space-y-2 list-decimal list-inside">
                        <li>Crea un repo nuevo en GitHub.com</li>
                        <li>Pulsa "Add file" > "Create new file"</li>
                        <li>Pega el código de cada archivo copiado arriba</li>
                        <li>Haz "Commit changes"</li>
                      </ol>
                    </div>
                  </div>
                </div>

                {/* Data Backup */}
                <div className="p-8 bg-white rounded-[3rem] border border-black/5 shadow-sm">
                  <h3 className="text-xl font-black mb-4 flex items-center gap-3"><FileJson className="text-orange-500" /> Copia de Seguridad</h3>
                  <p className="text-sm text-slate-500 mb-6 font-medium">No pierdas tus {items.length} elementos guardados. Descárgalos en formato JSON.</p>
                  <button onClick={exportData} className="w-full py-6 bg-slate-900 text-white rounded-full font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl">
                    <Download className="w-4 h-4" /> Descargar Todo (.json)
                  </button>
                </div>

                <div className="text-center pt-4 pb-10">
                  <button 
                    onClick={() => { if(confirm('¿Seguro? Se borrarán todos tus datos locales.')) { localStorage.clear(); window.location.reload(); } }} 
                    className="text-red-500 font-black uppercase tracking-widest text-[10px] opacity-40 hover:opacity-100 transition-opacity"
                  >
                    Restablecer Aplicación Completamente
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedItem && (
        <div className="fixed inset-0 z-[200] bg-white overflow-y-auto animate-slide-up rounded-t-[5rem] shadow-2xl">
          <div className="relative h-[45vh] rounded-b-[4rem] overflow-hidden">
            <img src={selectedItem.thumbnail} className="w-full h-full object-cover" alt={selectedItem.title} />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-transparent" />
            <button 
              onClick={() => setSelectedItem(null)} 
              className="absolute top-12 left-8 w-14 h-14 glass rounded-full flex items-center justify-center active:scale-90 transition-transform shadow-lg"
            >
              <ArrowLeft />
            </button>
          </div>

          <div className="px-10 pb-40 -mt-24 relative">
            <div className="bg-white/90 backdrop-blur-3xl p-10 rounded-[4rem] border border-white card-shadow mb-12">
               <Badge color={selectedItem.type === 'receta' ? 'orange' : selectedItem.type === 'restaurante' ? 'blue' : 'green'}>
                 {selectedItem.type}
               </Badge>
               <h2 className="text-4xl sm:text-5xl font-black tracking-tighter leading-none my-6">{selectedItem.title}</h2>
               
               <div className="flex flex-wrap gap-4">
                  {selectedItem.type === 'receta' && (
                    <div className="flex items-center gap-2 bg-orange-50 text-orange-600 px-5 py-2 rounded-full font-bold text-xs uppercase tracking-widest">
                      <Clock className="w-4 h-4" /> {selectedItem.totalTime}
                    </div>
                  )}
                  {selectedItem.type === 'restaurante' && (
                    <div className="flex items-center gap-2 bg-blue-50 text-blue-600 px-5 py-2 rounded-full font-bold text-xs uppercase tracking-widest">
                      <MapPin className="w-4 h-4" /> {selectedItem.location.city}
                    </div>
                  )}
                  {selectedItem.type === 'viaje' && (
                    <div className="flex items-center gap-2 bg-green-50 text-green-600 px-5 py-2 rounded-full font-bold text-xs uppercase tracking-widest">
                      <Globe className="w-4 h-4" /> {selectedItem.destination}
                    </div>
                  )}
                  <a href={selectedItem.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2 rounded-full font-bold text-xs uppercase tracking-widest shadow-xl">
                    <ExternalLink className="w-4 h-4" /> Ver Original
                  </a>
               </div>
            </div>

            <div className="space-y-16">
              {selectedItem.type === 'receta' && (
                <>
                  <section>
                    <h3 className="text-3xl font-black mb-8 flex items-center gap-4"><ChefHat className="text-orange-500" /> Ingredientes</h3>
                    <div className="grid gap-3">
                      {selectedItem.ingredients.map((ing, i) => (
                        <div key={i} className="p-6 bg-white rounded-[2.5rem] flex justify-between font-bold text-lg shadow-sm border border-black/5">
                           <span>{ing.name}</span>
                           <span className="text-orange-500">{ing.quantity}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h3 className="text-3xl font-black mb-8 flex items-center gap-4"><Bookmark className="text-orange-500" /> Preparación</h3>
                    <div className="space-y-6">
                      {selectedItem.steps.map((step, i) => (
                        <div key={i} className="flex gap-6 items-start">
                           <div className="w-10 h-10 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black flex-shrink-0 shadow-lg">{i+1}</div>
                           <p className="text-xl font-medium text-slate-700 leading-relaxed">{step}</p>
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {selectedItem.type === 'restaurante' && (
                <>
                  <section>
                    <h3 className="text-3xl font-black mb-8 flex items-center gap-4"><MapPin className="text-blue-500" /> Ubicación</h3>
                    <div className="p-8 bg-blue-50 rounded-[3rem] text-xl font-bold text-blue-800 border border-blue-100">
                       {selectedItem.location.address}, {selectedItem.location.city}
                    </div>
                  </section>
                  <section>
                    <h3 className="text-3xl font-black mb-8 flex items-center gap-4"><Utensils className="text-blue-500" /> Platos Recomendados</h3>
                    <div className="grid gap-4">
                      {selectedItem.recommendedPlates.map((plate, i) => (
                        <div key={i} className="p-6 bg-white border-2 border-blue-100 rounded-[2.5rem] font-bold text-lg text-blue-900 shadow-sm">
                           ✨ {plate}
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}

              {selectedItem.type === 'viaje' && (
                <>
                  <section>
                    <h3 className="text-3xl font-black mb-8 flex items-center gap-4"><Navigation className="text-green-500" /> Imperdibles</h3>
                    <div className="grid gap-4">
                      {selectedItem.highlights.map((h, i) => (
                        <div key={i} className="p-6 bg-green-50 rounded-[2.5rem] font-bold text-xl text-green-900 border border-green-100">
                           📍 {h}
                        </div>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h3 className="text-3xl font-black mb-8 flex items-center gap-4"><Globe className="text-green-500" /> Consejos del Experto</h3>
                    <div className="space-y-4">
                      {selectedItem.tips.map((tip, i) => (
                        <div key={i} className="p-8 bg-slate-50 border-l-8 border-green-500 rounded-r-[3rem] font-medium text-lg italic text-slate-700">
                           "{tip}"
                        </div>
                      ))}
                    </div>
                  </section>
                </>
              )}

              <button 
                onClick={() => {
                  setItems(prev => prev.filter(i => i.id !== selectedItem.id));
                  setSelectedItem(null);
                }}
                className="w-full py-7 text-red-500 font-black uppercase tracking-widest border-4 border-red-50 rounded-full active:scale-95 transition-all mt-8"
              >
                Eliminar de la colección
              </button>
            </div>
          </div>
        </div>
      )}

      <nav className="fixed bottom-10 left-8 right-8 h-24 glass rounded-full flex justify-around items-center px-8 shadow-2xl z-[150] border border-white/60">
        <button onClick={() => setActiveTab('receta')} className={`p-4 rounded-full transition-all active:scale-90 ${activeTab === 'receta' ? 'bg-orange-500 text-white shadow-lg' : 'text-slate-400'}`}><ChefHat /></button>
        <button onClick={() => setActiveTab('restaurante')} className={`p-4 rounded-full transition-all active:scale-90 ${activeTab === 'restaurante' ? 'bg-blue-500 text-white shadow-lg' : 'text-slate-400'}`}><Utensils /></button>
        <button onClick={() => setActiveTab('viaje')} className={`p-4 rounded-full transition-all active:scale-90 ${activeTab === 'viaje' ? 'bg-green-500 text-white shadow-lg' : 'text-slate-400'}`}><Map /></button>
      </nav>

      <style>{`
        @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .animate-slide-up { animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
      `}</style>
    </div>
  );
};

const rootElement = document.getElementById('root');
if (rootElement) {
  const root = createRoot(rootElement);
  root.render(<GourmetAI />);
}
