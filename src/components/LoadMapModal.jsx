import React, { useEffect, useState } from 'react';
import { listMaps } from '../services/storage';

const LoadMapModal = ({ onClose, onLoad }) => {
    const [maps, setMaps] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMaps = async () => {
            const data = await listMaps(); // Defaults to local for now, can pass true for cloud if configured
            setMaps(data);
            setLoading(false);
        };
        fetchMaps();
    }, []);

    return (
        <div style={backdropStyle}>
            <div style={modalStyle}>
                <h2>Carregar Mapa</h2>
                {loading ? (
                    <p>Carregando lista...</p>
                ) : maps.length === 0 ? (
                    <p>Nenhum mapa salvo encontrado.</p>
                ) : (
                    <ul style={listStyle}>
                        {maps.map((map) => (
                            <li key={map.id} style={itemStyle}>
                                <div>
                                    <strong>{map.name}</strong>
                                    <br />
                                    <small>{new Date(map.lastModified).toLocaleString()}</small>
                                </div>
                                <button
                                    onClick={() => onLoad(map.id)}
                                    style={loadButtonStyle}
                                >
                                    Carregar
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                <div style={{ marginTop: '20px', textAlign: 'right' }}>
                    <button onClick={onClose} style={closeButtonStyle}>Cancelar</button>
                </div>
            </div>
        </div>
    );
};

const backdropStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
};

const modalStyle = {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    width: '400px',
    maxWidth: '90%',
    maxHeight: '80vh',
    overflowY: 'auto',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
};

const listStyle = {
    listStyle: 'none',
    padding: 0,
    margin: 0,
};

const itemStyle = {
    padding: '10px',
    borderBottom: '1px solid #eee',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
};

const loadButtonStyle = {
    backgroundColor: '#646cff',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    padding: '5px 10px',
    cursor: 'pointer',
    marginLeft: '10px',
};

const closeButtonStyle = {
    backgroundColor: '#ccc',
    border: 'none',
    borderRadius: '4px',
    padding: '8px 15px',
    cursor: 'pointer',
};

export default LoadMapModal;
