import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { FluentProvider, webLightTheme, Button, Card, Input, Text, Badge, Spinner, Dialog, DialogSurface, DialogBody, DialogTitle, DialogContent, DialogActions, SearchBox, Select, Table, TableHeader, TableRow, TableHeaderCell, TableBody, TableCell } from '@fluentui/react-components';
import { Add24Regular, Cart24Regular, Delete24Regular, Person24Regular, Search24Regular } from '@fluentui/react-icons';
import { api } from './api';
import type { CartItem, Order, Product, User } from './types';
import './App.css';

function money(value: number) { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(value); }

function useAuthState() {
  const [user, setUser] = useState<User | null>(() => { try { return JSON.parse(localStorage.getItem('shop_user') || 'null'); } catch { return null; } });
  useEffect(() => {
    if (!localStorage.getItem('shop_token')) return;
    let active = true;
    api.me().then(({ user: current }) => {
      if (active) {
        localStorage.setItem('shop_user', JSON.stringify(current));
        setUser(current);
      }
    }).catch(() => {
      if (active) {
        localStorage.removeItem('shop_token');
        localStorage.removeItem('shop_user');
        setUser(null);
      }
    });
    return () => { active = false; };
  }, []);
  function save(result: { token: string; user: User }) { localStorage.setItem('shop_token', result.token); localStorage.setItem('shop_user', JSON.stringify(result.user)); setUser(result.user); }
  function logout() { localStorage.removeItem('shop_token'); localStorage.removeItem('shop_user'); setUser(null); }
  return { user, save, logout };
}

const AuthContext = createContext<ReturnType<typeof useAuthState> | null>(null);
type ToastTone = 'success' | 'error';
type ToastNotice = { id: number; message: string; tone: ToastTone };
const ToastContext = createContext<((message: string, tone?: ToastTone) => void) | null>(null);

function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used within AuthContext.');
  return auth;
}

function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast must be used within ToastContext.');
  return notify;
}

export default function App() {
  const auth = useAuthState();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const toastSequence = useRef(0);
  const notify = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = ++toastSequence.current;
    setToasts(current => [...current, { id, message, tone }]);
    window.setTimeout(() => setToasts(current => current.filter(toast => toast.id !== id)), 3500);
  }, []);
  const refreshCart = useCallback(async () => {
    if (!auth.user) return;
    try { setCart((await api.cart()).cart); }
    catch (error) {
      setCart([]);
      notify(error instanceof Error ? error.message : 'Unable to load your cart.', 'error');
    }
  }, [auth.user, notify]);
  useEffect(() => { void refreshCart(); }, [refreshCart]);
  return <AuthContext.Provider value={auth}><ToastContext.Provider value={notify}><FluentProvider theme={webLightTheme}><BrowserRouter><Header cartCount={auth.user ? cart.reduce((n, i) => n + i.quantity, 0) : 0} /><main><Routes>
    <Route path="/" element={<Catalog onCartChange={refreshCart} />} />
    <Route path="/product/:id" element={<ProductDetail onCartChange={refreshCart} />} />
    <Route path="/cart" element={<Cart auth={auth} cart={cart} setCart={setCart} />} />
    <Route path="/checkout" element={auth.user ? <Checkout onCartChange={refreshCart} /> : <Navigate to="/login" />} />
    <Route path="/orders" element={auth.user ? <Orders /> : <Navigate to="/login" />} />
    <Route path="/login" element={<AuthPage mode="login" />} />
    <Route path="/register" element={<AuthPage mode="register" />} />
    <Route path="/profile" element={auth.user ? <Profile /> : <Navigate to="/login" />} />
    <Route path="/admin" element={auth.user?.role === 'admin' ? <Admin /> : <Navigate to="/" />} />
  </Routes></main><Footer /></BrowserRouter><div className="toast-region" aria-live="polite">{toasts.map(toast => <div className={`toast-message ${toast.tone}`} key={toast.id} role={toast.tone === 'error' ? 'alert' : 'status'}>{toast.message}</div>)}</div></FluentProvider></ToastContext.Provider></AuthContext.Provider>;
}

function Header({ cartCount }: { cartCount: number }) {
  const auth = useAuth();
  return <header className="header"><div className="nav-wrap"><Link className="brand" to="/">Northstar<span>Market</span></Link><nav><Link to="/">Shop</Link>{auth.user && <><Link to="/orders">Orders</Link><Link to="/profile">Account</Link></>}{auth.user?.role === 'admin' && <Link to="/admin">Admin</Link>}</nav><div className="nav-actions"><Link className="icon-link" to="/cart" aria-label="Cart"><Cart24Regular /><Badge appearance="filled" color="brand">{cartCount}</Badge></Link>{auth.user ? <><Link className="user-button" to="/profile"><Person24Regular /> {auth.user.name}</Link><button className="logout-button" onClick={auth.logout}>Sign out</button></> : <><Link to="/login">Sign in</Link><Link className="nav-register" to="/register">Create account</Link></>}</div></div></header>;
}

