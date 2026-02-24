import React, { useState, useEffect } from 'react';
import api from '../api/api';
import { Download, Upload, CheckCircle, AlertCircle } from 'lucide-react';

const Products = () => {
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [selectedCat, setSelectedCat] = useState('');
    const [selectedSub, setSelectedSub] = useState('');
    const [file, setFile] = useState(null);
    const [uploadStatus, setUploadStatus] = useState(null);

    useEffect(() => {
        api.get('/categories').then(res => setCategories(res.data));
    }, []);

    useEffect(() => {
        if (selectedCat) {
            api.get(`/subcategories?category_id=${selectedCat}`).then(res => setSubcategories(res.data));
        }
    }, [selectedCat]);

    const handleUpload = async () => {
        if (!file || !selectedSub) return;

        const formData = new FormData();
        formData.append('file', file);
        formData.append('sub_category_id', selectedSub);

        try {
            const response = await api.post('/products/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUploadStatus({ type: 'success', message: `Success: ${response.data.products_added} assets ingested.` });
        } catch (error) {
            setUploadStatus({
                type: 'error',
                message: 'Ingestion pipeline failure',
                errors: error.response?.data?.errors || ['Critical connection loss during sync']
            });
        }
    };

    return (
        <div style={{ animation: 'fadeInUp 0.6s ease-out' }}>
            <header style={{ marginBottom: '50px' }}>
                <h1 className="text-gradient" style={{ fontSize: '2.8rem', fontWeight: '900', marginBottom: '8px', letterSpacing: '-0.02em' }}>Inventory Gateway</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '500' }}>Orchestrate bulk product intake and taxonomy mapping.</p>
            </header>

            <div className="card" style={{ background: 'rgba(44, 57, 75, 0.4)' }}>
                <h3 style={{ marginBottom: '24px', fontSize: '1.2rem', fontWeight: '700' }}>1. Logical Hierarchy Association</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Division Architecture</label>
                        <select className="form-input" value={selectedCat} onChange={e => setSelectedCat(e.target.value)}>
                            <option value="">Select Division</option>
                            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Sub-Taxonomy Node</label>
                        <select className="form-input" value={selectedSub} onChange={e => setSelectedSub(e.target.value)} disabled={!selectedCat}>
                            <option value="">Select Node</option>
                            {subcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            {selectedSub && (
                <div className="card" style={{ border: '1px solid var(--primary-glow)', background: 'linear-gradient(135deg, rgba(44, 57, 75, 0.7) 0%, rgba(8, 32, 50, 0.7) 100%)' }}>
                    <h3 style={{ marginBottom: '24px', fontSize: '1.2rem', fontWeight: '700' }}>
                        2. Intake Protocol: <span style={{ color: 'var(--primary)' }}>{subcategories.find(s => s.id == selectedSub)?.name}</span>
                    </h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '50px', alignItems: 'start' }}>
                        <div style={{ background: 'var(--glass)', padding: '30px', borderRadius: '20px', border: '1px solid var(--border)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
                                <div style={{ color: 'var(--primary)', filter: 'drop-shadow(0 0 8px var(--primary-glow))' }}><Download size={28} /></div>
                                <h4 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Schema Template</h4>
                            </div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '24px', lineHeight: '1.6' }}>
                                Download the standardized dataset schema to ensure zero-latency synchronization with the master nodes.
                            </p>
                            <button className="btn" style={{ width: '100%', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'var(--text)', justifyContent: 'center' }}>
                                Acquire CSV Template
                            </button>
                        </div>

                        <div style={{ background: 'var(--glass)', padding: '30px', borderRadius: '20px', border: '1px solid var(--border)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '20px' }}>
                                <div style={{ color: 'var(--primary)', filter: 'drop-shadow(0 0 8px var(--primary-glow))' }}><Upload size={28} /></div>
                                <h4 style={{ fontSize: '1.1rem', fontWeight: '700' }}>Dataset Ingestion</h4>
                            </div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '24px', lineHeight: '1.6' }}>
                                Select the finalized data cluster (CSV/XLSX) for injection into the secure storage buffer.
                            </p>

                            <div style={{ position: 'relative', marginBottom: '20px' }}>
                                <input
                                    type="file"
                                    onChange={e => setFile(e.target.files[0])}
                                    style={{
                                        width: '100%',
                                        padding: '14px',
                                        background: 'rgba(8, 32, 50, 0.4)',
                                        borderRadius: '14px',
                                        border: '1px dashed var(--border)',
                                        color: 'var(--text-muted)',
                                        fontSize: '0.9rem',
                                        cursor: 'pointer'
                                    }}
                                />
                            </div>

                            <button
                                onClick={handleUpload}
                                className="btn btn-primary btn-pulse"
                                style={{ width: '100%', justifyContent: 'center', height: '54px' }}
                                disabled={!file}
                            >
                                <CheckCircle size={20} />
                                Initiate Asset Sync
                            </button>
                        </div>
                    </div>

                    {uploadStatus && (
                        <div style={{
                            marginTop: '40px',
                            padding: '24px',
                            borderRadius: '20px',
                            background: uploadStatus.type === 'success' ? 'rgba(16, 185, 129, 0.05)' : 'rgba(239, 68, 68, 0.05)',
                            border: `1px solid ${uploadStatus.type === 'success' ? 'var(--success)' : 'var(--danger)'}`
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px', color: uploadStatus.type === 'success' ? 'var(--success)' : 'var(--danger)' }}>
                                {uploadStatus.type === 'success' ? <CheckCircle size={28} /> : <AlertCircle size={28} />}
                                <strong style={{ fontSize: '1.1rem', fontWeight: '700' }}>{uploadStatus.message}</strong>
                            </div>
                            {uploadStatus.errors?.length > 0 && (
                                <div style={{ marginTop: '20px', padding: '16px', background: 'rgba(0,0,0,0.3)', borderRadius: '12px', border: '1px solid var(--border)' }}>
                                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: '800', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Log Fragments:</p>
                                    <ul style={{ listStyle: 'none', padding: 0 }}>
                                        {uploadStatus.errors.map((e, i) => (
                                            <li key={i} style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.9rem', marginBottom: '6px', display: 'flex', gap: '10px' }}>
                                                <span style={{ color: 'var(--danger)', fontWeight: '900' }}>[!]</span> {e}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Products;
