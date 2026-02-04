import React, { memo, useState, useRef, useEffect } from 'react';
import { Handle, Position } from 'reactflow';

const TextNode = ({ data, isConnectable, selected, id }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [label, setLabel] = useState(data.label);
    const inputRef = useRef(null);

    useEffect(() => {
        setLabel(data.label);
    }, [data.label]);

    useEffect(() => {
        if (data.autoFocus) {
            setIsEditing(true);
            setTimeout(() => {
                inputRef.current?.focus();
                inputRef.current?.select();
            }, 50);
        }
    }, []);

    useEffect(() => {
        if (!selected || isEditing) return;

        const handleKeyDown = (event) => {
            if (event.code === 'Space') {
                event.preventDefault();
                setIsEditing(true);
                setTimeout(() => {
                    inputRef.current?.focus();
                    inputRef.current?.select();
                }, 50);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [selected, isEditing]);

    const onDoubleClick = () => {
        setIsEditing(true);
        setTimeout(() => {
            inputRef.current?.focus();
            inputRef.current?.select();
        }, 50);
    };

    const onBlur = () => {
        setIsEditing(false);
        data.onChange(label); // Callback to update global state if needed
    };

    const onChange = (evt) => {
        setLabel(evt.target.value);
    };

    const onKeyDown = (evt) => {
        if (evt.key === 'Enter') {
            onBlur();
        }
    };

    return (
        <div
            className="text-node"
            onDoubleClick={onDoubleClick}
            style={{
                padding: '10px 20px',
                borderRadius: '8px',
                background: '#1e1e1e',
                border: selected ? '2px solid #007bff' : '1px solid #555',
                color: '#fff',
                minWidth: '100px',
                textAlign: 'center',
                position: 'relative',
                boxShadow: selected ? '0 0 10px rgba(0, 123, 255, 0.5)' : '0 4px 6px rgba(0,0,0,0.3)',
            }}
        >
            <Handle type="target" position={Position.Left} isConnectable={isConnectable} />

            {isEditing ? (
                <input
                    ref={inputRef}
                    value={label}
                    onChange={onChange}
                    onBlur={onBlur}
                    onKeyDown={onKeyDown}
                    style={{
                        width: '100%',
                        background: 'transparent',
                        border: 'none',
                        color: '#fff',
                        textAlign: 'center',
                        outline: 'none',
                        fontFamily: 'inherit',
                        fontSize: 'inherit'
                    }}
                />
            ) : (
                <span>{label}</span>
            )}

            <Handle type="source" position={Position.Right} isConnectable={isConnectable} />

            {data.hasChildren && (
                <button
                    onClick={(e) => {
                        e.stopPropagation(); // Prevent node selection
                        data.onToggle(id);
                    }}
                    onDoubleClick={(e) => e.stopPropagation()} // Prevent triggering edit mode
                    style={{
                        position: 'absolute',
                        bottom: '-10px',
                        right: '50%',
                        transform: 'translateX(50%)',
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        border: 'none',
                        background: '#646cff',
                        color: 'white',
                        fontSize: '12px',
                        lineHeight: '1',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                        padding: 0,
                    }}
                >
                    {data.expanded ? '-' : '+'}
                </button>
            )}
        </div>
    );
};

export default memo(TextNode);