function Footer() { return <footer><div><strong>Northstar Market</strong><span>Thoughtful goods for everyday life.</span></div><small>© 2026 Northstar Market</small></footer>; }

function ProductCard({ product, onAdd }: { product: Product; onAdd: (product: Product) => void }) {
  return <Card className="product-card"><Link to={`/product/${product._id}`}><img src={product.image} alt={product.name} /><div className="card-body"><span className="category">{product.category}</span><h3>{product.name}</h3><p>{product.description}</p><strong>{money(product.price)}</strong></div></Link><Button icon={<Add24Regular />} appearance="secondary" onClick={() => onAdd(product)} disabled={product.stock === 0}>{product.stock ? 'Add to cart' : 'Out of stock'}</Button></Card>;
}

function Catalog({ onCartChange }: { onCartChange: () => void }) {
  const notify = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [submittedSearch, setSubmittedSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.products().then(({ products: allProducts }) => {
      if (active) setAvailableCategories([...new Set(allProducts.map(product => product.category))].sort());
    }).catch(error => notify(error instanceof Error ? error.message : 'Unable to load product categories.', 'error'));
    return () => { active = false; };
  }, [notify]);
  const load = useCallback(async () => {
    try {
      const query = `?search=${encodeURIComponent(submittedSearch)}&category=${encodeURIComponent(category)}${sort ? `&sort=${sort}` : ''}`;
      setProducts((await api.products(query)).products);
      setError('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to load products.');
    } finally { setLoading(false); }
  }, [category, sort, submittedSearch]);
  useEffect(() => { void load(); }, [load]);
  function selectCategory(value: string) {
    if (value !== category) { setLoading(true); setError(''); setCategory(value); }
  }
  function selectSort(value: string) {
    if (value !== sort) { setLoading(true); setError(''); setSort(value); }
  }
  function submitSearch() {
    if (search !== submittedSearch) { setLoading(true); setError(''); setSubmittedSearch(search); }
  }
  async function add(product: Product) { try { await api.addCart(product._id); await onCartChange(); notify(`${product.name} added to your cart.`); } catch (e: any) { notify(e.message, 'error'); } }
  const categories = ['All', ...availableCategories];
  const featured = products.filter(product => product.featured).slice(0, 4);
  return <><section className="hero"><div><Text size={200}>CURATED ESSENTIALS</Text><h1>Objects worth living with.</h1><p>Considered designs for a calmer, more capable everyday.</p></div></section>{featured.length > 0 && <section className="featured-section"><div className="section-heading"><span className="category">THE NORTHSTAR EDIT</span><h2>Featured pieces</h2></div><div className="product-grid">{featured.map(product => <ProductCard key={product._id} product={product} onAdd={add} />)}</div></section>}<section className="catalog"><div className="category-pills" aria-label="Product categories">{categories.map(item => <button key={item} className={category === item ? 'active' : ''} onClick={() => selectCategory(item)}>{item}</button>)}</div><div className="toolbar"><div className="search-wrap"><Search24Regular /><SearchBox value={search} onChange={(_, d) => setSearch(d.value)} onKeyDown={e => e.key === 'Enter' && submitSearch()} placeholder="Search products" /></div><Select value={category} onChange={(_, d) => selectCategory(d.value)}>{categories.map(item => <option key={item} value={item}>{item}</option>)}</Select><Select value={sort} onChange={(_, d) => selectSort(d.value)}><option value="">Newest</option><option value="name">Name</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></Select></div>{loading ? <div className="state"><Spinner label="Loading products" /></div> : error ? <div className="state error">{error}</div> : products.length ? <div className="product-grid">{products.map(product => <ProductCard key={product._id} product={product} onAdd={add} />)}</div> : <div className="state">No products match your search.</div>}</section></>;
}

