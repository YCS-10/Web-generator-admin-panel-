import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const result = await login(username, password);
        if (result.success) {
            navigate('/');
        } else {
            setError(result.message);
        }
    };

    return (
        <div style={{
            display: 'flex',
            height: '100vh',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--bg)',
            backgroundImage: 'radial-gradient(circle at 10% 10%, rgba(255, 76, 41, 0.1) 0%, transparent 40%), radial-gradient(circle at 90% 90%, rgba(44, 57, 75, 0.2) 0%, transparent 40%)',
            overflow: 'hidden'
        }}>
            <div className="card" style={{ width: '100%', maxWidth: '440px', padding: '50px', animation: 'fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <div style={{
                        width: '72px',
                        height: '72px',
                        background: 'rgba(255, 76, 41, 0.1)',
                        borderRadius: '20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 20px',
                        border: '1px solid var(--primary)',
                        boxShadow: '0 0 30px rgba(255, 76, 41, 0.2)'
                    }}>
                        <span style={{ fontSize: '2.5rem' }}>🔥</span>
                    </div>
                    <h2 className="text-gradient" style={{ fontSize: '2rem', fontWeight: '900', letterSpacing: '-0.02em' }}>System Login</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '10px', fontWeight: '500' }}>Authorize secure session on Admin Gen</p>
                </div>

                {error && (
                    <div style={{
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid var(--danger)',
                        color: 'var(--danger)',
                        padding: '14px',
                        borderRadius: '16px',
                        marginBottom: '24px',
                        fontSize: '0.9rem',
                        textAlign: 'center',
                        fontWeight: '600'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Registry Identity</label>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="username@system"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Security Key</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type={showPassword ? "text" : "password"}
                                className="form-input"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                style={{ paddingRight: '50px' }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={{
                                    position: 'absolute',
                                    right: '15px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: 'var(--text-muted)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: '5px'
                                }}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>
                    <button type="submit" className="btn btn-primary btn-pulse" style={{ width: '100%', marginTop: '10px', height: '54px', justifyContent: 'center', fontSize: '1.1rem' }}>
                        Establish Connection
                    </button>
                </form>

                <p style={{ textAlign: 'center', marginTop: '30px', fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '600', letterSpacing: '0.05em' }}>
                    ADMIN GEN INDUSTRIAL SYSTEM v2.0
                </p>
            </div>
        </div>
    );
};

export default Login;
