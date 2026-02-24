import React, { useState, useEffect } from 'react';
import api from '../api/api';
import {
    LayoutDashboard,
    TrendingUp,
    Layers,
    Grid,
    PackagePlus,
    Shield,
    Globe,
    ChevronRight,
    ArrowUpRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Cell
} from 'recharts';

const StatCard = ({ title, value, icon, color }) => (
    <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '24px', overflow: 'hidden', position: 'relative' }}>
        <div style={{
            background: `linear-gradient(135deg, ${color}33 0%, ${color}11 100%)`,
            color: color,
            padding: '24px',
            borderRadius: '20px',
            boxShadow: `0 0 30px ${color}22`,
            border: `1px solid ${color}33`
        }}>
            {React.cloneElement(icon, { size: 32 })}
        </div>
        <div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: '700', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{title}</p>
            <h3 style={{ fontSize: '2.4rem', fontWeight: '800', color: 'var(--text)', letterSpacing: '-0.02em' }}>{value}</h3>
        </div>
        <div style={{
            position: 'absolute',
            right: '-15px',
            bottom: '-15px',
            opacity: 0.08,
            color: color,
            transform: 'rotate(-15deg)'
        }}>
            {React.cloneElement(icon, { size: 120 })}
        </div>
    </div>
);

const ModuleCard = ({ name, description, icon, path, color }) => (
    <div className="card" style={{
        padding: '30px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
    }}>
        <div>
            <div style={{
                color: color,
                marginBottom: '20px',
                background: `linear-gradient(135deg, ${color}22 0%, transparent 100%)`,
                width: 'fit-content',
                padding: '12px',
                borderRadius: '12px'
            }}>
                {React.cloneElement(icon, { size: 28 })}
            </div>
            <h4 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text)', marginBottom: '12px' }}>{name}</h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '24px' }}>{description}</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', color: color, fontWeight: '700', fontSize: '0.9rem', gap: '8px', cursor: 'pointer' }}>
            <span>Acess Architecture</span>
            <ChevronRight size={16} />
        </div>
    </div>
);

const Dashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.get('/stats').then(res => {
            setStats(res.data);
            setLoading(false);
        }).catch(() => setLoading(false));
    }, []);

    if (loading) return (
        <div style={{ display: 'flex', height: '60vh', alignItems: 'center', justifyContent: 'center' }}>
            <div className="text-gradient" style={{ fontSize: '1.2rem', fontWeight: '600', animation: 'pulse-glow 2s infinite' }}>Initializing Command Center...</div>
        </div>
    );

    const moduleArchitecture = [
        {
            name: 'Division Architecture',
            description: 'Define and manage high-level classification structures for the entire enterprise dataset.',
            icon: <Layers />,
            path: '/categories',
            color: '#00f2fe'
        },
        {
            name: 'Taxonomy Engine',
            description: 'Manage secondary classification layers and establish complex relational mappings.',
            icon: <Grid />,
            path: '/subcategories',
            color: '#70e1f5'
        },
        {
            name: 'Asset Injection',
            description: 'Execute bulk protocol ingestions via standardized dataset schemas and telemetry mapping.',
            icon: <PackagePlus />,
            path: '/products',
            color: '#FF4C29'
        },
        {
            name: 'Inventory Intel',
            description: 'Deep-level monitoring and real-time synchronization of decentralized product clusters.',
            icon: <Shield />,
            path: '/viewer',
            color: '#10b981'
        },
        {
            name: 'Neural Scraper',
            description: 'Initialize autonomous asset acquisition and automated data synchronization workflows.',
            icon: <Globe />,
            path: '/scraper',
            color: '#f59e0b'
        }
    ];

    const chartColors = ['#FF4C29', '#00f2fe', '#70e1f5', '#10b981', '#f59e0b', '#6366f1'];

    return (
        <div style={{ animation: 'fadeInUp 0.8s ease-out' }}>
            <header style={{ marginBottom: '50px' }}>
                <h1 className="text-gradient" style={{ fontSize: '2.8rem', fontWeight: '900', marginBottom: '8px', letterSpacing: '-0.02em' }}>Overview</h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '500' }}>Strategic overview of the Admin Gen enterprise ecosystem.</p>
            </header>

            {/* Quick Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px', marginBottom: '50px' }}>
                <StatCard title="Total Divisions" value={stats?.categories || 0} icon={<Layers />} color="#00f2fe" />
                <StatCard title="Taxonomy Units" value={stats?.subcategories || 0} icon={<Grid />} color="#70e1f5" />
                <StatCard title="Total Asset Count" value={stats?.products || 0} icon={<TrendingUp />} color="#FF4C29" />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '30px', marginBottom: '50px' }}>
                {/* Graph Section */}
                <div className="card" style={{ padding: '40px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
                        <div>
                            <h3 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '8px' }}>Intel Analytics</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Asset distribution across active divisions.</p>
                        </div>
                        <div style={{ background: 'var(--glass)', padding: '10px 18px', borderRadius: '12px', color: 'var(--primary)', fontWeight: '700', fontSize: '0.8rem', border: '1px solid var(--border)' }}>
                            REAL_TIME_SYNC
                        </div>
                    </div>

                    <div style={{ width: '100%', height: '350px' }}>
                        <ResponsiveContainer>
                            <BarChart data={stats?.category_distribution || []}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                                <XAxis
                                    dataKey="name"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: 'var(--text-muted)', fontSize: 12, fontWeight: 600 }}
                                    dy={10}
                                />
                                <YAxis
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fill: 'var(--text-muted)', fontSize: 12, fontWeight: 600 }}
                                />
                                <Tooltip
                                    cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                                    contentStyle={{
                                        background: 'rgba(44, 57, 75, 0.95)',
                                        border: '1px solid var(--border)',
                                        borderRadius: '16px',
                                        boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
                                        backdropFilter: 'blur(20px)'
                                    }}
                                />
                                <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={40}>
                                    {(stats?.category_distribution || []).map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* System Efficiency / Activity */}
                <div className="card" style={{ padding: '40px', background: 'linear-gradient(135deg, rgba(255, 76, 41, 0.05) 0%, transparent 100%)' }}>
                    <h3 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '30px' }}>System Health</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                        {[
                            { label: 'Data Latency', value: '42ms', color: '#10b981' },
                            { label: 'Sync Efficiency', value: '99.8%', color: '#00f2fe' },
                            { label: 'Node Activity', value: 'High', color: '#f59e0b' }
                        ].map((item, i) => (
                            <div key={i} style={{ borderBottom: '1px solid var(--border)', paddingBottom: '20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                                    <span style={{ color: 'var(--text-muted)', fontWeight: '600' }}>{item.label}</span>
                                    <span style={{ color: item.color, fontWeight: '800' }}>{item.value}</span>
                                </div>
                                <div style={{ height: '4px', background: 'var(--glass)', borderRadius: '10px', overflow: 'hidden' }}>
                                    <div style={{ width: '80%', height: '100%', background: item.color, borderRadius: '10px', boxShadow: `0 0 10px ${item.color}` }}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div style={{ marginTop: '40px', padding: '24px', background: 'rgba(255, 76, 41, 0.1)', borderRadius: '20px', border: '1px solid var(--primary-glow)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--primary)', marginBottom: '8px' }}>
                            <ArrowUpRight size={20} />
                            <strong style={{ fontSize: '0.9rem' }}>Resource Optimization</strong>
                        </div>
                        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                            System is currently operating within peak parameters. No manual intervention required.
                        </p>
                    </div>
                </div>
            </div>

            {/* Module Architecture Overview */}
            <h3 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '30px', paddingLeft: '10px' }}>Module Architecture</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '30px' }}>
                {moduleArchitecture.map((mod, i) => (
                    <ModuleCard key={i} {...mod} />
                ))}
            </div>
        </div>
    );
};

export default Dashboard;
