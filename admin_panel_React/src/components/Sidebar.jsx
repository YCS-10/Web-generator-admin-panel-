import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Grid, ListTree, Box, LogOut, Globe, Layers, PackagePlus, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
    const { logout } = useAuth();
    const navigate = useNavigate();

    const menuItems = [
        { name: 'Overview', icon: <LayoutDashboard size={20} />, path: '/' },
        { name: 'Division Architecture', icon: <Layers size={20} />, path: '/categories' },
        { name: 'Taxonomy Engine', icon: <Grid size={20} />, path: '/subcategories' },
        { name: 'Asset Injection', icon: <PackagePlus size={20} />, path: '/products' },
        { name: 'Inventory Intel', icon: <Shield size={20} />, path: '/viewer' },
        { name: 'Neural Scraper', icon: <Globe size={20} />, path: '/scraper' },
    ];

    return (
        <div className="sidebar" style={{
            width: '280px',
            backgroundColor: 'var(--sidebar-bg)',
            height: '100vh',
            padding: '40px 20px',
            borderRight: '1px solid var(--border)',
            display: 'flex',
            flexDirection: 'column',
            position: 'fixed',
            left: 0,
            top: 0,
            boxShadow: '10px 0 30px rgba(0,0,0,0.3)'
        }}>
            <div className="sidebar-header" style={{ marginBottom: '50px', padding: '0 10px' }}>
                <h2 className="text-gradient" style={{ fontSize: '1.6rem', fontWeight: '800', letterSpacing: '-0.02em' }}>ADMIN GEN</h2>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.2em', textTransform: 'uppercase', marginTop: '6px', fontWeight: '700' }}>Industrial Suite</p>
            </div>

            <nav style={{ flex: 1 }}>
                {menuItems.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.path}
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '15px',
                            padding: '14px 20px',
                            color: 'var(--text-muted)',
                            textDecoration: 'none',
                            borderRadius: '16px',
                            marginBottom: '10px',
                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                            fontSize: '0.95rem',
                            fontWeight: '500'
                        }}
                    >
                        {item.icon}
                        <span>{item.name}</span>
                    </NavLink>
                ))}
            </nav>

            <button
                onClick={logout}
                className="btn btn-logout"
                style={{
                    marginTop: 'auto',
                    background: 'rgba(255, 76, 41, 0.05)',
                    color: 'var(--primary)',
                    border: '1px solid rgba(255, 76, 41, 0.2)',
                    width: '100%',
                    justifyContent: 'center',
                    padding: '14px',
                    borderRadius: '16px'
                }}
            >
                <LogOut size={20} />
                <span>Terminate Session</span>
            </button>

            <style dangerouslySetInnerHTML={{
                __html: `
                .nav-item:hover {
                    color: var(--text) !important;
                    background: var(--glass);
                    transform: translateX(5px);
                }
                .nav-item.active {
                    background: linear-gradient(135deg, rgba(255, 76, 41, 0.15) 0%, rgba(255, 76, 41, 0.05) 100%) !important;
                    color: var(--primary) !important;
                    box-shadow: inset 0 0 0 1px rgba(255, 76, 41, 0.2);
                    font-weight: 600;
                }
                .nav-item.active svg {
                    filter: drop-shadow(0 0 8px var(--primary-glow));
                }
            ` }} />
        </div>
    );
};

export default Sidebar;
