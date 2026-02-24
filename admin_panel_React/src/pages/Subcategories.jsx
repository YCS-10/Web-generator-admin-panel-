import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { Plus, Trash2 } from 'lucide-react';

const Subcategories = () => {
    const [subcategories, setSubcategories] = useState([]);
    const [categories, setCategories] = useState([]);
    const [newName, setNewName] = useState('');
    const [selectedCat, setSelectedCat] = useState('');
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(new Set());

    const fetchData = async () => {
        try {
            const [subRes, catRes] = await Promise.all([
                api.get('/subcategories'),
                api.get('/categories')
            ]);
            setSubcategories(subRes.data);
            setCategories(catRes.data);
            setSelected(new Set());
            if (catRes.data.length > 0) setSelectedCat(catRes.data[0].id);
        } catch (err) {
            console.error('Error fetching data:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!newName.trim() || !selectedCat) return;
        try {
            await api.post('/subcategories', { name: newName, category_id: parseInt(selectedCat) });
            setNewName('');
            fetchData();
        } catch (err) {
            alert('Failed to add subcategory');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to decommission this unit?')) return;
        try {
            await api.delete(`/subcategories/${id}`);
            fetchData();
        } catch (err) {
            alert('Failed to delete subcategory');
        }
    };

    const handleBulkDelete = async () => {
        if (selected.size === 0) return;
        if (!window.confirm(`Decommission ${selected.size} selected unit(s)?`)) return;
        try {
            await api.post('/subcategories/bulk-delete', [...selected]);
            fetchData();
        } catch (err) {
            alert('Bulk delete failed');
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
        if (selected.size === subcategories.length) {
            setSelected(new Set());
        } else {
            setSelected(new Set(subcategories.map(s => s.id)));
        }
    };

    if (loading) return <div className="card" style={{ textAlign: 'center', padding: '100px' }}>
        <div className="text-gradient">Syncing Classifications...</div>
    </div>;

    return (
        <div style={{ animation: 'fadeInUp 0.6s ease-out' }}>
            <header style={{ marginBottom: '50px' }}>
                <h1 className="text-gradient" style={{ fontSize: '2.8rem', fontWeight: '900', marginBottom: '8px', letterSpacing: '-0.02em' }}>Taxonomy Engine</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '500' }}>Manage secondary classification layers and associations.</p>
            </header>

            <div className="card" style={{ background: 'rgba(44, 57, 75, 0.4)' }}>
                <h3 style={{ marginBottom: '24px', fontSize: '1.2rem', fontWeight: '700' }}>Initialize New Taxonomy Unit</h3>
                <form onSubmit={handleAdd} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '30px', alignItems: 'end' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Parent Architecture</label>
                        <select className="form-input" value={selectedCat} onChange={(e) => setSelectedCat(e.target.value)}>
                            <option value="">Select Parent Division</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Unit Identifier</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Enter unit name"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                        />
                    </div>
                    <button type="submit" className="btn btn-primary btn-pulse" style={{ height: '54px', padding: '0 35px' }}>
                        <Plus size={20} />
                        Inject Unit
                    </button>
                </form>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>Registered Taxonomy Nodes</h3>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        {selected.size > 0 && (
                            <button onClick={handleBulkDelete} className="btn" style={{ background: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)', padding: '8px 20px', borderRadius: '10px', fontWeight: '700', fontSize: '0.8rem', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                                <Trash2 size={14} />
                                Delete {selected.size} Selected
                            </button>
                        )}
                        <span style={{ fontSize: '0.8rem', color: 'var(--primary)', background: 'rgba(255, 76, 41, 0.1)', padding: '6px 16px', borderRadius: '30px', fontWeight: '800', border: '1px solid rgba(255, 76, 41, 0.2)' }}>
                            {subcategories.length} NODES_MAPPED
                        </span>
                    </div>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th style={{ width: '50px' }}>
                                    <input type="checkbox" checked={subcategories.length > 0 && selected.size === subcategories.length} onChange={toggleSelectAll} style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }} />
                                </th>
                                <th>Registry ID</th>
                                <th>Unit Name</th>
                                <th>Parent Division</th>
                                <th>Products</th>
                                <th style={{ textAlign: 'right' }}>Operations</th>
                            </tr>
                        </thead>
                        <tbody>
                            {subcategories.map((sub) => (
                                <tr key={sub.id} className="table-row-hover" style={{ background: selected.has(sub.id) ? 'rgba(255, 76, 41, 0.05)' : 'transparent' }}>
                                    <td>
                                        <input type="checkbox" checked={selected.has(sub.id)} onChange={() => toggleSelect(sub.id)} style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: 'var(--primary)' }} />
                                    </td>
                                    <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: '0.85rem' }}>#{sub.id.toString().padStart(4, '0')}</td>
                                    <td style={{ fontWeight: '600' }}>{sub.name}</td>
                                    <td>
                                        <span style={{
                                            background: 'rgba(51, 71, 86, 0.5)',
                                            color: 'var(--text)',
                                            padding: '4px 12px',
                                            borderRadius: '8px',
                                            fontSize: '0.75rem',
                                            fontWeight: '700',
                                            border: '1px solid var(--border)'
                                        }}>
                                            {categories.find(c => c.id === sub.category_id)?.name || 'UNKNOWN'}
                                        </span>
                                    </td>
                                    <td>
                                        <span style={{
                                            background: sub.product_count > 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                                            color: sub.product_count > 0 ? '#10b981' : 'var(--danger)',
                                            padding: '4px 14px',
                                            borderRadius: '20px',
                                            fontSize: '0.8rem',
                                            fontWeight: '800',
                                            border: `1px solid ${sub.product_count > 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
                                        }}>
                                            {sub.product_count || 0}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                        <button
                                            onClick={() => handleDelete(sub.id)}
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

export default Subcategories;
