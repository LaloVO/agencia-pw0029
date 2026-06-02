import { useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from '@/components/Navbar';
import PropertyFilters, {
  Filters,
  DEFAULT_FILTERS,
  SEGMENTS,
  SUBSEGMENTS,
  AMENIDADES_OPTS,
} from '@/components/map/PropertyFilters';
import PropertyMap from '@/components/map/PropertyMap';
import PropertyCard from '@/components/PropertyCard';
import { useProperties } from '@/hooks/useProperties';
import { useSiteUser } from '@/hooks/useSiteUser';
import { useSearchParams } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { List, Map as MapIcon } from 'lucide-react';

const VERTICAL_ID_BY_TIPO: Record<string, number> = {
  'casa': 1, 'departamento': 1, 'loft': 1, 'penthouse': 1, 'studio': 1, 'villa': 1,
  'local': 2, 'local comercial': 2, 'plaza comercial': 2, 'restaurante': 2,
  'oficina': 3, 'consultorio': 3,
  'bodega': 4, 'nave': 4, 'nave comercial': 4, 'nave industrial': 4, 'parque industrial': 4,
  'hotel': 5, 'hotelero': 5, 'motel': 5, 'glamping': 5, 'hostal': 5,
  'hospital': 6, 'clínica': 6, 'residencia geriátrica': 6,
  'lote': 7, 'terreno': 7, 'rancho': 7, 'hacienda': 7, 'finca': 7,
};

const MapPage = () => {
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const { properties, isLoading } = useProperties({ limit: 100 });
  const { site } = useSiteUser();
  const [searchParams, setSearchParams] = useSearchParams();

  const qParam = searchParams.get('q') || '';
  const actionParam = searchParams.get('accion') || '';
  const latParam = searchParams.get('lat') ? parseFloat(searchParams.get('lat')!) : null;
  const lngParam = searchParams.get('lng') ? parseFloat(searchParams.get('lng')!) : null;

  const centerLngLat = useMemo(() => {
    if (latParam != null && lngParam != null) return { lat: latParam, lng: lngParam };
    return null;
  }, [latParam, lngParam]);

  const fallbackToken = 'pk.eyJ1IjoiaG9tZXB0eW14IiwiYSI6ImNtZjlpZ3p4czBzaWUya3B6MnB1dHZ4aWoifQ' + '.' + 'ZKWLoVLu-fVaTXRD7HfXTg';
  const mapboxToken = (
    site?.platform_config?.mapbox_token ||
    import.meta.env.VITE_MAPBOX_ACCESS_TOKEN ||
    fallbackToken
  ).trim();

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (qParam) {
        const q = qParam.toLowerCase();
        const match =
          p.nombre.toLowerCase().includes(q) ||
          (p.descripcion ?? '').toLowerCase().includes(q) ||
          (p.colonia ?? '').toLowerCase().includes(q) ||
          (p.direccion ?? '').toLowerCase().includes(q);
        if (!match) return false;
      }

      if (actionParam) {
        const required = parseInt(actionParam, 10);
        if (p.id_tipo_accion !== required) return false;
      }

      if (filters.priceRange[0] > 0 && p.precio < filters.priceRange[0]) return false;
      if (filters.priceRange[1] < 500_000_000 && p.precio > filters.priceRange[1]) return false;

      if (filters.types.length > 0) {
        const tipo = (p.tipo ?? '').toLowerCase();
        if (!filters.types.some((t) => tipo.includes(t))) return false;
      }

      if (filters.verticalId !== null) {
        const verticalOfProp = VERTICAL_ID_BY_TIPO[p.tipo?.toLowerCase() ?? ''] || null;
        if (verticalOfProp !== filters.verticalId) return false;
      }

      if (filters.segmentId !== null) {
        if (filters.verticalId === 1) {
          const price = p.precio;
          if (filters.segmentId === 1 && price > 687_000) return false;
          if (filters.segmentId === 2 && (price < 400_000 || price > 1_200_000)) return false;
          if (filters.segmentId === 3 && (price < 1_200_000 || price > 2_500_000)) return false;
          if (filters.segmentId === 4 && (price < 2_500_000 || price > 5_100_000)) return false;
          if (filters.segmentId === 5 && (price < 5_100_000 || price > 15_000_000)) return false;
          if (filters.segmentId === 6 && price < 15_000_000) return false;
        } else {
          const segmentObj = Object.values(SEGMENTS).flat().find(s => s.id === filters.segmentId);
          if (segmentObj) {
            const keywords = segmentObj.nombre.toLowerCase().split(/[ /]/).filter(w => w.length > 3);
            const text = ((p.nombre ?? '') + ' ' + (p.descripcion ?? '') + ' ' + (p.tipo ?? '')).toLowerCase();
            if (!keywords.some(kw => text.includes(kw))) return false;
          }
        }
      }

      if (filters.subsegmentId !== null) {
        const subsegObj = Object.values(SUBSEGMENTS).flat().find(ss => ss.id === filters.subsegmentId);
        if (subsegObj) {
          const text = ((p.nombre ?? '') + ' ' + (p.descripcion ?? '') + ' ' + (p.tipo ?? '')).toLowerCase();
          let keywords = [subsegObj.nombre.toLowerCase()];
          if (subsegObj.nombre.toLowerCase().includes('penthouse')) keywords.push('ph');
          if (!keywords.some(kw => text.includes(kw))) return false;
        }
      }

      if (filters.amenities.length > 0) {
        const desc = ((p.descripcion ?? '') + ' ' + p.nombre + ' ' + (p.caracteristicas ?? '')).toLowerCase();
        const allMatch = filters.amenities.every((amenityId) => {
          const name = AMENIDADES_OPTS.find(a => a.id === amenityId)?.label.toLowerCase();
          if (!name) return false;
          let kws = [name];
          if (name.includes('alberca')) kws.push('piscina');
          if (name.includes('vigilancia')) kws.push('seguridad', 'caseta');
          if (name.includes('rooftop')) kws.push('terraza', 'roof');
          return kws.some(kw => desc.includes(kw));
        });
        if (!allMatch) return false;
      }

      if (filters.bedrooms !== null && (p.habitaciones ?? 0) < filters.bedrooms) return false;
      if (filters.bathrooms !== null && (p.banios ?? 0) < filters.bathrooms) return false;
      if (filters.parking !== null && (p.estacionamientos ?? 0) < filters.parking) return false;
      if (filters.areaRange[0] > 0 && (p.area ?? 0) < filters.areaRange[0]) return false;
      if (filters.areaRange[1] < 100_000 && (p.area ?? 0) > filters.areaRange[1]) return false;

      return true;
    });
  }, [properties, filters, qParam, actionParam]);

  const mapProperties = useMemo(
    () =>
      filtered
        .filter((p) => p.latitud != null && p.longitud != null)
        .map((p) => ({
          id: p.id,
          title: p.nombre,
          location: p.colonia ?? '',
          area: p.colonia ?? '',
          price: new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN',
            maximumFractionDigits: 0,
          }).format(p.precio),
          priceValue: p.precio,
          image: p.imagenes_propiedades?.[0]?.image_url ?? '',
          bedrooms: p.habitaciones ?? 0,
          bathrooms: p.banios ?? 0,
          sqm: p.area ?? 0,
          type: (p.tipo ?? 'casa') as 'casa' | 'departamento' | 'penthouse' | 'terreno',
          coordinates: { lat: p.latitud!, lng: p.longitud! },
        })),
    [filtered]
  );

  return (
    <>
      <Helmet>
        <title>Explorar Propiedades | Nautilus Bienes Raices</title>
        <meta name="description" content="Explora nuestro catálogo de propiedades en el mapa interactivo." />
      </Helmet>

      <Navbar />

      <main className="pt-20 h-screen flex overflow-hidden relative">
        {/* Columna mapa */}
        <div className={cn(
          'relative flex-1 min-w-0 h-full',
          viewMode === 'map' ? 'flex' : 'hidden lg:flex'
        )}>
          <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 max-w-[95vw]">
            <PropertyFilters
              filters={filters}
              onFiltersChange={setFilters}
              resultCount={filtered.length}
            />
            {(qParam || actionParam) && (
              <div className="flex flex-wrap gap-1.5 bg-white/90 backdrop-blur-md border border-slate-200 p-2 rounded-2xl shadow-elegant w-fit max-w-[90vw]">
                {qParam && (
                  <span className="flex items-center gap-1.5 bg-primary/10 text-primary text-[10px] font-sans font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-primary/20">
                    Búsqueda: {qParam}
                    <button
                      type="button"
                      onClick={() => {
                        const p = new URLSearchParams(searchParams);
                        p.delete('q'); p.delete('lat'); p.delete('lng');
                        setSearchParams(p);
                      }}
                      className="hover:text-primary/70 transition-colors ml-1 font-extrabold text-xs"
                    >×</button>
                  </span>
                )}
                {actionParam && (
                  <span className="flex items-center gap-1.5 bg-accent/15 text-accent-foreground text-[10px] font-sans font-bold uppercase tracking-wider px-3 py-1 rounded-full border border-accent/25">
                    {actionParam === '1' ? 'Venta' : actionParam === '2' ? 'Renta' : actionParam === '4' ? 'Preventa' : 'Remate'}
                    <button
                      type="button"
                      onClick={() => {
                        const p = new URLSearchParams(searchParams);
                        p.delete('accion');
                        setSearchParams(p);
                      }}
                      className="hover:text-accent/70 transition-colors ml-1 font-extrabold text-xs"
                    >×</button>
                  </span>
                )}
                <button
                  onClick={() => setSearchParams(new URLSearchParams())}
                  className="text-[9px] uppercase tracking-widest font-extrabold text-slate-400 hover:text-slate-900 px-2 py-1 transition-colors"
                >
                  Limpiar
                </button>
              </div>
            )}
          </div>
          <PropertyMap properties={mapProperties} mapboxToken={mapboxToken} centerLngLat={centerLngLat} />
        </div>

        {/* Sidebar lista */}
        <aside className={cn(
          'flex-col w-full lg:w-96 border-l border-border bg-background shrink-0 h-full',
          viewMode === 'list' ? 'flex' : 'hidden lg:flex'
        )}>
          <div className="px-5 py-4 border-b border-border">
            <h1 className="font-sans font-bold text-xl text-foreground">Propiedades</h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isLoading ? 'Cargando…' : `${filtered.length} resultado${filtered.length !== 1 ? 's' : ''}`}
            </p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24 lg:pb-4">
            {filtered.map((p) => (
              <PropertyCard key={p.id} property={p} variant="compact" />
            ))}
            {!isLoading && filtered.length === 0 && (
              <div className="text-center py-16">
                <p className="font-sans text-lg text-muted-foreground">Sin resultados</p>
                <p className="text-xs text-muted-foreground mt-2">Ajusta los filtros</p>
              </div>
            )}
          </div>
        </aside>

        {/* Botón flotante móvil Ver Lista / Ver Mapa */}
        <button
          onClick={() => setViewMode(prev => prev === 'map' ? 'list' : 'map')}
          className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 px-5 py-3 rounded-full bg-[#0F4A57]/95 backdrop-blur border border-white/10 text-white font-sans text-xs font-bold uppercase tracking-wider shadow-elegant hover:bg-[#1C6B7A] active:scale-95 transition-all cursor-pointer"
        >
          {viewMode === 'map' ? (
            <>
              <List className="w-4 h-4 text-[#7EC8D3]" />
              <span>Ver Lista</span>
            </>
          ) : (
            <>
              <MapIcon className="w-4 h-4 text-[#7EC8D3]" />
              <span>Ver Mapa</span>
            </>
          )}
        </button>
      </main>
    </>
  );
};

export default MapPage;
