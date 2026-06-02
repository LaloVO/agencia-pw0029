import { useState, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { useProperties } from '@/hooks/useProperties';
import { formatPrice, actionLabel } from '@/lib/cbf';
import { Bed, Bath, Square, ArrowUpRight, SlidersHorizontal, X } from 'lucide-react';

const FALLBACK = 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?q=80&w=800&auto=format&fit=crop';

type SortKey = 'default' | 'precio-asc' | 'precio-desc' | 'area-desc';
type ActionFilter = 'all' | '1' | '2' | '4';

const PropertiesPage = () => {
  const { properties, isLoading } = useProperties({ limit: 100 });
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<ActionFilter>('all');
  const [sort, setSort] = useState<SortKey>('default');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const ACTION_LABELS: Record<ActionFilter, string> = {
    'all': 'Todos', '1': 'Venta', '2': 'Renta', '4': 'Preventa',
  };

  const filtered = useMemo(() => {
    let list = [...properties];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        p.nombre.toLowerCase().includes(q) ||
        (p.colonia ?? '').toLowerCase().includes(q) ||
        (p.descripcion ?? '').toLowerCase().includes(q)
      );
    }

    if (actionFilter !== 'all') {
      const id = parseInt(actionFilter, 10);
      list = list.filter(p => p.id_tipo_accion === id);
    }

    if (minPrice) list = list.filter(p => p.precio >= parseInt(minPrice.replace(/\D/g, ''), 10) || 0);
    if (maxPrice) list = list.filter(p => p.precio <= parseInt(maxPrice.replace(/\D/g, ''), 10) || Infinity);

    if (sort === 'precio-asc') list.sort((a, b) => a.precio - b.precio);
    if (sort === 'precio-desc') list.sort((a, b) => b.precio - a.precio);
    if (sort === 'area-desc') list.sort((a, b) => (b.area ?? 0) - (a.area ?? 0));

    return list;
  }, [properties, search, actionFilter, sort, minPrice, maxPrice]);

  const hasActiveFilters = search || actionFilter !== 'all' || minPrice || maxPrice || sort !== 'default';

  const clearFilters = () => {
    setSearch('');
    setActionFilter('all');
    setSort('default');
    setMinPrice('');
    setMaxPrice('');
  };

  return (
    <>
      <Helmet>
        <title>Propiedades | Nautilus Bienes Raices</title>
        <meta name="description" content="Explora todas las propiedades disponibles con Nautilus Bienes Raices en Saltillo y zona metropolitana." />
      </Helmet>

      <Navbar />

      <main className="min-h-screen bg-background pt-24 pb-20">
        <div className="nautilus-container">

          {/* Header */}
          <div className="mb-10">
            <span className="text-primary text-[10px] uppercase tracking-[0.35em] font-bold block mb-2">
              Catálogo
            </span>
            <h1 className="font-sans font-black text-3xl md:text-4xl text-foreground leading-tight">
              Propiedades disponibles
            </h1>
            <p className="font-sans text-sm text-muted-foreground mt-2">
              {isLoading ? 'Cargando…' : `${filtered.length} propiedad${filtered.length !== 1 ? 'es' : ''}`}
            </p>
          </div>

          {/* Barra de búsqueda + controles */}
          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="flex-1 flex items-center bg-white border border-border rounded-full px-5 py-3 gap-3 shadow-sm">
              <Square className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar por nombre, colonia o descripción..."
                className="bg-transparent w-full outline-none text-foreground placeholder-muted-foreground font-sans text-sm"
              />
              {search && (
                <button onClick={() => setSearch('')} className="text-muted-foreground hover:text-foreground transition-colors">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowFilters(p => !p)}
              className={`flex items-center gap-2 px-5 py-3 rounded-full border font-sans font-bold text-xs uppercase tracking-widest transition-all duration-300 ${
                showFilters || hasActiveFilters
                  ? 'bg-[#1C6B7A] text-white border-[#1C6B7A]'
                  : 'bg-white text-foreground border-border hover:border-[#1C6B7A] hover:text-[#1C6B7A]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filtros
              {hasActiveFilters && (
                <span className="w-5 h-5 rounded-full bg-white text-[#1C6B7A] text-[9px] flex items-center justify-center font-black">
                  {[search, actionFilter !== 'all', minPrice, maxPrice, sort !== 'default'].filter(Boolean).length}
                </span>
              )}
            </button>

            <Link
              to="/mapa"
              className="flex items-center gap-2 px-5 py-3 rounded-full bg-white border border-border text-foreground font-sans font-bold text-xs uppercase tracking-widest hover:border-[#1C6B7A] hover:text-[#1C6B7A] transition-all duration-300"
            >
              Ver en Mapa
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Panel de filtros expandible */}
          {showFilters && (
            <div className="bg-white border border-border rounded-2xl p-5 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Tipo de operación */}
              <div>
                <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">Operación</label>
                <div className="flex flex-wrap gap-1.5">
                  {(['all', '1', '2', '4'] as ActionFilter[]).map(op => (
                    <button
                      key={op}
                      onClick={() => setActionFilter(op)}
                      className={`px-3 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all border ${
                        actionFilter === op
                          ? 'bg-[#1C6B7A] text-white border-[#1C6B7A]'
                          : 'bg-transparent text-muted-foreground border-border hover:border-[#1C6B7A] hover:text-[#1C6B7A]'
                      }`}
                    >
                      {ACTION_LABELS[op]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Precio mínimo */}
              <div>
                <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">Precio mínimo</label>
                <input
                  type="number"
                  value={minPrice}
                  onChange={e => setMinPrice(e.target.value)}
                  placeholder="Ej. 500000"
                  className="w-full border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-[#1C6B7A] text-foreground font-medium bg-slate-50"
                />
              </div>

              {/* Precio máximo */}
              <div>
                <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">Precio máximo</label>
                <input
                  type="number"
                  value={maxPrice}
                  onChange={e => setMaxPrice(e.target.value)}
                  placeholder="Ej. 5000000"
                  className="w-full border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-[#1C6B7A] text-foreground font-medium bg-slate-50"
                />
              </div>

              {/* Ordenar */}
              <div>
                <label className="text-[9px] uppercase tracking-widest font-bold text-muted-foreground block mb-2">Ordenar por</label>
                <select
                  value={sort}
                  onChange={e => setSort(e.target.value as SortKey)}
                  className="w-full border border-border rounded-xl px-3 py-2 text-xs outline-none focus:border-[#1C6B7A] text-foreground font-medium bg-slate-50"
                >
                  <option value="default">Predeterminado</option>
                  <option value="precio-asc">Precio: menor a mayor</option>
                  <option value="precio-desc">Precio: mayor a menor</option>
                  <option value="area-desc">Mayor superficie</option>
                </select>
              </div>

              {hasActiveFilters && (
                <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                  <button
                    onClick={clearFilters}
                    className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-bold text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Limpiar filtros
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Filtros rápidos de operación (siempre visibles) */}
          <div className="flex gap-2 mb-8 overflow-x-auto pb-1 hide-scrollbar">
            {(['all', '1', '2', '4'] as ActionFilter[]).map(op => (
              <button
                key={op}
                onClick={() => setActionFilter(op)}
                className={`px-4 py-2 rounded-full text-[10px] font-bold uppercase tracking-widest whitespace-nowrap transition-all border ${
                  actionFilter === op
                    ? 'bg-[#1C6B7A] text-white border-[#1C6B7A]'
                    : 'bg-white text-muted-foreground border-border hover:border-[#1C6B7A] hover:text-[#1C6B7A]'
                }`}
              >
                {ACTION_LABELS[op]}
              </button>
            ))}
          </div>

          {/* Grid de propiedades */}
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse bg-muted rounded-2xl" style={{ height: 320 }} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-24">
              <p className="font-sans text-lg font-medium text-muted-foreground mb-2">Sin propiedades disponibles</p>
              <p className="font-sans text-sm text-muted-foreground">
                Intenta ajustar los filtros o{' '}
                <button onClick={clearFilters} className="text-primary underline">limpia la búsqueda.</button>
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((p) => {
                const image = p.imagenes_propiedades?.[0]?.image_url ?? FALLBACK;
                return (
                  <Link
                    key={p.id}
                    to={`/properties/${p.id}`}
                    className="group relative overflow-hidden rounded-2xl bg-white border border-border shadow-sm hover:shadow-elegant hover:-translate-y-1 transition-all duration-500"
                  >
                    {/* Imagen */}
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                      <img
                        src={image}
                        alt={p.nombre}
                        className="w-full h-full object-cover image-zoom"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0F4A57]/70 via-transparent to-transparent" />

                      {/* Badge operación */}
                      <div className="absolute top-3 left-3 flex gap-2">
                        <span className="px-3 py-1 rounded-full bg-[#1C6B7A] text-white text-[9px] font-sans font-bold uppercase tracking-widest">
                          {actionLabel(p.id_tipo_accion)}
                        </span>
                        {p.tipo && (
                          <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-white text-[9px] font-sans font-bold uppercase tracking-widest border border-white/20">
                            {p.tipo}
                          </span>
                        )}
                      </div>

                      {/* Precio sobre imagen */}
                      <div className="absolute bottom-3 left-3">
                        <span className="font-sans font-black text-white text-lg">{formatPrice(p.precio)}</span>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="p-4">
                      <p className="font-sans text-[9px] uppercase tracking-widest text-muted-foreground mb-1">
                        {p.colonia ?? 'Saltillo, Coah.'}
                      </p>
                      <h3 className="font-sans font-bold text-sm text-foreground leading-snug mb-3 truncate group-hover:text-[#1C6B7A] transition-colors">
                        {p.nombre}
                      </h3>

                      <div className="flex items-center gap-4 text-[10px] text-muted-foreground font-sans border-t border-border pt-3">
                        {p.habitaciones != null && (
                          <span className="flex items-center gap-1">
                            <Bed className="w-3 h-3" /> {p.habitaciones} rec.
                          </span>
                        )}
                        {p.banios != null && (
                          <span className="flex items-center gap-1">
                            <Bath className="w-3 h-3" /> {p.banios} baños
                          </span>
                        )}
                        {p.area != null && (
                          <span className="flex items-center gap-1">
                            <Square className="w-3 h-3" /> {p.area} m²
                          </span>
                        )}
                        <span className="ml-auto text-[#1C6B7A] font-bold flex items-center gap-0.5">
                          Ver
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  );
};

export default PropertiesPage;