function ProductDetail({ onCartChange }: { onCartChange: () => void }) {
  const notify = useToast();
  const { id } = useParams(); const [product, setProduct] = useState<Product | null>(null); const [error, setError] = useState('');
  useEffect(() => { api.product(id!).then(v => setProduct(v.product)).catch(e => setError(e.message)); }, [id]);
  async function add() { if (!product) return; try { await api.addCart(product._id); await onCartChange(); notify('Added to your cart.'); } catch (e: any) { notify(e.message, 'error'); } }
  if (error) return <div className="state error">{error}</div>;
  if (!product) return <div className="state"><Spinner /></div>;
  return <section className="detail"><img src={product.image} alt={product.name} /><div><span className="category">{product.category}</span><h1>{product.name}</h1><strong className="detail-price">{money(product.price)}</strong><p>{product.description}</p><Badge appearance="outline">{product.stock} in stock</Badge><Button appearance="primary" size="large" icon={<Cart24Regular />} onClick={add} disabled={!product.stock}>Add to cart</Button></div></section>;
}

function Cart({ auth, cart, setCart }: { auth: ReturnType<typeof useAuth>; cart: CartItem[]; setCart: (cart: CartItem[]) => void }) {
  const notify = useToast();
  async function update(item: CartItem, quantity: number) { try { setCart((await api.updateCart(item.product._id, quantity)).cart); } catch (e: any) { notify(e.message, 'error'); } }
  async function remove(item: CartItem) { try { setCart((await api.removeCart(item.product._id)).cart); notify(`${item.product.name} removed from your cart.`); } catch (e: any) { notify(e.message, 'error'); } }
  const total = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  if (!auth.user) return <div className="state"><h2>Sign in to view your cart</h2><Link to="/login"><Button appearance="primary">Sign in</Button></Link></div>;
  if (!cart.length) return <div className="state"><h2>Your cart is empty</h2><Link to="/"><Button appearance="primary">Continue shopping</Button></Link></div>;
  return <section className="cart-page"><div><h1>Your cart</h1>{cart.map(item => <Card className="cart-row" key={item.product._id}><img src={item.product.image} alt={item.product.name} /><div className="cart-name"><strong>{item.product.name}</strong><span>{money(item.product.price)}</span></div><div className="quantity"><Button onClick={() => update(item, item.quantity - 1)} disabled={item.quantity <= 1}>−</Button><span>{item.quantity}</span><Button onClick={() => update(item, item.quantity + 1)}>+</Button></div><Button icon={<Delete24Regular />} appearance="subtle" onClick={() => remove(item)}>Remove</Button></Card>)}</div><aside className="summary"><h2>Summary</h2><div><span>Subtotal</span><strong>{money(total)}</strong></div><div><span>Shipping</span><strong>Free</strong></div><hr /><div className="total"><span>Total</span><strong>{money(total)}</strong></div><Link to="/checkout"><Button appearance="primary" size="large">Proceed to checkout</Button></Link></aside></section>;
}

function Checkout({ onCartChange }: { onCartChange: () => void }) {
  const notify = useToast();
  const navigate = useNavigate(); const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError('');
    const form = new FormData(event.currentTarget);
    const address = {
      name: String(form.get('name')),
      address: String(form.get('address')),
      city: String(form.get('city')),
      postalCode: String(form.get('postalCode')),
      country: String(form.get('country'))
    };
    try { await api.createOrder(address); await onCartChange(); notify('Your order has been placed.'); navigate('/orders'); } catch (e: any) { setError(e.message); notify(e.message, 'error'); } finally { setLoading(false); }
  }
  return <section className="form-page"><div className="form-card"><h1>Shipping details</h1>{error && <div className="form-error">{error}</div>}<form onSubmit={submit}><label>Full name<Input name="name" required /></label><label>Street address<Input name="address" required /></label><div className="form-row"><label>City<Input name="city" required /></label><label>Postal code<Input name="postalCode" required /></label></div><label>Country<Input name="country" required defaultValue="United States" /></label><Button appearance="primary" size="large" type="submit" disabled={loading}>{loading ? 'Placing order…' : 'Place order'}</Button></form></div></section>;
}

