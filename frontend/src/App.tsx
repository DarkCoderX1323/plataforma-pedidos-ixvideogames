import { useEffect, useMemo, useState, type ReactNode } from "react";
import { checkApiHealth, type HealthResponse } from "./services/api";

type View = "Inicio" | "Flasheo" | "Juegos" | "Misceláneos";
type Product = { id: number; name: string; platform?: string; category: string; price: string; size?: string; image: string; description: string };

const games: Product[] = [
  { id: 1, name: "God of War Ragnarök", platform: "PS4", category: "Acción", price: "Desde S/ 5", size: "45 GB", image: "https://images.unsplash.com/photo-1603481546238-487240415921?auto=format&fit=crop&w=900&q=85", description: "Aventura y acción" },
  { id: 2, name: "The Last of Us", platform: "PS4", category: "Aventura", price: "Desde S/ 5", size: "32 GB", image: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=900&q=85", description: "Supervivencia" },
  { id: 3, name: "Batman: Arkham Knight", platform: "PS4", category: "Acción", price: "Desde S/ 5", size: "48 GB", image: "https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=900&q=85", description: "Acción y aventura" },
  { id: 4, name: "Uncharted 4", platform: "PS4", category: "Aventura", price: "Desde S/ 5", size: "52 GB", image: "https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?auto=format&fit=crop&w=900&q=85", description: "Aventura" },
];

const accessories: Product[] = [
  { id: 11, name: "Mando inalámbrico", platform: "PS4 compatible", category: "Mandos", price: "Consultar", image: "https://images.unsplash.com/photo-1592840496694-26d035b52b48?auto=format&fit=crop&w=900&q=85", description: "Control para tus sesiones de juego" },
  { id: 12, name: "Control inalámbrico", platform: "Xbox compatible", category: "Mandos", price: "Consultar", image: "https://images.unsplash.com/photo-1600080972464-8e5f35f63d08?auto=format&fit=crop&w=900&q=85", description: "Diseño ergonómico" },
  { id: 13, name: "Audífonos gaming", platform: "Universal", category: "Audífonos", price: "Consultar", image: "https://images.unsplash.com/photo-1599669454699-248893623440?auto=format&fit=crop&w=900&q=85", description: "Audio para jugar y conversar" },
  { id: 14, name: "Disco externo", platform: "USB 3.0", category: "Almacenamiento", price: "Consultar", image: "https://images.unsplash.com/photo-1597877399729-6d6b4b6b4f7d?auto=format&fit=crop&w=900&q=85", description: "Almacenamiento adicional" },
];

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
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [apiError, setApiError] = useState(false);

  useEffect(() => {
    checkApiHealth().then(setHealth).catch(() => setApiError(true));
  }, []);

  const visibleGames = useMemo(() => games.filter((item) =>
    (platform === "Todas" || item.platform === platform) &&
    item.name.toLowerCase().includes(search.toLowerCase())
  ), [platform, search]);

  const visibleAccessories = useMemo(() => accessories.filter((item) =>
    (category === "Todos" || item.category === category) &&
    item.name.toLowerCase().includes(search.toLowerCase())
  ), [category, search]);

  function addToCart(product: Product) {
    setCart((current) => [...current, product]);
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
        <button className="cart-button" onClick={() => setCartOpen(true)} aria-label="Abrir pedido">
          ♧ <span>Pedido</span><b>{cart.length}</b>
        </button>
      </header>

      <main>
        {view === "Inicio" && <HomeView onNavigate={navigate} onAdd={addToCart} />}
        {view === "Flasheo" && <FlashingView />}
        {view === "Juegos" && <GamesView platform={platform} setPlatform={setPlatform} products={visibleGames} onAdd={addToCart} />}
        {view === "Misceláneos" && <AccessoriesView category={category} setCategory={setCategory} products={visibleAccessories} onAdd={addToCart} />}
      </main>

      <footer className="site-footer">
        <div className="footer-brand"><span className="brand-mark">IX</span><strong>IXVideoGames</strong><small>Tu espacio gamer.</small></div>
        <div><strong>Explora</strong><button onClick={() => navigate("Juegos")}>Videojuegos</button><button onClick={() => navigate("Flasheo")}>Servicios de flasheo</button><button onClick={() => navigate("Misceláneos")}>Accesorios</button></div>
        <div><strong>Atención</strong><span>Coordinamos los detalles de tu pedido contigo.</span><span className="api-state"><i className={health ? "online" : apiError ? "offline" : ""} />{health ? "Servicio conectado" : apiError ? "Servicio temporalmente no disponible" : "Verificando servicio"}</span></div>
        <p className="copyright">© {new Date().getFullYear()} IXVideoGames · Todos los derechos reservados.</p>
      </footer>

      {cartOpen && <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
        <aside className="cart-drawer" onClick={(event) => event.stopPropagation()}>
          <div className="drawer-heading"><div><span className="eyebrow">TU SELECCIÓN</span><h2>Mi pedido <small>({cart.length})</small></h2></div><button className="icon-button" onClick={() => setCartOpen(false)}>×</button></div>
          {cart.length === 0 ? <div className="empty-cart"><span>◇</span><h3>Tu pedido está vacío</h3><p>Explora el catálogo y agrega los artículos que te interesen.</p><button className="button primary" onClick={() => { setCartOpen(false); navigate("Juegos"); }}>Explorar juegos</button></div> :
            <><div className="cart-items">{cart.map((item, index) => <div className="cart-item" key={index}><img src={item.image} alt="" /><div><strong>{item.name}</strong><small>{item.platform ?? item.category}</small><span>{item.price}</span></div><button onClick={() => setCart((current) => current.filter((_, i) => i !== index))} aria-label="Quitar artículo">×</button></div>)}</div><div className="drawer-note">La selección se enviará como solicitud de pedido. Confirmaremos disponibilidad y detalles contigo.</div><button className="button primary full" onClick={() => alert("El envío de pedidos se habilitará cuando integremos el flujo de confirmación con el backend.")}>Continuar con el pedido <span>→</span></button></>}
        </aside>
      </div>}
    </div>
  );
}

