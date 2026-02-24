import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { Package, Search, ChevronRight, TrendingUp, Trash2 } from 'lucide-react';

const ProductCard = ({ product, onUpdateStock, onDelete, isSelected, onToggleSelect }) => {
    const [stock, setStock] = useState(product.stock_count);
    const [updating, setUpdating] = useState(false);

    const handleStockChange = async (newVal) => {
        setStock(newVal);
        setUpdating(true);
        try {
            await api.put(`/products/${product.id}/stock`, { stock_count: parseInt(newVal) });
        } catch (err) {
            console.error('Failed to update stock');
        } finally {
            setUpdating(false);
        }
    };

    return (
        <div className="card" style={{ display: 'flex', padding: '24px', gap: '24px', position: 'relative', overflow: 'hidden', border: isSelected ? '1px solid rgba(255, 76, 41, 0.4)' : undefined, background: isSelected ? 'rgba(255, 76, 41, 0.03)' : undefined }}>
            <div style={{ position: 'absolute', top: '14px', left: '14px', zIndex: 2 }}>
                <input type="checkbox" checked={isSelected} onChange={() => onToggleSelect(product.id)} style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }} />
            </div>
            <div style={{ width: '120px', height: '120px', background: 'rgba(8, 32, 50, 0.4)', borderRadius: '18px', overflow: 'hidden', border: '1px solid var(--border)' }}>
                {product.image_url ? (
                    <img src={product.image_url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                        <Package size={40} />
                    </div>
                )}
            </div>
            <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <h4 style={{ marginBottom: '10px', fontSize: '1.2rem', fontWeight: '700', letterSpacing: '-0.01em' }}>{product.name}</h4>
                    <button
                        onClick={() => onDelete(product.id)}
                        className="btn"
                        style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: 'var(--danger)', padding: '8px', cursor: 'pointer', borderRadius: '10px' }}
                        title="Delete Product"
                    >
                        <Trash2 size={16} />
                    </button>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <div>
                        <span style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>₹{product.special_price || product.price || product.mrp}</span>
                        {product.mrp > (product.special_price || product.price) && (
                            <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through', fontSize: '0.95rem', marginLeft: '10px' }}>₹{product.mrp}</span>
                        )}
                    </div>
                    <span style={{
                        fontSize: '0.7rem',
                        fontWeight: '800',
                        color: product.stock_count > 0 ? 'var(--success)' : 'var(--danger)',
                        background: product.stock_count > 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                        padding: '6px 14px',
                        borderRadius: '30px',
                        border: `1px solid ${product.stock_count > 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
                        letterSpacing: '0.05em'
                    }}>
                        {product.stock_count > 0 ? 'NOMINAL' : 'CRITICAL_LOW'}
                    </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Inventory Qty:</label>
                    <input
                        type="number"
                        className="form-input"
                        style={{ width: '90px', padding: '8px 14px', fontSize: '1rem', fontWeight: '600' }}
                        value={stock}
                        onChange={(e) => handleStockChange(e.target.value)}
                    />
                    {updating && <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontWeight: '600', animation: 'fadeInUp 0.3s ease' }}>SYNCING...</span>}
                </div>
            </div>
        </div>
    );
};

const Viewer = () => {
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [products, setProducts] = useState([]);
    const [selectedCat, setSelectedCat] = useState('');
    const [selectedSub, setSelectedSub] = useState('');
    const [loading, setLoading] = useState(false);
    const [selected, setSelected] = useState(new Set());

    useEffect(() => {
        api.get('/categories').then(res => setCategories(res.data));
    }, []);

    useEffect(() => {
        if (selectedCat) {
            api.get(`/subcategories?category_id=${selectedCat}`).then(res => {
                setSubcategories(res.data);
                if (res.data.length > 0) setSelectedSub(res.data[0].id);
            });
        }
    }, [selectedCat]);

    const loadProducts = async () => {
        if (!selectedSub) return;
        setLoading(true);
        setSelected(new Set());
        try {
            const res = await api.get(`/products?subcategory_id=${selectedSub}`);
            setProducts(res.data);
        } catch (err) {
            console.error('Error loading products');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Execute permanent asset decommissioning?')) return;
        try {
            await api.delete(`/products/${id}`);
            setProducts(products.filter(p => p.id !== id));
            setSelected(prev => { const next = new Set(prev); next.delete(id); return next; });
        } catch (err) {
            console.error('Failed to delete product');
        }
    };

    const handleBulkDelete = async () => {
        if (selected.size === 0) return;
        if (!window.confirm(`Decommission ${selected.size} selected asset(s)?`)) return;
        try {
            await api.post('/products/bulk-delete', [...selected]);
            setProducts(products.filter(p => !selected.has(p.id)));
            setSelected(new Set());
        } catch (err) {
            console.error('Bulk delete failed');
        }
    };

    const toggleSelect = (id) => {
        setSelected(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    const toggleSelectAll = () => {
        if (selected.size === products.length) {
            setSelected(new Set());
        } else {
            setSelected(new Set(products.map(p => p.id)));
        }
    };

    return (
        <div style={{ animation: 'fadeInUp 0.6s ease-out' }}>
            <header style={{ marginBottom: '50px' }}>
                <h1 className="text-gradient" style={{ fontSize: '2.8rem', fontWeight: '900', marginBottom: '8px', letterSpacing: '-0.02em' }}>Inventory Intel</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '500' }}>Deep-level monitoring and synchronization of product data clusters.</p>
            </header>

            <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '30px', alignItems: 'end', background: 'rgba(44, 57, 75, 0.4)' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Architecture Division</label>
                    <select className="form-input" value={selectedCat} onChange={e => setSelectedCat(e.target.value)}>
                        <option value="">Select Division</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                    <label>Taxonomy Node</label>
                    <select className="form-input" value={selectedSub} onChange={e => setSelectedSub(e.target.value)} disabled={!selectedCat}>
                        <option value="">Select Node</option>
                        {subcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                </div>
                <button onClick={loadProducts} className="btn btn-primary btn-pulse" style={{ height: '54px', padding: '0 35px' }}>
                    <Search size={20} />
                    Execute Sync
                </button>
            </div>

            {products.length > 0 && !loading && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '30px', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.85rem', fontWeight: '700', color: 'var(--text-muted)' }}>
                            <input type="checkbox" checked={products.length > 0 && selected.size === products.length} onChange={toggleSelectAll} style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }} />
                            Select All ({products.length})
                        </label>
                    </div>
                    {selected.size > 0 && (
                        <button onClick={handleBulkDelete} className="btn" style={{ background: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)', padding: '10px 24px', borderRadius: '12px', fontWeight: '700', fontSize: '0.85rem', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                            <Trash2 size={16} />
                            Delete {selected.size} Selected
                        </button>
                    )}
                </div>
            )}

            {loading ? (
                <div style={{ textAlign: 'center', padding: '120px' }}>
                    <div className="text-gradient" style={{ animation: 'fadeInUp 0.5s infinite alternate', fontSize: '1.2rem', fontWeight: '700' }}>QUERYING ASSET CACHE...</div>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '30px', marginTop: '10px' }}>
                    {products.map(p => (
                        <ProductCard key={p.id} product={p} onDelete={handleDelete} isSelected={selected.has(p.id)} onToggleSelect={toggleSelect} />
                    ))}
                </div>
            )}

            {products.length === 0 && !loading && (
                <div style={{ textAlign: 'center', padding: '120px', background: 'var(--glass)', borderRadius: '32px', border: '1px dashed var(--border)', marginTop: '40px' }}>
                    <Package size={80} style={{ opacity: 0.1, marginBottom: '24px', color: 'var(--primary)' }} />
                    <h3 style={{ color: 'var(--text-muted)', fontSize: '1.4rem' }}>Zero Assets Detected</h3>
                    <p style={{ color: 'rgba(148, 163, 184, 0.5)', marginTop: '10px' }}>Select architecture nodes to initialize monitoring.</p>
                </div>
            )}
        </div>
    );
};

export default Viewer;