function Orders() {
  const [orders, setOrders] = useState<Order[]>([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { api.orders().then(v => setOrders(v.orders)).catch(e => setError(e.message)).finally(() => setLoading(false)); }, []);
  if (loading) return <div className="state"><Spinner label="Loading orders" /></div>;
  if (error) return <div className="state error">{error}</div>;
  if (!orders.length) return <div className="state"><h2>No orders yet</h2><Link to="/"><Button appearance="primary">Start shopping</Button></Link></div>;
  return <section className="orders-page"><h1>Order history</h1>{orders.map(order => <Card className="order-card" key={order._id}><div className="order-head"><div><span>ORDER</span><strong>#{order._id.slice(-8).toUpperCase()}</strong></div><Badge appearance="filled" color={order.status === 'delivered' ? 'success' : 'brand'}>{order.status}</Badge></div>{order.items.map((item, i) => <div className="order-item" key={i}><img src={item.image} alt={item.name} /><span>{item.name}<small>Quantity {item.quantity}</small></span><strong>{money(item.price * item.quantity)}</strong></div>)}<div className="order-total"><span>{new Date(order.createdAt).toLocaleDateString()}</span><strong>Total {money(order.total)}</strong></div></Card>)}</section>;
}

function Profile() {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.me().then(value => setUser(value.user)).catch(e => setError(e.message));
  }, []);
  if (error) return <div className="state error">{error}</div>;
  if (!user) return <div className="state"><Spinner label="Loading profile" /></div>;
  return <section className="profile-page"><Text size={200}>YOUR ACCOUNT</Text><h1>Profile</h1><Card><div><span>Name</span><strong>{user.name}</strong></div><div><span>Email</span><strong>{user.email}</strong></div><div><span>Account type</span><strong>{user.role}</strong></div></Card></section>;
}

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const auth = useAuth();
  const notify = useToast();
  const navigate = useNavigate(); const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError('');
    const form = new FormData(event.currentTarget);
    const data = { name: String(form.get('name') || ''), email: String(form.get('email')), password: String(form.get('password')) };
    try { const result = mode === 'login' ? await api.login({ email: data.email, password: data.password }) : await api.register(data); auth.save(result); notify(mode === 'register' ? 'Your account has been created.' : 'Welcome back.'); navigate('/'); } catch (e: any) { setError(e.message); notify(e.message, 'error'); } finally { setLoading(false); }
  }
  return <section className="form-page"><div className="form-card"><h1>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>{error && <div className="form-error">{error}</div>}<form onSubmit={submit}>{mode === 'register' && <label>Full name<Input name="name" required minLength={2} /></label>}<label>Email<Input name="email" type="email" required /></label><label>Password<Input name="password" type="password" required minLength={6} /></label><Button appearance="primary" size="large" type="submit" disabled={loading}>{loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</Button></form><p>{mode === 'login' ? 'New here?' : 'Already have an account?'} <Link to={mode === 'login' ? '/register' : '/login'}>{mode === 'login' ? 'Create an account' : 'Sign in'}</Link></p></div></section>;
}