function HomeView({ onNavigate, onAdd }: { onNavigate: (view: View) => void; onAdd: (product: Product) => void }) {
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
    <section className="section-block"><SectionHeading eyebrow="SELECCIÓN IXV" title="Explora el catálogo" text="Una selección para encontrar tu próxima aventura." action="Ver todos los juegos" onAction={() => onNavigate("Juegos")} /><div className="product-grid home-products">{games.slice(0, 3).map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}</div></section>
    <section className="service-strip"><div className="service-strip-icon">⚙</div><div><span className="eyebrow">¿NECESITAS AYUDA CON TU CONSOLA?</span><h2>Conoce nuestros servicios de flasheo</h2><p>Consulta las opciones disponibles y verifica la compatibilidad de tu equipo.</p></div><button className="button secondary" onClick={() => onNavigate("Flasheo")}>Ver servicios <span>→</span></button></section>
  </div>;
}

function FlasingCard({ item }: { item: typeof services[number] }) {
  return <article className="service-card"><div className="service-card-top"><span className="console-icon">{item.icon}</span><span className="service-tag">SERVICIO</span></div><div className="console-visual"><img src={item.image} alt={item.name + " con mando"} loading="lazy" /></div><h3>Servicio para {item.name}</h3><p>{item.detail}</p><button className="button secondary full" onClick={() => alert("La solicitud de servicio se habilitará en la siguiente etapa.")}>Consultar servicio <span>→</span></button></article>;
}

function FlashingView() {
  return <div className="content-wrap page-view"><PageIntro eyebrow="SERVICIOS PARA CONSOLAS" title={<>Flasheo y configuración<br /><em>a tu medida.</em></>} text="Conoce los servicios disponibles para tu consola. La compatibilidad y los detalles se revisan antes de coordinar." badge="ATENCIÓN PERSONALIZADA" /><div className="service-grid">{services.map((item) => <FlasingCard key={item.short} item={item} />)}</div><div className="notice-panel"><span>i</span><div><strong>Importante</strong><p>El servicio depende del modelo, versión y estado de tu consola. Primero confirmaremos contigo si es compatible.</p></div></div></div>;
}

function GamesView({ platform, setPlatform, products, onAdd }: { platform: string; setPlatform: (value: string) => void; products: Product[]; onAdd: (product: Product) => void }) {
  return <div className="content-wrap page-view"><PageIntro eyebrow="CATÁLOGO DIGITAL" title={<>Encuentra tu próxima<br /><em>aventura.</em></>} text="Explora los videojuegos disponibles, revisa su tamaño y prepara tu pedido." badge="CATÁLOGO DE JUEGOS" /><div className="catalog-toolbar"><div className="filter-group"><span>Plataforma</span>{["Todas", "PS3", "Xbox 360", "PS4"].map((item) => <button key={item} className={platform === item ? "filter-chip selected" : "filter-chip"} onClick={() => setPlatform(item)}>{item}</button>)}</div><span className="result-count">{products.length} resultados</span></div><div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}</div><div className="catalog-note"><span>ⓘ</span> Los precios y la disponibilidad se confirmarán al coordinar tu pedido. El peso mostrado es referencial.</div></div>;
}

function AccessoriesView({ category, setCategory, products, onAdd }: { category: string; setCategory: (value: string) => void; products: Product[]; onAdd: (product: Product) => void }) {
  return <div className="content-wrap page-view"><PageIntro eyebrow="ACCESORIOS Y ARTÍCULOS" title={<>Completa tu espacio<br /><em>de juego.</em></>} text="Encuentra mandos, audio, almacenamiento y otros artículos para tus consolas." badge="MISCELÁNEOS" /><div className="catalog-toolbar"><div className="filter-group"><span>Categorías</span>{["Todos", "Mandos", "Audífonos", "Almacenamiento"].map((item) => <button key={item} className={category === item ? "filter-chip selected" : "filter-chip"} onClick={() => setCategory(item)}>{item}</button>)}</div><span className="result-count">{products.length} artículos</span></div><div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} onAdd={onAdd} />)}</div></div>;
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
  return <article className="product-card"><div className="product-image"><img src={product.image} alt={product.name} loading="lazy" /><span className="product-category">{product.platform ?? product.category}</span></div><div className="product-info"><span className="product-kicker">{product.description}</span><h3>{product.name}</h3><div className="product-meta">{product.size && <span>▱ {product.size}</span>}<span>◈ {product.platform ?? product.category}</span></div><div className="product-bottom"><strong>{product.price}</strong><button onClick={() => onAdd(product)} aria-label={"Agregar " + product.name}>＋</button></div></div></article>;
}

export default App;
