import { useEffect, useMemo, useState, type ReactNode, type FormEvent } from "react";
import { checkApiHealth, getGames, getGameCategories, getProducts, getServices, createGuestOrder, type ApiGame, type ApiCategory, type ApiProduct, type ApiService, type HealthResponse } from "./services/api";

type View = "Inicio" | "Flasheo" | "Juegos" | "Misceláneos";
type Product = { id: number; sourceId: number; kind: "game" | "product" | "service"; name: string; platform?: string; category: string; price: string; size?: string; image: string; description: string };

const services = [
  { name: "PlayStation 3", short: "PS3", detail: "Instalación y configuración de software compatible.", icon: "◉", image: "/images/PS3Versions.webp" },
  { name: "Xbox 360", short: "XBOX 360", detail: "Liberación y configuración según el modelo de consola.", icon: "✕", image: "/images/Xbox-360S-Console-Set.webp" },
  { name: "PlayStation 4", short: "PS4", detail: "Configuración y orientación sobre compatibilidad.", icon: "△", image: "/images/PS4-Console-wDS4.webp" },
];

function App() {
  const [view, setView] = useState<View>("Inicio");
  const [platform, setPlatform] = useState("Todas");
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Product[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen,setCheckoutOpen]=useState(false);
  const [servicesList,setServicesList]=useState<ApiService[]>([]);
  const [customer,setCustomer]=useState({nombre:"",telefono:"",email:"",espacioGb:"",modelo:"",version:"",modificacion:"",notas:""});
  const [submitting,setSubmitting]=useState(false);
  const [orderResult,setOrderResult]=useState("");
  const [orderError,setOrderError]=useState("");
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [apiError, setApiError] = useState(false);
  const [games, setGames] = useState<Product[]>([]);
  const [accessories, setAccessories] = useState<Product[]>([]);
  const [gameCategories, setGameCategories] = useState<ApiCategory[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");

  useEffect(() => {
    checkApiHealth().then(setHealth).catch(() => setApiError(true));

    async function loadCatalog() {
      setCatalogLoading(true);
      setCatalogError("");
      try {
        const [apiGames, apiCategories, apiProducts, apiServices] = await Promise.all([
          getGames(),
          getGameCategories(),
          getProducts(),
          getServices()
        ]);
        setGames(apiGames.map(mapApiGame));
        setGameCategories(apiCategories);
        setAccessories(apiProducts.map(mapApiProduct));
        setServicesList(apiServices);
      } catch (error) {
        setCatalogError(error instanceof Error ? error.message : "No se pudo cargar el catálogo.");
      } finally {
        setCatalogLoading(false);
      }
    }

    void loadCatalog();
  }, []);

  const visibleGames = useMemo(() => games.filter((item) =>
    (platform === "Todas" || item.platform === platform) &&
    (category === "Todos" || item.category === category) &&
    item.name.toLowerCase().includes(search.toLowerCase())
  ), [games, platform, category, search]);

  const accessoryCategories = useMemo(
    () => Array.from(new Set(accessories.map((item) => item.category).filter(Boolean))),
    [accessories]
  );

  const visibleAccessories = useMemo(() => accessories.filter((item) =>
    (category === "Todos" || item.category === category) &&
    item.name.toLowerCase().includes(search.toLowerCase())
  ), [accessories, category, search]);

  function addToCart(product: Product) {
    setCart((current) => [...current, product]);
  }

  async function submitOrder(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setSubmitting(true);setOrderError("");
    try{
      const result=await createGuestOrder({
        cliente:{nombre:customer.nombre,telefono:customer.telefono,email:customer.email,notas:customer.notas},
        espacio_libre_mb:customer.espacioGb?Math.round(Number(customer.espacioGb)*1024):null,
        juegos:cart.filter(x=>x.kind==="game").map(x=>({id:x.sourceId,cantidad:1})),
        productos:cart.filter(x=>x.kind==="product").map(x=>({id:x.sourceId,cantidad:1})),
        servicios:cart.filter(x=>x.kind==="service").map(x=>({id:x.sourceId,modelo_consola:customer.modelo,version_sistema:customer.version,modificacion_actual:customer.modificacion,descripcion:customer.notas}))
      });
      setOrderResult(result.order.codigo);
    }catch(error){setOrderError(error instanceof Error?error.message:"No se pudo enviar el pedido.");}
    finally{setSubmitting(false);}
  }

  function navigate(next: View) {
    setView(next);
    setSearch("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <button className="brand" onClick={() => navigate("Inicio")} aria-label="Ir al inicio">
          <span className="brand-mark">IX</span>
          <span>IX<span className="brand-light">VideoGames</span></span>
        </button>
        <nav className="main-nav" aria-label="Navegación principal">
          {(["Inicio", "Flasheo", "Juegos", "Misceláneos"] as View[]).map((item) => (
            <button key={item} className={view === item ? "nav-link active" : "nav-link"} onClick={() => navigate(item)}>
              <span className="nav-symbol">{item === "Inicio" ? "⌂" : item === "Flasheo" ? "⚙" : item === "Juegos" ? "▣" : "◇"}</span>{item}
            </button>
          ))}
        </nav>
        <label className="header-search">
          <span>⌕</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar en IXVideoGames..." />
        </label>
        <a className="admin-access-button" href="/admin"><span>⌑</span><b>Admin</b></a>
        <button className="cart-button" onClick={() => setCartOpen(true)} aria-label="Abrir pedido">
          ♧ <span>Pedido</span><b>{cart.length}</b>
        </button>
      </header>

      <main>
        {view === "Inicio" && <HomeView games={games} loading={catalogLoading} onNavigate={navigate} onAdd={addToCart} />}
        {view === "Flasheo" && <FlashingView services={servicesList} onAdd={addToCart} />}
        {view === "Juegos" && <GamesView platform={platform} setPlatform={setPlatform} category={category} setCategory={setCategory} categories={gameCategories} products={visibleGames} loading={catalogLoading} error={catalogError} onAdd={addToCart} />}
        {view === "Misceláneos" && <AccessoriesView category={category} setCategory={setCategory} categories={accessoryCategories} products={visibleAccessories} loading={catalogLoading} error={catalogError} onAdd={addToCart} />}
      </main>

      <footer className="site-footer">
        <div className="footer-brand"><span className="brand-mark">IX</span><strong>IXVideoGames</strong><small>Tu espacio gamer.</small></div>
        <div><strong>Explora</strong><button onClick={() => navigate("Juegos")}>Videojuegos</button><button onClick={() => navigate("Flasheo")}>Servicios de flasheo</button><button onClick={() => navigate("Misceláneos")}>Accesorios</button></div>
        <div><strong>Atención</strong><span>Coordinamos los detalles de tu pedido contigo.</span><button onClick={() => { window.location.href = "/admin"; }}>Acceso administrativo</button><span className="api-state"><i className={health ? "online" : apiError ? "offline" : ""} />{health ? "Servicio conectado" : apiError ? "Servicio temporalmente no disponible" : "Verificando servicio"}</span></div>
        <p className="copyright">© {new Date().getFullYear()} IXVideoGames · Todos los derechos reservados.</p>
      </footer>

      {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
        <aside className="cart-drawer" onClick={(event) => event.stopPropagation()}>
          <div className="drawer-heading"><div><span className="eyebrow">TU SELECCIÓN</span><h2>Mi pedido <small>({cart.length})</small></h2></div><button className="icon-button" onClick={() => setCartOpen(false)}>×</button></div>
          {cart.length === 0 ? <div className="empty-cart"><span>◇</span><h3>Tu pedido está vacío</h3><p>Explora el catálogo y agrega los artículos que te interesen.</p><button className="button primary" onClick={() => { setCartOpen(false); navigate("Juegos"); }}>Explorar juegos</button></div> :
            <><div className="cart-items">{cart.map((item, index) => <div className="cart-item" key={index}><img src={item.image} alt="" /><div><strong>{item.name}</strong><small>{item.platform ?? item.category}</small><span>{item.price}</span></div><button onClick={() => setCart((current) => current.filter((_, i) => i !== index))} aria-label="Quitar artículo">×</button></div>)}</div><div className="drawer-note">La selección se enviará como solicitud de pedido. Confirmaremos disponibilidad y detalles contigo.</div>{!checkoutOpen ? <button className="button primary full" onClick={()=>{setCheckoutOpen(true);setOrderError("");}}>Continuar con el pedido <span>→</span></button> :
            <form className="guest-checkout" onSubmit={submitOrder}>
              {orderResult ? <div className="order-success"><span>✓</span><h3>Solicitud registrada</h3><strong>{orderResult}</strong><p>Conserva este código. Nos comunicaremos contigo por WhatsApp para coordinar.</p><button type="button" className="button primary full" onClick={()=>{setCart([]);setOrderResult("");setCheckoutOpen(false);setCartOpen(false);setCustomer({nombre:"",telefono:"",email:"",espacioGb:"",modelo:"",version:"",modificacion:"",notas:""});}}>Finalizar</button></div> :
              <><div className="drawer-heading"><h3>Datos para tu pedido</h3><button type="button" className="icon-button" onClick={()=>setCheckoutOpen(false)}>×</button></div>
              <label>Nombre completo<input required minLength={2} value={customer.nombre} onChange={e=>setCustomer({...customer,nombre:e.target.value})}/></label>
              <label>WhatsApp / Teléfono<input required minLength={6} value={customer.telefono} onChange={e=>setCustomer({...customer,telefono:e.target.value})}/></label>
              <label>Correo (opcional)<input type="email" value={customer.email} onChange={e=>setCustomer({...customer,email:e.target.value})}/></label>
              {cart.some(x=>x.kind==="game")&&<label>Espacio libre en consola (GB, opcional)<input type="number" min="1" value={customer.espacioGb} onChange={e=>setCustomer({...customer,espacioGb:e.target.value})} placeholder="Ej. 120"/></label>}
              {cart.some(x=>x.kind==="service")&&<><label>Modelo de consola<input value={customer.modelo} onChange={e=>setCustomer({...customer,modelo:e.target.value})} placeholder="Ej. Xbox 360 Slim"/></label><label>Versión / Dashboard actual<input value={customer.version} onChange={e=>setCustomer({...customer,version:e.target.value})}/></label><label>Modificación actual<input value={customer.modificacion} onChange={e=>setCustomer({...customer,modificacion:e.target.value})} placeholder="RGH, LT 3.0, HEN, CFW, ninguna..."/></label></>}
              <label>Observaciones<textarea rows={3} value={customer.notas} onChange={e=>setCustomer({...customer,notas:e.target.value})}/></label>
              {orderError&&<p className="admin-alert">{orderError}</p>}
              <button className="button primary full" disabled={submitting}>{submitting?"Enviando...":"Confirmar solicitud"} <span>→</span></button>
              <small>El pedido no requiere cuenta. Confirmaremos disponibilidad, cotización y forma de entrega contigo.</small></>}
            </form>}</>}
        </aside>
      </div>}
    </div>
  );
}

function HomeView({ games, loading, onNavigate, onAdd }: { games: Product[]; loading: boolean; onNavigate: (view: View) => void; onAdd: (product: Product) => void }) {
  return <div className="content-wrap">
    <section className="hero">
      <div className="hero-copy"><span className="eyebrow">VIDEOJUEGOS · SERVICIOS · ACCESORIOS</span><h1>Tu plataforma gamer<br />en un solo <em>lugar.</em></h1><p>Juegos, servicios para consolas y artículos para completar tu setup.</p><div className="hero-actions"><button className="button primary" onClick={() => onNavigate("Juegos")}>Explorar catálogo <span>→</span></button><button className="button secondary" onClick={() => onNavigate("Flasheo")}>Ver servicios <span>↗</span></button></div><div className="hero-proof"><span>◈ Catálogo por plataforma</span><span>◈ Pedidos personalizados</span></div></div>
      <div className="hero-art"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-console">⌑</div><div className="hero-controller">⌘</div><div className="hero-art-caption"><span>IXV / 001</span><strong>PLAY YOUR WAY</strong></div></div>
    </section>
    <section className="category-grid">
      <CategoryTile icon="▣" title="Videojuegos" text="Explora por plataforma y arma tu selección." tone="violet" onClick={() => onNavigate("Juegos")} />
      <CategoryTile icon="⚙" title="Flasheo" text="Servicios y configuración para tu consola." tone="slate" onClick={() => onNavigate("Flasheo")} />
      <CategoryTile icon="◇" title="Misceláneos" text="Mandos, audio, cables y más accesorios." tone="blue" onClick={() => onNavigate("Misceláneos")} />
    </section>
    <section className="section-block"><SectionHeading eyebrow="SELECCIÓN IXV" title="Explora el catálogo" text="Una selección para encontrar tu próxima aventura." action="Ver todos los juegos" onAction={() => onNavigate("Juegos")} /><div className="product-grid home-products">{loading ? <CatalogMessage text="Cargando selección..." /> : games.slice(0, 3).map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}</div></section>
    <section className="service-strip"><div className="service-strip-icon">⚙</div><div><span className="eyebrow">¿NECESITAS AYUDA CON TU CONSOLA?</span><h2>Conoce nuestros servicios de flasheo</h2><p>Consulta las opciones disponibles y verifica la compatibilidad de tu equipo.</p></div><button className="button secondary" onClick={() => onNavigate("Flasheo")}>Ver servicios <span>→</span></button></section>
  </div>;
}

function FlasingCard({ item, onAdd }: { item: ApiService; onAdd: (product: Product) => void }) {
  return <article className="service-card"><div className="service-card-top"><span className="console-icon">⚙</span><span className="service-tag">{item.modalidad==="cotizacion"?"COTIZACIÓN":"PRECIO FIJO"}</span></div><div className="console-visual"><div className="product-image-placeholder">IXV</div></div><h3>{item.nombre}</h3><p>{item.descripcion??"Servicio técnico sujeto a revisión de compatibilidad."}</p><strong className="service-price">{item.modalidad==="cotizacion"?"Precio por cotizar":`S/ ${Number(item.precio).toFixed(2)}`}</strong><button className="button secondary full" onClick={() => onAdd({id:item.id,sourceId:item.id,kind:"service",name:item.nombre,platform:item.plataforma,category:"Servicio técnico",price:item.modalidad==="cotizacion"?"Por cotizar":`S/ ${Number(item.precio).toFixed(2)}`,image:"",description:item.descripcion??"Servicio técnico"})}>Agregar al pedido <span>＋</span></button></article>;
}

function FlashingView({services,onAdd}:{services:ApiService[];onAdd:(product:Product)=>void}) {
  return <div className="content-wrap page-view"><PageIntro eyebrow="SERVICIOS PARA CONSOLAS" title={<>Flasheo y configuración<br /><em>a tu medida.</em></>} text="Conoce los servicios disponibles para tu consola. La compatibilidad y los detalles se revisan antes de coordinar." badge="ATENCIÓN PERSONALIZADA" /><div className="service-grid">{services.map((item) => <FlasingCard key={item.id} item={item} onAdd={onAdd} />)}</div><div className="notice-panel"><span>i</span><div><strong>Importante</strong><p>El servicio depende del modelo, versión y estado de tu consola. Primero confirmaremos contigo si es compatible.</p></div></div></div>;
}

function GamesView({ platform, setPlatform, category, setCategory, categories, products, loading, error, onAdd }: {
  platform: string;
  setPlatform: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  categories: ApiCategory[];
  products: Product[];
  loading: boolean;
  error: string;
  onAdd: (product: Product) => void;
}) {
  return <div className="content-wrap page-view">
    <PageIntro eyebrow="CATÁLOGO DIGITAL" title={<>Encuentra tu próxima<br /><em>aventura.</em></>} text="Explora los videojuegos disponibles, revisa su tamaño y prepara tu pedido." badge="CATÁLOGO DE JUEGOS" />
    <div className="catalog-toolbar">
      <div className="filter-group"><span>Plataforma</span>{["Todas", "PS3", "Xbox 360", "PS4"].map((item) => <button key={item} className={platform === item ? "filter-chip selected" : "filter-chip"} onClick={() => setPlatform(item)}>{item}</button>)}</div>
      <div className="filter-group"><span>Categoría</span><button className={category === "Todos" ? "filter-chip selected" : "filter-chip"} onClick={() => setCategory("Todos")}>Todas</button>{categories.map((item) => <button key={item.id} className={category === item.nombre ? "filter-chip selected" : "filter-chip"} onClick={() => setCategory(item.nombre)}>{item.nombre}</button>)}</div>
      <span className="result-count">{products.length} resultados</span>
    </div>
    {error ? <CatalogMessage text={error} isError /> : loading ? <CatalogMessage text="Cargando videojuegos desde el catálogo..." /> : products.length ? <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}</div> : <CatalogMessage text="No encontramos videojuegos con esos filtros." />}
    <div className="catalog-note"><span>ⓘ</span> Los precios y la disponibilidad se confirmarán al coordinar tu pedido. El peso operativo puede estar pendiente de verificación.</div>
  </div>;
}

function AccessoriesView({ category, setCategory, categories, products, loading, error, onAdd }: {
  category: string;
  setCategory: (value: string) => void;
  categories: string[];
  products: Product[];
  loading: boolean;
  error: string;
  onAdd: (product: Product) => void;
}) {
  return <div className="content-wrap page-view">
    <PageIntro eyebrow="ACCESORIOS Y ARTÍCULOS" title={<>Completa tu espacio<br /><em>de juego.</em></>} text="Encuentra mandos, audio, almacenamiento y otros artículos para tus consolas." badge="MISCELÁNEOS" />
    <div className="catalog-toolbar"><div className="filter-group"><span>Categorías</span><button className={category === "Todos" ? "filter-chip selected" : "filter-chip"} onClick={() => setCategory("Todos")}>Todos</button>{categories.map((item) => <button key={item} className={category === item ? "filter-chip selected" : "filter-chip"} onClick={() => setCategory(item)}>{item}</button>)}</div><span className="result-count">{products.length} artículos</span></div>
    {error ? <CatalogMessage text={error} isError /> : loading ? <CatalogMessage text="Cargando artículos..." /> : products.length ? <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}</div> : <CatalogMessage text="Todavía no hay artículos registrados." />}
  </div>;
}