function Admin() {
  const notify = useToast();
  const [tab, setTab] = useState<'products' | 'orders' | 'users'>('products');
  const [products, setProducts] = useState<Product[]>([]); const [orders, setOrders] = useState<Order[]>([]); const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState({ products: 0, users: 0, orders: 0, sales: 0 });
  const [dialogOpen, setDialogOpen] = useState(false); const [editing, setEditing] = useState<Product | null>(null);
  const load = useCallback(async () => {
    const [p, o, u, s] = await Promise.all([api.products(), api.adminOrders(), api.users(), api.adminStats()]);
    setProducts(p.products); setOrders(o.orders); setUsers(u.users); setStats(s.stats);
  }, []);
  useEffect(() => { void load().catch(error => notify(error instanceof Error ? error.message : 'Unable to load the admin dashboard.', 'error')); }, [load, notify]);
  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const f = new FormData(event.currentTarget);
    const data = { name: String(f.get('name')), description: String(f.get('description')), price: Number(f.get('price')), category: String(f.get('category')), stock: Number(f.get('stock')), image: String(f.get('image')), featured: f.get('featured') === 'on' };
    try { if (editing) await api.updateProduct(editing._id, data); else await api.createProduct(data); setDialogOpen(false); setEditing(null); await load(); notify(editing ? 'Product updated.' : 'Product created.'); } catch (e: any) { notify(e.message, 'error'); }
  }
  async function removeProduct(id: string) { if (confirm('Delete this product?')) { try { await api.deleteProduct(id); await load(); notify('Product deleted.'); } catch (e: any) { notify(e.message, 'error'); } } }
  async function changeOrderStatus(id: string, status: Order['status']) {
    try { await api.updateOrderStatus(id, status); await load(); notify('Order status updated.'); }
    catch (error) { notify(error instanceof Error ? error.message : 'Unable to update order status.', 'error'); }
  }
  async function changeUserRole(id: string, role: 'customer' | 'admin') {
    try { await api.updateUser(id, role); await load(); notify('User role updated.'); }
    catch (error) { notify(error instanceof Error ? error.message : 'Unable to update user role.', 'error'); }
  }
  async function removeUser(id: string) {
    if (!confirm('Delete this user?')) return;
    try { await api.deleteUser(id); await load(); notify('User deleted.'); }
    catch (error) { notify(error instanceof Error ? error.message : 'Unable to delete user.', 'error'); }
  }
  return <section className="admin-page"><div className="admin-head"><div><Text size={200}>CONTROL CENTER</Text><h1>Admin dashboard</h1></div>{tab === 'products' && <Button appearance="primary" onClick={() => { setEditing(null); setDialogOpen(true); }}>Add product</Button>}</div><div className="stats-grid"><Card><span>Catalog products</span><strong>{stats.products}</strong></Card><Card><span>Users</span><strong>{stats.users}</strong></Card><Card><span>Orders</span><strong>{stats.orders}</strong></Card><Card><span>Sales</span><strong>{money(stats.sales)}</strong></Card></div><div className="tabs"><button className={tab === 'products' ? 'active' : ''} onClick={() => setTab('products')}>Products</button><button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>Orders</button><button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>Users</button></div>
    {tab === 'products' && <Table><TableHeader><TableRow><TableHeaderCell>Product</TableHeaderCell><TableHeaderCell>Category</TableHeaderCell><TableHeaderCell>Stock</TableHeaderCell><TableHeaderCell>Price</TableHeaderCell><TableHeaderCell>Actions</TableHeaderCell></TableRow></TableHeader><TableBody>{products.map(p => <TableRow key={p._id}><TableCell>{p.name}</TableCell><TableCell>{p.category}</TableCell><TableCell>{p.stock}</TableCell><TableCell>{money(p.price)}</TableCell><TableCell><Button onClick={() => { setEditing(p); setDialogOpen(true); }}>Edit</Button><Button appearance="subtle" icon={<Delete24Regular />} onClick={() => removeProduct(p._id)}>Delete</Button></TableCell></TableRow>)}</TableBody></Table>}
    {tab === 'orders' && <Table><TableHeader><TableRow><TableHeaderCell>Order</TableHeaderCell><TableHeaderCell>Customer</TableHeaderCell><TableHeaderCell>Total</TableHeaderCell><TableHeaderCell>Status</TableHeaderCell></TableRow></TableHeader><TableBody>{orders.map(o => <TableRow key={o._id}><TableCell>#{o._id.slice(-8)}</TableCell><TableCell>{(o as any).user?.name || 'Customer'}</TableCell><TableCell>{money(o.total)}</TableCell><TableCell><Select value={o.status} onChange={(_, d) => void changeOrderStatus(o._id, d.value as Order['status'])}><option value="placed">Placed</option><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></Select></TableCell></TableRow>)}</TableBody></Table>}
    {tab === 'users' && <Table><TableHeader><TableRow><TableHeaderCell>Name</TableHeaderCell><TableHeaderCell>Email</TableHeaderCell><TableHeaderCell>Role</TableHeaderCell><TableHeaderCell>Actions</TableHeaderCell></TableRow></TableHeader><TableBody>{users.map(u => <TableRow key={u.id}><TableCell>{u.name}</TableCell><TableCell>{u.email}</TableCell><TableCell><Select value={u.role} onChange={(_, d) => void changeUserRole(u.id, d.value as 'customer' | 'admin')}><option value="customer">Customer</option><option value="admin">Administrator</option></Select></TableCell><TableCell><Button icon={<Delete24Regular />} onClick={() => void removeUser(u.id)}>Delete</Button></TableCell></TableRow>)}</TableBody></Table>}
    <Dialog open={dialogOpen} onOpenChange={(_, d) => setDialogOpen(d.open)}><DialogSurface><DialogBody><DialogTitle>{editing ? 'Edit product' : 'Add product'}</DialogTitle><DialogContent><form className="product-form" onSubmit={saveProduct}><label>Name<Input name="name" defaultValue={editing?.name || ''} required /></label><label>Description<Input name="description" defaultValue={editing?.description || ''} required /></label><div className="form-row"><label>Price<Input name="price" type="number" step="0.01" defaultValue={editing ? String(editing.price) : ''} required /></label><label>Stock<Input name="stock" type="number" defaultValue={editing ? String(editing.stock) : ''} required /></label></div><label>Category<Input name="category" defaultValue={editing?.category || ''} required /></label><label>Image URL<Input name="image" type="url" defaultValue={editing?.image || ''} required /></label><label><input name="featured" type="checkbox" defaultChecked={editing?.featured} /> Featured</label><DialogActions><Button onClick={() => setDialogOpen(false)}>Cancel</Button><Button appearance="primary" type="submit">Save product</Button></DialogActions></form></DialogContent></DialogBody></DialogSurface></Dialog>
  </section>;
}
