"use client";

import { useState, useEffect } from 'react';

export default function RenderPage() {
    const [recordings, setRecordings] = useState([]);
    const [loadingMap, setLoadingMap] = useState({});

    useEffect(() => {
        fetchRecordings();
    }, []);

    const fetchRecordings = async () => {
        try {
            const res = await fetch('http://127.0.0.1:8000/api/recordings');
            const data = await res.json();
            if (data.status === 'success') {
                setRecordings(data.recordings);
            }
        } catch (err) {
            console.error("Error fetching recordings:", err);
        }
    };

    const handleEnhance = async (filename) => {
        setLoadingMap(prev => ({ ...prev, [filename]: true }));
        try {
            const res = await fetch('http://127.0.0.1:8000/api/enhance-recording', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filename })
            });
            const data = await res.json();
            if (data.status === 'success') {
                await fetchRecordings(); // Refresh list to show enhanced file
            } else {
                alert("Enhancement failed: " + data.message);
            }
        } catch (err) {
            console.error(err);
            alert("Error running enhancement. Check backend logs.");
        } finally {
            setLoadingMap(prev => ({ ...prev, [filename]: false }));
        }
    };

    return (
        <div className="layout-wrapper" style={{ justifyContent: 'center' }}>
            <div className="app-container" style={{ maxWidth: '800px', flex: 'none', width: '100%' }}>
                <header>
                    <h1 style={{ fontSize: '2.5rem' }}>✨ Clean & Enhance</h1>
                    <p style={{ color: 'var(--text-dim)', textAlign: 'center' }}>
                        Synthesize your finalized audio using AI. Removes noise, echo, and improves studio quality.
                    </p>
                </header>
                
                <main style={{ marginTop: '2rem', overflowY: 'auto', flex: 1, paddingRight: '1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {recordings.length === 0 && (
                            <div style={{ textAlign: 'center', color: 'var(--text-dim)', marginTop: '2rem' }}>
                                No recordings found. Go record some voiceovers first!
                            </div>
                        )}
                        {recordings.map((rec, i) => {
                            const isEnhanced = rec.filename.includes('_enhanced');
                            const isLoading = loadingMap[rec.filename];
                            
                            return (
                                <div key={i} className="recording-item" style={{ 
                                    flexDirection: 'row', 
                                    alignItems: 'center', 
                                    justifyContent: 'space-between',
                                    padding: '1.5rem',
                                    background: isEnhanced ? 'rgba(16, 185, 129, 0.1)' : 'rgba(0,0,0,0.3)',
                                    borderColor: isEnhanced ? 'rgba(16, 185, 129, 0.3)' : 'var(--glass-border)'
                                }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', flex: 1 }}>
                                        <strong style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            {isEnhanced ? '🌟' : '🎤'} {rec.filename}
                                        </strong>
                                        <audio controls src={rec.url} style={{ width: '100%', maxWidth: '400px' }} />
                                    </div>
                                    
                                    {!isEnhanced && (
                                        <div style={{ marginLeft: '2rem' }}>
                                            <button 
                                                onClick={() => handleEnhance(rec.filename)} 
                                                className="primary-btn"
                                                disabled={isLoading}
                                                style={{ 
                                                    background: isLoading ? '#64748b' : 'linear-gradient(135deg, #3b82f6, #a78bfa)',
                                                    opacity: isLoading ? 0.7 : 1,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '0.5rem'
                                                }}
                                            >
                                                {isLoading ? (
                                                    <span className="spinner"></span>
                                                ) : '✨ Enhance'}
                                            </button>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </main>
            </div>
            
            <style jsx>{`
                .spinner {
                    width: 20px;
                    height: 20px;
                    border: 3px solid rgba(255,255,255,0.3);
                    border-radius: 50%;
                    border-top-color: #fff;
                    animation: spin 1s ease-in-out infinite;
                }
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
}