function CatalogMessage({ text, isError = false }: { text: string; isError?: boolean }) {
  return <div className={isError ? "catalog-message error" : "catalog-message"}>{isError ? "⚠ " : "◇ "}{text}</div>;
}

function PageIntro({ eyebrow, title, text, badge }: { eyebrow: string; title: ReactNode; text: string; badge: string }) {
  return <section className="page-intro"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{text}</p></div><div className="intro-badge"><span>IXV</span><small>{badge}</small></div></section>;
}

function CategoryTile({ icon, title, text, tone, onClick }: { icon: string; title: string; text: string; tone: string; onClick: () => void }) {
  return <button className={"category-tile " + tone} onClick={onClick}><span className="tile-icon">{icon}</span><span className="tile-copy"><strong>{title}</strong><small>{text}</small></span><span className="tile-arrow">↗</span></button>;
}

function SectionHeading({ eyebrow, title, text, action, onAction }: { eyebrow: string; title: string; text: string; action: string; onAction: () => void }) {
  return <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2><p>{text}</p></div><button className="text-link" onClick={onAction}>{action} <span>→</span></button></div>;
}

function ProductCard({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  return <article className={product.platform ? "product-card game-product" : "product-card"}>
    <div className="product-image">
      {product.image ? <img src={product.image} alt={product.name} loading="lazy" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <div className="product-image-placeholder">IXV</div>}
      <span className="product-category">{product.platform ?? product.category}</span>
    </div>
    <div className="product-info"><span className="product-kicker">{product.description}</span><h3>{product.name}</h3><div className="product-meta">{product.size && <span>▱ {product.size}</span>}<span>◈ {product.platform ?? product.category}</span></div><div className="product-bottom"><strong>{product.price}</strong><button onClick={() => onAdd(product)} aria-label={"Agregar " + product.name}>＋</button></div></div>
  </article>;
}

function mapApiGame(game: ApiGame): Product {
  const platform = game.plataforma === "XBOX360" ? "Xbox 360" : game.plataforma;
  const size = game.peso_base_mb == null ? "Peso por verificar" : `${(game.peso_base_mb / 1024).toFixed(1)} GB`;
  const price = game.precio_base == null ? "Precio por confirmar" : `S/ ${Number(game.precio_base).toFixed(2)}`;
  return {
    id: game.version_id,
    name: game.nombre,
    platform,
    category: game.categoria ?? "Sin categoría",
    price,
    size,
    image: game.portada_url ?? "",
    description: game.desarrollador ?? game.edicion ?? "Videojuego"
  };
}

function mapApiProduct(product: ApiProduct): Product {
  return {
    id: product.id,
    name: product.nombre,
    category: product.categoria ?? "Otros",
    platform: undefined,
    price: `S/ ${Number(product.precio).toFixed(2)}`,
    image: product.imagen_url ?? "",
    description: product.descripcion ?? "Artículo disponible"
  };
}

export default App;
