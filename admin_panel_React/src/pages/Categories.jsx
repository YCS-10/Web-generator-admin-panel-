import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { Plus, Trash2 } from 'lucide-react';

const Categories = () => {
    const [categories, setCategories] = useState([]);
    const [newCategory, setNewCategory] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selected, setSelected] = useState(new Set());

    const fetchCategories = async () => {
        try {
            const response = await api.get('/categories');
            setCategories(response.data);
            setSelected(new Set());
        } catch (err) {
            setError('Failed to fetch categories');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const handleAddCategory = async (e) => {
        e.preventDefault();
        if (!newCategory.trim()) return;
        try {
            await api.post('/categories', { name: newCategory });
            setNewCategory('');
            fetchCategories();
        } catch (err) {
            setError('Failed to add category');
        }
    };

    const handleDeleteCategory = async (id) => {
        if (!window.confirm('Are you sure you want to delete this category?')) return;
        try {
            await api.delete(`/categories/${id}`);
            fetchCategories();
        } catch (err) {
            setError('Failed to delete category');
        }
    };

    const handleBulkDelete = async () => {
        if (selected.size === 0) return;
        if (!window.confirm(`Decommission ${selected.size} selected division(s)?`)) return;
        try {
            await api.post('/categories/bulk-delete', [...selected]);
            fetchCategories();
        } catch (err) {
            setError('Bulk delete failed');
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
        if (selected.size === categories.length) {
            setSelected(new Set());
        } else {
            setSelected(new Set(categories.map(c => c.id)));
        }
    };

    if (loading) return <div className="card" style={{ textAlign: 'center', padding: '100px' }}>
        <div className="text-gradient">Syncing Categories...</div>
    </div>;

    return (
        <div style={{ animation: 'fadeInUp 0.6s ease-out' }}>
            <header style={{ marginBottom: '50px' }}>
                <h1 className="text-gradient" style={{ fontSize: '2.8rem', fontWeight: '900', marginBottom: '8px', letterSpacing: '-0.02em' }}>Division Architecture</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '500' }}>Define and manage high-level classification structures.</p>
            </header>

            <div className="card" style={{ background: 'rgba(44, 57, 75, 0.4)' }}>
                <h3 style={{ marginBottom: '24px', fontSize: '1.2rem', fontWeight: '700' }}>Initialize New Division</h3>
                <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: '20px' }}>
                    <div style={{ flex: 1 }}>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Enter unique division identifier"
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="btn btn-primary btn-pulse" style={{ padding: '0 35px' }}>
                        <Plus size={20} />
                        Deploy Division
                    </button>
                </form>
                {error && <p style={{ color: 'var(--danger)', marginTop: '20px', fontSize: '0.9rem', fontWeight: '600' }}>[ERROR] {error}</p>}
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>Active Infrastructure Nodes</h3>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        {selected.size > 0 && (
                            <button onClick={handleBulkDelete} className="btn" style={{ background: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)', padding: '8px 20px', borderRadius: '10px', fontWeight: '700', fontSize: '0.8rem', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                                <Trash2 size={14} />
                                Delete {selected.size} Selected
                            </button>
                        )}
                        <span style={{ fontSize: '0.8rem', color: 'var(--primary)', background: 'rgba(255, 76, 41, 0.1)', padding: '6px 16px', borderRadius: '30px', fontWeight: '800', border: '1px solid rgba(255, 76, 41, 0.2)' }}>
                            {categories.length} NODES_ACTIVE
                        </span>
                    </div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th style={{ width: '50px' }}>
                                    <input type="checkbox" checked={categories.length > 0 && selected.size === categories.length} onChange={toggleSelectAll} style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }} />
                                </th>
                                <th>Registry ID</th>
                                <th>Division Name</th>
                                <th style={{ textAlign: 'right' }}>Operations</th>
                            </tr>
                        </thead>
                        <tbody>
                            {categories.map((cat) => (
                                <tr key={cat.id} className="table-row-hover" style={{ background: selected.has(cat.id) ? 'rgba(255, 76, 41, 0.05)' : 'transparent' }}>
                                    <td>
                                        <input type="checkbox" checked={selected.has(cat.id)} onChange={() => toggleSelect(cat.id)} style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }} />
                                    </td>
                                    <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: '0.85rem' }}>#{cat.id.toString().padStart(4, '0')}</td>
                                    <td style={{ fontWeight: '600' }}>{cat.name}</td>
                                    <td style={{ textAlign: 'right' }}>
                                        <button
                                            onClick={() => handleDeleteCategory(cat.id)}
                                            className="btn"
                                            style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', padding: '8px 16px', borderRadius: '10px' }}
                                        >
                                            <Trash2 size={16} />
                                            Decommission
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Categories;
