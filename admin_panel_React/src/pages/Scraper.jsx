import React, { useState, useEffect, useRef } from 'react';
import api from '../api/api';
import { Globe, Play, Save, RotateCcw, Trash2, UploadCloud, CheckCircle, XCircle, List } from 'lucide-react';

const SleekLoader = ({ size = 18, color = 'var(--primary)' }) => (
    <div className="sleek-loader" style={{ width: size * 2.5, height: size }}>
        <div style={{ backgroundColor: color }}></div>
        <div style={{ backgroundColor: color }}></div>
        <div style={{ backgroundColor: color }}></div>
    </div>
);

// ─── SINGLE URL MODE ────────────────────────────────────────────────────────
const SingleScraper = () => {
    const [url, setUrl] = useState('');
    const [maxPages, setMaxPages] = useState(1);
    const [maxProducts, setMaxProducts] = useState(10);
    const [scrapedProducts, setScrapedProducts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');
    const [categories, setCategories] = useState([]);
    const [subcategories, setSubcategories] = useState([]);
    const [selectedCat, setSelectedCat] = useState('');
    const [selectedSub, setSelectedSub] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => { api.get('/categories').then(res => setCategories(res.data)); }, []);

    useEffect(() => {
        if (selectedCat) {
            api.get(`/subcategories?category_id=${selectedCat}`).then(res => {
                setSubcategories(res.data);
                if (res.data.length > 0) setSelectedSub(res.data[0].id);
            });
        }
    }, [selectedCat]);

    const handleScrape = async () => {
        if (!url) return;
        setLoading(true);
        setStatus('Scraping in progress… this may take a minute.');
        try {
            const res = await api.post('/scraper/run', { url, max_pages: parseInt(maxPages), max_products: parseInt(maxProducts), subcategory_id: 0 });
            setScrapedProducts(res.data.products);
            setStatus(res.data.products.length > 0 ? `Found ${res.data.products.length} products!` : 'No products found.');
        } catch { setStatus('Scraping failed. Check the URL and try again.'); }
        finally { setLoading(false); }
    };

    const handleSaveAll = async () => {
        if (!selectedSub || !scrapedProducts.length) return;
        setSaving(true);
        try {
            await api.post('/scraper/save', { subcategory_id: parseInt(selectedSub), products: scrapedProducts });
            alert('All products saved!');
            setScrapedProducts([]);
            setStatus('');
        } catch { alert('Failed to save.'); }
        finally { setSaving(false); }
    };

    return (
        <div>
            <div className="card">
                <h3>Scraper Configuration</h3>
                <div style={{ marginTop: 15 }}>
                    <div className="form-group">
                        <label>Target URL</label>
                        <input type="text" className="form-input" placeholder="https://example.com/collections/all" value={url} onChange={e => setUrl(e.target.value)} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                        <div className="form-group"><label>Max Pages</label><input type="number" className="form-input" value={maxPages} onChange={e => setMaxPages(e.target.value)} /></div>
                        <div className="form-group"><label>Max Products</label><input type="number" className="form-input" value={maxProducts} onChange={e => setMaxProducts(e.target.value)} /></div>
                    </div>
                    <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                        <button onClick={handleScrape} className="btn btn-primary" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }} disabled={loading}>
                            {loading ? <SleekLoader color="white" /> : <><Play size={18} /> Start Scraping</>}
                        </button>
                        <button onClick={() => { setScrapedProducts([]); setStatus(''); }} className="btn" style={{ border: '1px solid var(--border)', background: 'white' }}>
                            <RotateCcw size={18} />
                        </button>
                    </div>
                    {status && <p style={{ marginTop: 15, color: '#888', fontSize: '0.9rem' }}>{status}</p>}
                </div>
            </div>

            {scrapedProducts.length > 0 && (
                <>
                    <div className="card" style={{ marginTop: 20 }}>
                        <h3>Save To</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 20, marginTop: 15, alignItems: 'end' }}>
                            <div className="form-group">
                                <label>Category</label>
                                <select className="form-input" value={selectedCat} onChange={e => setSelectedCat(e.target.value)}>
                                    <option value="">Select…</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Subcategory</label>
                                <select className="form-input" value={selectedSub} onChange={e => setSelectedSub(e.target.value)} disabled={!selectedCat}>
                                    <option value="">Select…</option>
                                    {subcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                            <button onClick={handleSaveAll} className="btn btn-primary" style={{ height: 42, display: 'flex', alignItems: 'center', gap: 8 }} disabled={saving || !selectedSub}>
                                <Save size={18} />{saving ? 'Saving…' : 'Upload All'}
                            </button>
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 20, marginTop: 20 }}>
                        {scrapedProducts.map((p, idx) => (
                            <div key={idx} className="card" style={{ padding: 10 }}>
                                <div style={{ height: 140, background: '#f0f2f6', borderRadius: 8, overflow: 'hidden', marginBottom: 10 }}>
                                    {p.image_url && <img src={p.image_url} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                                </div>
                                <h4 style={{ fontSize: '0.9rem', marginBottom: 5 }}>{p.name}</h4>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontWeight: 'bold' }}>₹{p.special_price || p.mrp}</span>
                                    <button onClick={() => setScrapedProducts(scrapedProducts.filter((_, i) => i !== idx))} style={{ color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer' }}>
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

// ─── STATUS ICON ────────────────────────────────────────────────────────────
const StatusIcon = ({ status }) => {
    if (status === 'done') return <CheckCircle size={18} style={{ color: 'var(--success)' }} />;
    if (status === 'error') return <XCircle size={18} style={{ color: 'var(--danger)' }} />;
    if (status === 'scraping') return <SleekLoader size={14} />;
    if (status === 'no_products') return <XCircle size={18} style={{ color: '#f39c12' }} />;
    return <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#ddd' }} />;
};

// ─── BATCH MODE ──────────────────────────────────────────────────────────────
const BatchScraper = () => {
    const [file, setFile] = useState(null);
    const [maxPages, setMaxPages] = useState(1);
    const [maxProducts, setMaxProducts] = useState(10);
    const [running, setRunning] = useState(false);
    const [results, setResults] = useState([]);
    const [summary, setSummary] = useState('');
    const fileRef = useRef();

    const handleFileChange = (e) => {
        const f = e.target.files[0];
        if (f) setFile(f);
    };

    const handleBatchScrape = async () => {
        if (!file) { alert('Please upload a CSV file first.'); return; }
        setRunning(true);
        setResults([]);
        setSummary('Running batch scraper… this may take several minutes depending on the number of URLs.');

        const formData = new FormData();
        formData.append('file', file);
        formData.append('max_pages', maxPages);
        formData.append('max_products', maxProducts);

        try {
            const res = await api.post('/scraper/batch', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                timeout: 60 * 60 * 1000   // 60 min timeout for long batch jobs
            });
            setResults(res.data.results || []);
            setSummary(res.data.message);
        } catch (err) {
            setSummary('Batch scraping failed: ' + (err.response?.data?.detail || err.message));
        } finally {
            setRunning(false);
        }
    };

    const totalSaved = results.reduce((acc, r) => acc + (r.products_saved || 0), 0);

    return (
        <div>
            <div className="card">
                <h3>📁 CSV Upload</h3>
                <p style={{ color: '#888', fontSize: '0.85rem', marginTop: 5 }}>
                    Required columns: <strong>Category</strong>, <strong>Sub_category</strong>, <strong>URL</strong>
                </p>

                {/* Drop-zone style uploader */}
                <div
                    onClick={() => fileRef.current.click()}
                    style={{
                        marginTop: 15, border: '2px dashed var(--border)', borderRadius: 12, padding: '30px 20px',
                        textAlign: 'center', cursor: 'pointer', background: file ? '#f0fff4' : '#fafafa',
                        transition: 'background 0.2s'
                    }}
                >
                    <UploadCloud size={32} style={{ color: file ? 'var(--success)' : '#aaa', marginBottom: 8 }} />
                    <p style={{ color: file ? 'var(--success)' : '#888' }}>
                        {file ? `✓  ${file.name}` : 'Click to upload a CSV file'}
                    </p>
                    <input ref={fileRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleFileChange} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: 20 }}>
                    <div className="form-group"><label>Max Pages per URL</label><input type="number" className="form-input" value={maxPages} min={1} onChange={e => setMaxPages(e.target.value)} /></div>
                    <div className="form-group"><label>Max Products per URL</label><input type="number" className="form-input" value={maxProducts} min={1} onChange={e => setMaxProducts(e.target.value)} /></div>
                </div>

                <button
                    onClick={handleBatchScrape}
                    className="btn btn-primary"
                    style={{ marginTop: 15, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}
                    disabled={running}
                >
                    {running ? <SleekLoader color="white" /> : <><Play size={18} /> Start Batch Scrape</>}
                </button>

                {summary && (
                    <div style={{ marginTop: 15, padding: '10px 15px', background: '#f8f9fa', borderRadius: 8, fontSize: '0.9rem', color: '#555' }}>
                        {summary}
                    </div>
                )}
            </div>

            {/* Results Table */}
            {results.length > 0 && (
                <div className="card" style={{ marginTop: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                        <h3>📊 Batch Results</h3>
                        <span style={{ padding: '4px 12px', background: 'var(--primary)', color: 'white', borderRadius: 20, fontSize: '0.85rem' }}>
                            {totalSaved} products saved
                        </span>
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid var(--border)', textAlign: 'left' }}>
                                <th style={{ padding: '8px 6px', fontSize: '0.8rem', color: '#888' }}>Status</th>
                                <th style={{ padding: '8px 6px', fontSize: '0.8rem', color: '#888' }}>Category</th>
                                <th style={{ padding: '8px 6px', fontSize: '0.8rem', color: '#888' }}>Subcategory</th>
                                <th style={{ padding: '8px 6px', fontSize: '0.8rem', color: '#888' }}>URL</th>
                                <th style={{ padding: '8px 6px', fontSize: '0.8rem', color: '#888' }}>Saved</th>
                                <th style={{ padding: '8px 6px', fontSize: '0.8rem', color: '#888' }}>Errors</th>
                            </tr>
                        </thead>
                        <tbody>
                            {results.map((r, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                                    <td style={{ padding: '10px 6px' }}><StatusIcon status={r.status} /></td>
                                    <td style={{ padding: '10px 6px', fontSize: '0.85rem' }}>{r.category}</td>
                                    <td style={{ padding: '10px 6px', fontSize: '0.85rem' }}>{r.sub_category}</td>
                                    <td style={{ padding: '10px 6px', fontSize: '0.8rem', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        <a href={r.url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)' }}>{r.url}</a>
                                    </td>
                                    <td style={{ padding: '10px 6px', fontWeight: 'bold', color: r.products_saved > 0 ? 'var(--success)' : '#888' }}>{r.products_saved}</td>
                                    <td style={{ padding: '10px 6px', color: 'var(--danger)', fontSize: '0.75rem' }}>
                                        {r.errors && r.errors.length > 0 ? `${r.errors.length} error(s)` : '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

// ─── MAIN PAGE ────────────────────────────────────────────────────────────────
const Scraper = () => {
    const [activeTab, setActiveTab] = useState('batch');   // default to batch mode

    const tabStyle = (name) => ({
        padding: '10px 24px',
        borderRadius: '8px 8px 0 0',
        border: 'none',
        cursor: 'pointer',
        fontWeight: activeTab === name ? 'bold' : 'normal',
        background: activeTab === name ? 'var(--primary)' : '#f0f2f6',
        color: activeTab === name ? 'white' : '#555',
        transition: 'all 0.2s',
    });

    return (
        <div>
            <h1 style={{ marginBottom: 24 }}>🌐 Web Scraper</h1>

            {/* Tab Bar */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 0, borderBottom: '2px solid var(--border)' }}>
                <button style={tabStyle('batch')} onClick={() => setActiveTab('batch')}>
                    📁 Batch Mode (CSV)
                </button>
                <button style={tabStyle('single')} onClick={() => setActiveTab('single')}>
                    🔗 Single URL
                </button>
            </div>

            {/* Tab Content */}
            <div style={{ marginTop: 20 }}>
                {activeTab === 'batch' ? <BatchScraper /> : <SingleScraper />}
            </div>

            <style>{`
        @keyframes sleek-pulse {
            0%, 80%, 100% { transform: scale(0); opacity: 0.3; }
            40% { transform: scale(1.0); opacity: 1; }
        }
        .sleek-loader {
            display: inline-flex;
            align-items: center;
            justify-content: space-between;
        }
        .sleek-loader div {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            animation: sleek-pulse 1.4s infinite ease-in-out both;
        }
        .sleek-loader div:nth-child(1) { animation-delay: -0.32s; }
        .sleek-loader div:nth-child(2) { animation-delay: -0.16s; }
      `}</style>
        </div>
    );
};

export default Scraper;
