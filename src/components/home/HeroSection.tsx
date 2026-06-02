import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin } from 'lucide-react';
import { useSiteUser } from '@/hooks/useSiteUser';

const HeroSection = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [query, setQuery] = useState('');
  const [action, setAction] = useState<'1' | '2' | '4'>('1'); // '1' = Venta, '2' = Renta, '4' = Preventa
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number; name?: string } | null>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { site } = useSiteUser();
  const mapboxToken = (site?.platform_config?.mapbox_token ?? '').trim();

  useEffect(() => { setIsVisible(true); }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node))
        setShowSuggestions(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  useEffect(() => {
    if (!query.trim() || !mapboxToken) { setSuggestions([]); return; }
    if (selectedCoords && query === selectedCoords.name) return;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxToken}&limit=5&types=neighborhood,locality,place,address&country=mx&proximity=-100.9737,25.4383`
        );
        if (res.ok) {
          const d = await res.json();
          setSuggestions(d.features ?? []);
          setShowSuggestions(true);
        }
      } catch (_) {}
    }, 300);
    return () => clearTimeout(timer);
  }, [query, mapboxToken, selectedCoords]);

  const handleSuggestionClick = (feat: any) => {
    const [lng, lat] = feat.center;
    setQuery(feat.place_name);
    setSelectedCoords({ lat, lng, name: feat.place_name });
    setSuggestions([]);
    setShowSuggestions(false);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    params.set('accion', action);
    if (selectedCoords) {
      params.set('lat', String(selectedCoords.lat));
      params.set('lng', String(selectedCoords.lng));
    } else if (query.trim() && mapboxToken) {
      try {
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${mapboxToken}&limit=1&country=mx`
        );
        if (res.ok) {
          const d = await res.json();
          const f = d.features?.[0];
          if (f) { params.set('lat', String(f.center[1])); params.set('lng', String(f.center[0])); }
        }
      } catch (_) {}
    }
    navigate(`/mapa?${params.toString()}`);
  };

  const ACTION_LABELS: Record<string, string> = { '1': 'Comprar', '2': 'Rentar', '4': 'Preventa' };

  return (
    <header className="relative w-full min-h-screen overflow-hidden flex flex-col">
      {/* Fondo: imagen residencial + overlay teal */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?q=80&w=2070&auto=format&fit=crop"
          alt="Propiedades residenciales Saltillo"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#0F4A57]/88" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F4A57]/100 via-[#0F4A57]/35 to-[#0F4A57]/62" />
      </div>

      {/* Contenido centrado */}
      <div className="relative z-10 flex-1 flex flex-col justify-center items-center text-center px-6 md:px-12 pt-[456px] pb-16">
        <h1
          className={`font-sans font-black text-4xl md:text-6xl lg:text-7xl text-white leading-[1.05] tracking-tight max-w-4xl transition-all duration-1000 delay-200 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
          }`}
        >
          Tu hogar ideal,{' '}
          <span className="text-[#7EC8D3]">con el financiamiento</span>{' '}
          que mereces
        </h1>

        <p
          className={`font-sans font-light text-sm md:text-base text-white/70 max-w-lg mt-6 leading-relaxed transition-all duration-1000 delay-350 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          Infonavit · Cofinavit · Fovissste · Crédito Hipotecario.<br />
          Te ayudo a tomar decisiones informadas en cada paso.
        </p>

        {/* Stats */}
        <div
          className={`flex gap-10 md:gap-20 mt-10 transition-all duration-1000 delay-500 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          }`}
        >
          {[
            { num: '100+', label: 'Familias asesoradas' },
            { num: '5+', label: 'Años de experiencia' },
            { num: '100%', label: 'Comprometida' },
          ].map(({ num, label }) => (
            <div key={label} className="text-center">
              <span className="font-sans font-black text-2xl md:text-3xl text-[#7EC8D3] block">{num}</span>
              <span className="font-sans text-[9px] uppercase tracking-widest text-white/45 mt-0.5 block">{label}</span>
            </div>
          ))}
        </div>

        {/* Buscador con autocompletado */}
        <div
          className={`mt-12 w-full max-w-3xl transition-all duration-1000 delay-650 ${
            isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12'
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Toggle tipo de operación */}
          <div className="flex justify-center mb-4 gap-2">
            {(['1', '2', '4'] as const).map((op) => (
              <button
                key={op}
                type="button"
                onClick={() => setAction(op)}
                className={`px-5 py-2 rounded-full text-[10px] font-sans font-bold uppercase tracking-widest transition-all duration-300 border backdrop-blur-sm ${
                  action === op
                    ? 'bg-white text-[#1C6B7A] shadow-md border-white font-semibold'
                    : 'bg-white/10 text-white/70 hover:bg-white/20 border-white/20'
                }`}
              >
                {ACTION_LABELS[op]}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearch}>
            <div className="relative flex flex-col md:flex-row gap-3 bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl md:rounded-full p-3">
              <div className="relative flex-1" ref={suggestionsRef}>
                <div className="flex items-center bg-white rounded-xl md:rounded-full px-5 py-3.5 gap-3">
                  <Search className="w-4 h-4 text-[#1C6B7A]/50 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setSelectedCoords(null); }}
                    onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                    autoComplete="off"
                    placeholder="Colonia, fraccionamiento o ciudad..."
                    className="bg-transparent w-full outline-none text-[#0F4A57] placeholder-[#1C6B7A]/40 font-sans text-sm"
                  />
                </div>

                {/* Dropdown de sugerencias */}
                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-2 bg-white/95 backdrop-blur-lg border border-slate-200 shadow-2xl rounded-2xl overflow-hidden z-50 max-h-72 overflow-y-auto">
                    {suggestions.map((feat) => (
                      <button
                        key={feat.id}
                        type="button"
                        onMouseDown={() => handleSuggestionClick(feat)}
                        className="w-full px-5 py-3 text-left flex items-start gap-3 hover:bg-[#E0F5F7] transition-colors border-b border-slate-100 last:border-0"
                      >
                        <MapPin className="w-4 h-4 text-[#1C6B7A] mt-0.5 shrink-0" />
                        <div>
                          <p className="font-sans font-medium text-[#0F4A57] text-sm">{feat.text}</p>
                          <p className="font-sans text-slate-400 text-xs mt-0.5 truncate">{feat.place_name}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="px-8 py-3.5 rounded-xl md:rounded-full bg-[#1C6B7A] text-white font-sans font-bold text-sm uppercase tracking-widest hover:bg-[#0F4A57] active:scale-95 transition-all duration-300 shadow-md shrink-0"
              >
                Buscar
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Franja inferior */}
      <div className="relative z-10 bg-black/20 border-t border-white/10 py-4 px-6">
        <div className="nautilus-container flex flex-wrap justify-center md:justify-between items-center gap-3 text-white/40 text-[9px] uppercase tracking-widest font-sans">
          <span>Asesoría legal</span>
          <span className="hidden md:block text-white/15">·</span>
          <span>Evaluación de propiedades</span>
          <span className="hidden md:block text-white/15">·</span>
          <span>Gestión de financiamiento</span>
          <span className="hidden md:block text-white/15">·</span>
          <span>Negociación de precios</span>
        </div>
      </div>
    </header>
  );
};

export default HeroSection;
