import { useEffect, useState, type FormEvent } from "react";
import { getGames, getProducts, type ApiGame, type ApiProduct } from "./services/api";

const API_URL=(import.meta.env.VITE_API_URL??"http://localhost:4000").replace(/\/$/,"");
type User={id:string;nombre:string;email:string;rol:string};
type Stats={games:number;products:number;pendingOrders:number;users:number};
type AdminRow=Record<string,unknown>;

async function adminRequest<T>(path:string,options:RequestInit={}):Promise<T>{
 const response=await fetch(API_URL+path,{...options,credentials:"include",headers:{"Content-Type":"application/json",...(options.headers??{})}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok) throw new Error(data.message??"No se pudo completar la operación.");
 return data as T;
}

export default function AdminApp(){
 const [user,setUser]=useState<User|null>(null);
 const [checking,setChecking]=useState(true);
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [error,setError]=useState("");
 const [busy,setBusy]=useState(false);
 const [section,setSection]=useState<"Resumen"|"Juegos"|"Artículos"|"Categorías"|"Complementos"|"Tarifas"|"Pedidos"|"Usuarios"|"Servicios">("Resumen");
 const [stats,setStats]=useState<Stats|null>(null);
 const [games,setGames]=useState<ApiGame[]>([]);
 const [products,setProducts]=useState<ApiProduct[]>([]);
 const [records,setRecords]=useState<AdminRow[]>([]);
 const [categoryOptions,setCategoryOptions]=useState<{id:number;nombre:string;tipo:string}[]>([]);
 const [notice,setNotice]=useState("");
 const [gameForm,setGameForm]=useState({nombre:"",plataforma:"PS4",precio_base:"5",peso_base_mb:"",portada_url:"",desarrollador:"",title_id:""});
 const [productForm,setProductForm]=useState({nombre:"",precio:"",stock:"",imagen_url:"",descripcion:""});
 const [editingGame,setEditingGame]=useState<ApiGame|null>(null);
 const [editingProduct,setEditingProduct]=useState<ApiProduct|null>(null);
 const [gameEditForm,setGameEditForm]=useState({nombre:"",descripcion:"",desarrollador:"",publisher:"",anio_lanzamiento:"",categoria_id:"",plataforma:"PS4",edicion:"",title_id:"",peso_base_mb:"",precio_base:"",portada_url:""});
 const [productEditForm,setProductEditForm]=useState({nombre:"",descripcion:"",precio:"",stock:"",imagen_url:"",categoria_id:""});

 async function refresh(){
  const [summary,gameRows,productRows]=await Promise.all([adminRequest<Stats>("/api/admin/dashboard"),getGames(),getProducts()]);
  setStats(summary);setGames(gameRows);setProducts(productRows);
 }
 useEffect(()=>{adminRequest<{user:User}>("/api/auth/me").then(({user:u})=>setUser(u)).catch(()=>setUser(null)).finally(()=>setChecking(false));},[]);
 useEffect(()=>{if(user){refresh().catch(e=>setError(e.message));adminRequest<{data:{id:number;nombre:string;tipo:string}[]}>("/api/admin/categories").then(r=>setCategoryOptions(r.data)).catch(()=>{});}},[user]);
 useEffect(()=>{if(!user||["Resumen","Juegos","Artículos"].includes(section))return;const endpoint:Record<string,string>={"Categorías":"/api/admin/categories","Complementos":"/api/admin/contents","Tarifas":"/api/admin/tariffs","Pedidos":"/api/admin/orders","Usuarios":"/api/admin/users","Servicios":"/api/admin/services"};adminRequest<{data:AdminRow[]}>(endpoint[section]).then(r=>setRecords(r.data)).catch(e=>setError(e.message));},[user,section]);
 async function handleLogin(event:FormEvent){
  event.preventDefault();setBusy(true);setError("");
  try{const result=await adminRequest<{user:User}>("/api/auth/login",{method:"POST",body:JSON.stringify({email,password})});setUser(result.user);setPassword("");}
  catch(e){setError(e instanceof Error?e.message:"No se pudo iniciar sesión.");}
  finally{setBusy(false);}
 }
 async function logout(){await adminRequest("/api/auth/logout",{method:"POST"}).catch(()=>{});setUser(null);setStats(null);}
 async function addGame(event:FormEvent){
  event.preventDefault();setError("");setNotice("");
  try{
   await adminRequest("/api/admin/games",{method:"POST",body:JSON.stringify({nombre:gameForm.nombre,plataforma:gameForm.plataforma,precio_base:Number(gameForm.precio_base),peso_base_mb:gameForm.peso_base_mb?Number(gameForm.peso_base_mb):null,portada_url:gameForm.portada_url||null,desarrollador:gameForm.desarrollador||null,title_id:gameForm.title_id||null})});
   setGameForm({nombre:"",plataforma:"PS4",precio_base:"5",peso_base_mb:"",portada_url:"",desarrollador:"",title_id:""});setNotice("Videojuego registrado correctamente.");await refresh();
  }catch(e){setError(e instanceof Error?e.message:"No se pudo registrar el juego.");}
 }
 async function addProduct(event:FormEvent){
  event.preventDefault();setError("");setNotice("");
  try{
   await adminRequest("/api/admin/products",{method:"POST",body:JSON.stringify({nombre:productForm.nombre,precio:Number(productForm.precio),stock:productForm.stock===""?null:Number(productForm.stock),imagen_url:productForm.imagen_url||null,descripcion:productForm.descripcion||null})});
   setProductForm({nombre:"",precio:"",stock:"",imagen_url:"",descripcion:""});setNotice("Artículo registrado correctamente.");await refresh();
  }catch(e){setError(e instanceof Error?e.message:"No se pudo registrar el artículo.");}
 }
 async function editGame(game:ApiGame){
  setEditingGame(game);
  setGameEditForm({nombre:game.nombre??"",descripcion:game.descripcion??"",desarrollador:game.desarrollador??"",publisher:game.publisher??"",anio_lanzamiento:game.anio_lanzamiento?.toString()??"",categoria_id:game.categoria_id?.toString()??"",plataforma:game.plataforma??"PS4",edicion:game.edicion??"",title_id:game.title_id??"",peso_base_mb:game.peso_base_mb?.toString()??"",precio_base:String(game.precio_base??""),portada_url:game.portada_url??""});
 }
 async function saveGameEdit(event:FormEvent){
  event.preventDefault();if(!editingGame)return;
  try{await adminRequest("/api/admin/games/"+editingGame.version_id,{method:"PATCH",body:JSON.stringify({nombre:gameEditForm.nombre,descripcion:gameEditForm.descripcion||null,desarrollador:gameEditForm.desarrollador||null,publisher:gameEditForm.publisher||null,anio_lanzamiento:gameEditForm.anio_lanzamiento?Number(gameEditForm.anio_lanzamiento):null,categoria_id:gameEditForm.categoria_id?Number(gameEditForm.categoria_id):null,plataforma:gameEditForm.plataforma,edicion:gameEditForm.edicion||null,title_id:gameEditForm.title_id||null,peso_base_mb:gameEditForm.peso_base_mb?Number(gameEditForm.peso_base_mb):null,precio_base:Number(gameEditForm.precio_base),portada_url:gameEditForm.portada_url||null})});setEditingGame(null);setNotice("Videojuego actualizado.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"No se pudo actualizar.");}
 }
 async function editProduct(product:ApiProduct){
  setEditingProduct(product);
  setProductEditForm({nombre:product.nombre??"",descripcion:product.descripcion??"",precio:String(product.precio??""),stock:product.stock?.toString()??"",imagen_url:product.imagen_url??"",categoria_id:product.categoria_id?.toString()??""});
 }
 async function saveProductEdit(event:FormEvent){
  event.preventDefault();if(!editingProduct)return;
  try{await adminRequest("/api/admin/products/"+editingProduct.id,{method:"PATCH",body:JSON.stringify({nombre:productEditForm.nombre,descripcion:productEditForm.descripcion||null,precio:Number(productEditForm.precio),stock:productEditForm.stock.trim()?Number(productEditForm.stock):null,imagen_url:productEditForm.imagen_url||null,categoria_id:productEditForm.categoria_id?Number(productEditForm.categoria_id):null})});setEditingProduct(null);setNotice("Artículo actualizado.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"No se pudo actualizar.");}
 }
 async function deactivate(path:string,label:string){
  if(!window.confirm("¿Desactivar este registro? No se borrará del historial."))return;
  try{await adminRequest(path,{method:"DELETE"});setNotice(label+" desactivado.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"No se pudo desactivar.");}
 }

 if(checking)return <div className="admin-loading">Verificando sesión…</div>;
 if(!user)return <main className="admin-login-shell"><form className="admin-login-card" onSubmit={handleLogin}>
  <div className="brand-mark">IX</div><span className="eyebrow">IXVIDEOGAMES · CONTROL INTERNO</span><h1>Acceso administrativo</h1><p>Ingresa con una cuenta autorizada para gestionar el catálogo y la operación.</p>
  <label>Correo electrónico<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@tudominio.com"/></label>
  <label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Tu contraseña"/></label>
  {error&&<div className="admin-alert">{error}</div>}<button className="button primary full" disabled={busy}>{busy?"Ingresando…":"Iniciar sesión"} <span>→</span></button>
  <a href="/" className="admin-back">← Volver a la tienda</a>
 </form></main>;

 return <div className="admin-shell">
  <aside className="admin-sidebar"><a className="admin-brand" href="/"><span className="brand-mark">IX</span><span>IX<span>VideoGames</span><small>ADMIN CONSOLE</small></span></a>
   <div className="admin-nav-label">GESTIÓN</div>{(["Resumen","Juegos","Artículos","Categorías","Complementos","Tarifas","Pedidos","Usuarios","Servicios"] as const).map(item=><button key={item} onClick={()=>{setSection(item);setError("");setNotice("");}} className={section===item?"admin-nav active":"admin-nav"}>{item==="Resumen"?"▦":item==="Juegos"?"▣":item==="Pedidos"?"▤":"◇"} {item}</button>)}
   <div className="admin-sidebar-bottom"><span>{user.nombre}</span><small>{user.email}</small><button onClick={logout}>Cerrar sesión ↗</button><a href="/">← Ir a la tienda</a></div>
  </aside>
  <main className="admin-main"><header className="admin-topbar"><div><span className="eyebrow">PANEL DE CONTROL</span><h1>{section}</h1></div><span className="admin-role">{user.rol}</span></header>
   {error&&<div className="admin-alert">{error}</div>}{notice&&<div className="admin-notice">{notice}</div>}
   {section==="Resumen"&&<><p className="admin-intro">Estado general de IXVideoGames. Los cambios del catálogo se guardan directamente en PostgreSQL.</p><div className="admin-stat-grid">{[["Versiones de juegos",stats?.games??"—"],["Artículos activos",stats?.products??"—"],["Pedidos por atender",stats?.pendingOrders??"—"],["Usuarios activos",stats?.users??"—"]].map(([label,value])=><article className="admin-stat" key={label}><span>{label}</span><strong>{value}</strong></article>)}</div><section className="admin-panel"><h2>Acciones rápidas</h2><div className="admin-quick-actions"><button onClick={()=>setSection("Juegos")}>＋ Gestionar videojuegos</button><button onClick={()=>setSection("Artículos")}>＋ Gestionar artículos</button></div></section></>}
   {section==="Juegos"&&<><section className="admin-panel"><h2>Registrar versión de videojuego</h2><form className="admin-form-grid" onSubmit={addGame}><label>Nombre<input required value={gameForm.nombre} onChange={e=>setGameForm({...gameForm,nombre:e.target.value})}/></label><label>Plataforma<select value={gameForm.plataforma} onChange={e=>setGameForm({...gameForm,plataforma:e.target.value})}><option>PS4</option><option>PS3</option><option value="XBOX360">Xbox 360</option></select></label><label>Precio (S/)<input required type="number" min="0" step=".5" value={gameForm.precio_base} onChange={e=>setGameForm({...gameForm,precio_base:e.target.value})}/></label><label>Peso (MB)<input type="number" min="1" value={gameForm.peso_base_mb} onChange={e=>setGameForm({...gameForm,peso_base_mb:e.target.value})}/></label><label>Desarrollador<input value={gameForm.desarrollador} onChange={e=>setGameForm({...gameForm,desarrollador:e.target.value})}/></label><label>Title ID / CUSA<input value={gameForm.title_id} onChange={e=>setGameForm({...gameForm,title_id:e.target.value})}/></label><label className="wide">URL de portada<input type="url" value={gameForm.portada_url} onChange={e=>setGameForm({...gameForm,portada_url:e.target.value})}/></label><button className="button primary">Guardar videojuego</button></form></section><section className="admin-panel"><h2>Catálogo de videojuegos <small>{games.length} registros visibles</small></h2><div className="admin-table-wrap"><table><thead><tr><th>Portada</th><th>Juego</th><th>Plataforma</th><th>Peso</th><th>Precio</th><th>Acciones</th></tr></thead><tbody>{games.map(g=><tr key={g.version_id}><td>{g.portada_url?<img className="admin-cover-thumb" src={g.portada_url} alt={"Portada de "+g.nombre}/>:<span className="admin-no-cover">Sin portada</span>}</td><td>{g.nombre}</td><td>{g.plataforma}</td><td>{g.peso_base_mb?Math.round(g.peso_base_mb/1024)+" GB":"Pendiente"}</td><td>S/ {Number(g.precio_base).toFixed(2)}</td><td><button onClick={()=>editGame(g)}>Editar</button><button className="danger" onClick={()=>deactivate("/api/admin/games/"+g.version_id,"Videojuego")}>Desactivar</button></td></tr>)}</tbody></table></div></section></>}
   {section==="Artículos"&&<><section className="admin-panel"><h2>Registrar artículo</h2><form className="admin-form-grid" onSubmit={addProduct}><label>Nombre<input required value={productForm.nombre} onChange={e=>setProductForm({...productForm,nombre:e.target.value})}/></label><label>Precio (S/)<input required type="number" min="0" step=".5" value={productForm.precio} onChange={e=>setProductForm({...productForm,precio:e.target.value})}/></label><label>Stock<input type="number" min="0" value={productForm.stock} onChange={e=>setProductForm({...productForm,stock:e.target.value})}/></label><label>URL de imagen<input type="url" value={productForm.imagen_url} onChange={e=>setProductForm({...productForm,imagen_url:e.target.value})}/></label><label className="wide">Descripción<input value={productForm.descripcion} onChange={e=>setProductForm({...productForm,descripcion:e.target.value})}/></label><button className="button primary">Guardar artículo</button></form></section><section className="admin-panel"><h2>Artículos registrados <small>{products.length} registros visibles</small></h2><div className="admin-table-wrap"><table><thead><tr><th>Imagen</th><th>Artículo</th><th>Categoría</th><th>Stock</th><th>Precio</th><th>Acciones</th></tr></thead><tbody>{products.map(p=><tr key={p.id}><td>{p.imagen_url?<img className="admin-cover-thumb product-thumb" src={p.imagen_url} alt={"Imagen de "+p.nombre}/>:<span className="admin-no-cover">Sin imagen</span>}</td><td>{p.nombre}</td><td>{p.categoria??"Sin categoría"}</td><td>{p.stock??"No controlado"}</td><td>S/ {Number(p.precio).toFixed(2)}</td><td><button onClick={()=>editProduct(p)}>Editar</button><button className="danger" onClick={()=>deactivate("/api/admin/products/"+p.id,"Artículo")}>Desactivar</button></td></tr>)}</tbody></table></div></section></>}

  {section==="Pedidos"&&<section className="admin-panel order-management">
   <div className="admin-section-head"><h2>Pedidos recibidos <small>{records.length} registros</small></h2><button onClick={()=>adminRequest<{data:AdminRow[]}>("/api/admin/orders").then(r=>setRecords(r.data)).catch(e=>setError(e.message))}>↻ Actualizar</button></div>
   {records.length===0?<p className="admin-intro">Todavía no hay pedidos registrados.</p>:<div className="admin-order-list">{records.map(row=><AdminOrderCard key={String(row.id)} row={row} onStatusChange={async(estado)=>{try{await adminRequest("/api/admin/orders/"+row.id,{method:"PATCH",body:JSON.stringify({estado})});const r=await adminRequest<{data:AdminRow[]}>("/api/admin/orders");setRecords(r.data);setNotice("Estado del pedido actualizado.");}catch(e){setError(e instanceof Error?e.message:"No se pudo actualizar el pedido.");}}}/>)}</div>}
  </section>}
  {![ "Resumen","Juegos","Artículos","Pedidos"].includes(section)&&<section className="admin-panel">
   <div className="admin-section-head"><h2>{section} <small>{records.length} registros</small></h2>
   {section==="Servicios"&&<button onClick={async()=>{const nombre=prompt("Nombre del servicio");if(!nombre)return;const plataforma=prompt("Plataforma: PS3, PS4 o XBOX360","XBOX360");if(!plataforma||!["PS3","PS4","XBOX360"].includes(plataforma))return;const descripcion=prompt("Descripción del servicio","Servicio sujeto a revisión de compatibilidad.");if(descripcion===null)return;try{await adminRequest("/api/admin/services",{method:"POST",body:JSON.stringify({nombre,plataforma,descripcion,modalidad:"cotizacion",precio:null})});const r=await adminRequest<{data:AdminRow[]}>("/api/admin/services");setRecords(r.data);setNotice("Servicio creado.");}catch(e){setError(e instanceof Error?e.message:"No se pudo crear el servicio.");}}}>＋ Nuevo servicio</button>}
   </div>
   <div className="admin-table-wrap"><table><thead><tr>{(records[0]?Object.keys(records[0]):["Información"]).map(k=><th key={k}>{k.replaceAll("_"," ")}</th>)}<th>Acciones</th></tr></thead><tbody>
   {records.map((row,index)=><tr key={String(row.id??index)}>{Object.entries(row).map(([key,value])=><td key={key}>{value===null?"—":typeof value==="object"?JSON.stringify(value):String(value)}</td>)}<td>
    {section==="Servicios"&&<><button onClick={async()=>{const nombre=prompt("Nombre del servicio",String(row.nombre??""));if(!nombre)return;const plataforma=prompt("Plataforma: PS3, PS4 o XBOX360",String(row.plataforma??"XBOX360"));if(!plataforma||!["PS3","PS4","XBOX360"].includes(plataforma))return;const descripcion=prompt("Descripción",String(row.descripcion??""));if(descripcion===null)return;const modalidad=prompt("Modalidad: cotizacion o precio_fijo",String(row.modalidad??"cotizacion"));if(!modalidad||!["cotizacion","precio_fijo"].includes(modalidad))return;const precio=modalidad==="precio_fijo"?Number(prompt("Precio en soles",String(row.precio??"0"))):null;if(modalidad==="precio_fijo"&&(precio===null||!Number.isFinite(precio)||precio<0))return;try{await adminRequest("/api/admin/services/"+row.id,{method:"PATCH",body:JSON.stringify({nombre,plataforma,descripcion,modalidad,precio})});const r=await adminRequest<{data:AdminRow[]}>("/api/admin/services");setRecords(r.data);setNotice("Servicio actualizado.");}catch(e){setError(e instanceof Error?e.message:"No se pudo actualizar.");}}}>Editar</button><button className="danger" onClick={async()=>{if(!confirm("¿Desactivar este servicio?"))return;try{await adminRequest("/api/admin/services/"+row.id,{method:"DELETE"});const r=await adminRequest<{data:AdminRow[]}>("/api/admin/services");setRecords(r.data);setNotice("Servicio desactivado.");}catch(e){setError(e instanceof Error?e.message:"No se pudo desactivar.");}}}>Desactivar</button></>}
   </td></tr>)}</tbody></table></div>
   {records.length===0&&<p className="admin-intro">No hay registros para mostrar.</p>}
  </section>}
  {editingGame&&<div className="admin-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setEditingGame(null);}}><section className="admin-edit-modal"><header><div><span className="eyebrow">CATÁLOGO · EDICIÓN COMPLETA</span><h2>Editar videojuego</h2></div><button type="button" onClick={()=>setEditingGame(null)}>✕</button></header><form className="admin-form-grid" onSubmit={saveGameEdit}>
   <label>Nombre<input required value={gameEditForm.nombre} onChange={e=>setGameEditForm({...gameEditForm,nombre:e.target.value})}/></label><label>Plataforma<select value={gameEditForm.plataforma} onChange={e=>setGameEditForm({...gameEditForm,plataforma:e.target.value})}><option>PS3</option><option>PS4</option><option value="XBOX360">Xbox 360</option></select></label>
   <label>Desarrollador<input value={gameEditForm.desarrollador} onChange={e=>setGameEditForm({...gameEditForm,desarrollador:e.target.value})}/></label><label>Publisher / Editora<input value={gameEditForm.publisher} onChange={e=>setGameEditForm({...gameEditForm,publisher:e.target.value})}/></label><label>Año<input type="number" min="1970" max="2100" value={gameEditForm.anio_lanzamiento} onChange={e=>setGameEditForm({...gameEditForm,anio_lanzamiento:e.target.value})}/></label>
   <label>Categoría<select value={gameEditForm.categoria_id} onChange={e=>setGameEditForm({...gameEditForm,categoria_id:e.target.value})}><option value="">Sin categoría</option>{categoryOptions.filter(x=>x.tipo==="juego"||x.tipo==="ambos").map(x=><option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label><label>Edición<input value={gameEditForm.edicion} onChange={e=>setGameEditForm({...gameEditForm,edicion:e.target.value})}/></label>
   <label>Title ID / CUSA<input value={gameEditForm.title_id} onChange={e=>setGameEditForm({...gameEditForm,title_id:e.target.value})}/></label><label>Peso base (MB)<input type="number" min="1" value={gameEditForm.peso_base_mb} onChange={e=>setGameEditForm({...gameEditForm,peso_base_mb:e.target.value})}/></label>
   <label>Precio (S/)<input required type="number" min="0" step=".5" value={gameEditForm.precio_base} onChange={e=>setGameEditForm({...gameEditForm,precio_base:e.target.value})}/></label>
   <label className="wide">Descripción<textarea rows={3} value={gameEditForm.descripcion} onChange={e=>setGameEditForm({...gameEditForm,descripcion:e.target.value})}/></label>
   <label className="wide">URL de portada<input type="url" value={gameEditForm.portada_url} onChange={e=>setGameEditForm({...gameEditForm,portada_url:e.target.value})}/></label>
   <div className="admin-cover-preview">{gameEditForm.portada_url?<img src={gameEditForm.portada_url} alt="Vista previa de portada"/>:<span>Sin portada asignada</span>}</div>
   <footer className="admin-modal-actions"><button type="button" onClick={()=>setEditingGame(null)}>Cancelar</button><button className="button primary">Guardar cambios</button></footer>
  </form></section></div>}
  {editingProduct&&<div className="admin-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setEditingProduct(null);}}><section className="admin-edit-modal"><header><div><span className="eyebrow">CATÁLOGO · ARTÍCULOS</span><h2>Editar artículo</h2></div><button type="button" onClick={()=>setEditingProduct(null)}>✕</button></header><form className="admin-form-grid" onSubmit={saveProductEdit}>
   <label>Nombre<input required value={productEditForm.nombre} onChange={e=>setProductEditForm({...productEditForm,nombre:e.target.value})}/></label><label>Precio (S/)<input required type="number" min="0" step=".5" value={productEditForm.precio} onChange={e=>setProductEditForm({...productEditForm,precio:e.target.value})}/></label>
   <label>Stock<input type="number" min="0" value={productEditForm.stock} onChange={e=>setProductEditForm({...productEditForm,stock:e.target.value})}/></label><label>Categoría<select value={productEditForm.categoria_id} onChange={e=>setProductEditForm({...productEditForm,categoria_id:e.target.value})}><option value="">Sin categoría</option>{categoryOptions.filter(x=>x.tipo==="producto"||x.tipo==="ambos").map(x=><option key={x.id} value={x.id}>{x.nombre}</option>)}</select></label>
   <label className="wide">Descripción<textarea rows={3} value={productEditForm.descripcion} onChange={e=>setProductEditForm({...productEditForm,descripcion:e.target.value})}/></label><label className="wide">URL de imagen<input type="url" value={productEditForm.imagen_url} onChange={e=>setProductEditForm({...productEditForm,imagen_url:e.target.value})}/></label>
   <div className="admin-cover-preview">{productEditForm.imagen_url?<img src={productEditForm.imagen_url} alt="Vista previa de imagen"/>:<span>Sin imagen asignada</span>}</div>
   <footer className="admin-modal-actions"><button type="button" onClick={()=>setEditingProduct(null)}>Cancelar</button><button className="button primary">Guardar cambios</button></footer>
  </form></section></div>}
  </main>
 </div>;
}


function asOrderLines(value:unknown):Record<string,unknown>[] { return Array.isArray(value)?value as Record<string,unknown>[]:[]; }
function money(value:unknown):string { const amount=Number(value??0);return Number.isFinite(amount)?"S/ "+amount.toFixed(2):"Por cotizar"; }
function AdminOrderCard({row,onStatusChange}:{row:AdminRow;onStatusChange:(status:string)=>Promise<void>}){
 const rawPhone=String(row.telefono_cliente??"").replace(/\D/g,"");
 const phone=rawPhone.length===9?"51"+rawPhone:rawPhone;
 const status=String(row.estado??"pendiente");
 const games=asOrderLines(row.juegos),products=asOrderLines(row.productos),services=asOrderLines(row.servicios);
 const statusOptions=["pendiente","contactado","confirmado","en_proceso","completado","cancelado"];
 return <article className="admin-order-card">
  <header><div><span className="eyebrow">PEDIDO · {String(row.codigo??"")}</span><h3>{String(row.nombre_cliente??"Cliente")}</h3><small>{row.created_at?new Date(String(row.created_at)).toLocaleString("es-PE"):"Fecha no disponible"}</small></div><span className={"order-status status-"+status}>{status.replaceAll("_"," ")}</span></header>
  <div className="admin-order-contact"><span>☎ {String(row.telefono_cliente??"—")}</span><span>✉ {String(row.email_cliente??"Sin correo")}</span>{phone&&<a href={"https://wa.me/"+phone} target="_blank" rel="noreferrer">Abrir WhatsApp ↗</a>}</div>
  <div className="admin-order-lines">
   {games.map((line,i)=><div key={"g"+i}><span>Juego · {String(line.nombre)} ({String(line.plataforma??"")}) × {String(line.cantidad??1)}</span><strong>{money(Number(line.precio??0)*Number(line.cantidad??1))}</strong>{Number(line.peso_mb??0)===0&&<small>Peso pendiente de verificación</small>}</div>)}
   {products.map((line,i)=><div key={"p"+i}><span>Artículo · {String(line.nombre)} × {String(line.cantidad??1)}</span><strong>{money(Number(line.precio??0)*Number(line.cantidad??1))}</strong></div>)}
   {services.map((line,i)=><div key={"s"+i}><span>Servicio · {String(line.nombre)} ({String(line.plataforma??"")})</span><strong>{line.modalidad==="cotizacion"?"Por cotizar":money(line.precio)}</strong><small>{[line.modelo,line.version,line.modificacion,line.descripcion].filter(Boolean).join(" · ")}</small></div>)}
  </div>
  <div className="admin-order-footer"><div><small>Espacio declarado: {row.espacio_libre_mb?(Number(row.espacio_libre_mb)/1024).toFixed(1)+" GB":"No aplica / no declarado"}</small><strong>Total actual: {money(row.total)}</strong></div><label>Estado<select value={status} onChange={e=>void onStatusChange(e.target.value)}>{statusOptions.map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></label></div>
  {Boolean(row.notas_cliente)&&<p className="admin-order-note"><strong>Notas del cliente:</strong> {String(row.notas_cliente)}</p>}
  {Boolean(row.notas_admin)&&<p className="admin-order-note"><strong>Nota interna:</strong> {String(row.notas_admin)}</p>}
 </article>;
}
