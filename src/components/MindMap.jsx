import React, { useCallback, useEffect, useState } from 'react';
import ReactFlow, {
    Controls,
    Background,
    useNodesState,
    useEdgesState,
    addEdge,
    Panel,
} from 'reactflow';
import 'reactflow/dist/style.css';
import TextNode from './TextNode';
import { saveMap, loadMap } from '../services/storage';
import LoadMapModal from './LoadMapModal';
import { downloadPdf } from '../utils/exportUtils';

const nodeTypes = {
    textNode: TextNode,
};

const initialNodes = [
    {
        id: '1',
        data: { label: 'Ideia Central', expanded: true },
        position: { x: 0, y: 0 },
        type: 'textNode',
    },
];

const initialEdges = [];

const MindMap = () => {
    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
    const [rfInstance, setRfInstance] = useState(null);
    const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);

    const onConnect = useCallback((params) => setEdges((eds) => addEdge(params, eds)), [setEdges]);

    // Ensure initial nodes have the onChange handler
    // Implement toggle and visibility logic


    const toggleVisibility = useCallback((nodeId) => {
        setNodes((nds) => {
            const nodeIndex = nds.findIndex(n => n.id === nodeId);
            if (nodeIndex === -1) return nds;

            // Create a copy of the nodes array to mutate
            const newNodes = [...nds];
            const targetNode = newNodes[nodeIndex];

            // Toggle the expanded state
            const newExpanded = !targetNode.data.expanded;

            // Update the target node with new data (creating new object reference only for this node)
            newNodes[nodeIndex] = {
                ...targetNode,
                data: { ...targetNode.data, expanded: newExpanded }
            };

            // Recursive function to update visibility of descendants
            const updateChildren = (parentId, isVisible) => {
                const childrenEdges = edges.filter(e => e.source === parentId);
                childrenEdges.forEach(edge => {
                    const childIndex = newNodes.findIndex(n => n.id === edge.target);
                    if (childIndex !== -1) {
                        const child = newNodes[childIndex];
                        const parent = newNodes.find(n => n.id === parentId);

                        // A child is visible only if its parent is visible AND expanded
                        const shouldBeVisible = isVisible && parent.data.expanded;

                        // Only update if visibility changes to maintain stability
                        if (!!child.hidden !== !shouldBeVisible) {
                            newNodes[childIndex] = {
                                ...child,
                                hidden: !shouldBeVisible
                            };
                        }

                        // Continue recursion
                        updateChildren(child.id, shouldBeVisible);
                    }
                });
            };

            updateChildren(nodeId, !targetNode.hidden); // Start recursion from the toggled node

            return newNodes;
        });
    }, [edges, setNodes]);

    // Ensure nodes have correct handlers and properties
    useEffect(() => {
        setNodes((nds) => nds.map((node) => {
            const hasChildren = edges.some(e => e.source === node.id);

            // Check if we need to update data to avoid infinite loop
            const needsUpdate =
                (node.type === 'textNode' && !node.data.onChange) ||
                (node.type === 'textNode' && !node.data.onToggle) ||
                (node.type === 'textNode' && node.data.hasChildren !== hasChildren) ||
                (node.type === 'textNode' && node.data.expanded === undefined);

            if (needsUpdate) {
                return {
                    ...node,
                    data: {
                        ...node.data,
                        expanded: node.data.expanded ?? true, // Default true
                        hasChildren,
                        onToggle: toggleVisibility,
                        onChange: (newLabel) => {
                            setNodes((currentNodes) => currentNodes.map((n) => {
                                if (n.id === node.id) {
                                    return { ...n, data: { ...n.data, label: newLabel } };
                                }
                                return n;
                            }));
                        }
                    }
                };
            }
            return node;
        }));
    }, [toggleVisibility, edges, setNodes]);

    const getChildCount = (parentId) => {
        return edges.filter(e => e.source === parentId).length;
    };

    const createNode = useCallback((parentNode, isSibling = false) => {
        const id = `${Date.now()}`;
        let position = {
            x: Math.random() * 400 - 200,
            y: Math.random() * 400 - 200,
        };

        let sourceId = null;

        if (parentNode) {
            if (isSibling) {
                // Find the parent of the current node to add a sibling
                const parentEdge = edges.find(e => e.target === parentNode.id);
                if (parentEdge) {
                    sourceId = parentEdge.source;
                    const parentOfParent = nodes.find(n => n.id === sourceId);
                    const siblingCount = getChildCount(sourceId);

                    if (parentOfParent) {
                        position = {
                            x: parentOfParent.position.x + 250,
                            y: parentOfParent.position.y + (siblingCount * 60) - 30, // Offset based on count
                        };
                    }
                } else {
                    // No parent found, treat as new root or unconnected
                    position = { x: parentNode.position.x + 250, y: parentNode.position.y };
                }
            } else {
                // Add Child
                sourceId = parentNode.id;
                const childCount = getChildCount(parentNode.id);
                position = {
                    x: parentNode.position.x + 250,
                    y: parentNode.position.y + (childCount * 60) - 30, // Stack children vertically
                };
            }
        }

        const newNode = {
            id,
            position,
            data: {
                label: `Node ${nodes.length + 1}`,
                autoFocus: true,
                onChange: (newLabel) => {
                    setNodes((nds) =>
                        nds.map((node) => {
                            if (node.id === id) {
                                return { ...node, data: { ...node.data, label: newLabel } };
                            }
                            return node;
                        })
                    );
                }
            },
            type: 'textNode',
        };

        if (rfInstance) {
            rfInstance.setCenter(position.x, position.y, { zoom: 1, duration: 800 });
        }

        setNodes((nds) => nds.concat(newNode));

        if (sourceId) {
            setEdges((eds) => addEdge({
                source: sourceId,
                target: id,
            }, eds));
        }
    }, [nodes, edges, setNodes, setEdges, rfInstance]);

    const addChild = useCallback(() => {
        const selectedNode = nodes.find(n => n.selected);
        if (selectedNode) {
            createNode(selectedNode, false);
        } else {
            // Default behavior if nothing selected: add to last node as child
            const lastNode = nodes.length > 0 ? nodes[nodes.length - 1] : null;
            if (lastNode) createNode(lastNode, false);
            else createNode(null, false);
        }
    }, [createNode, nodes]);

    const addSibling = useCallback(() => {
        const selectedNode = nodes.find(n => n.selected);
        if (selectedNode) {
            createNode(selectedNode, true);
        } else {
            alert("Selecione um nó para adicionar um irmão.");
        }
    }, [createNode, nodes]);

    const deleteNode = useCallback(() => {
        const selectedNodes = nodes.filter(n => n.selected);
        if (selectedNodes.length > 0) {
            setNodes((nds) => nds.filter((n) => !n.selected));
            // Edges are automatically removed by ReactFlow when nodes are removed if connected
        } else {
            alert("Selecione um nó para excluir.");
        }
    }, [nodes, setNodes]);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.target.tagName === 'BUTTON') return; // Allow buttons to be pressed with Enter

            if (event.key === 'Tab') {
                event.preventDefault();
                addChild();
            } else if (event.key === 'Enter') {
                event.preventDefault();
                addSibling();
            } else if (event.key === 'Escape') {
                if (rfInstance) {
                    rfInstance.fitView({ padding: 0.2, duration: 800 });
                }
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [addChild, addSibling]);

    const onSave = useCallback(async () => {
        const mapName = prompt("Digite um nome para este mapa:", "Novo Mapa");
        if (!mapName) return;

        // Generate a unique ID (simple timestamp based for now)
        const mapId = Date.now().toString();

        // Clean up nodes before saving (remove functions like onChange)
        const cleanNodes = nodes.map(node => ({
            ...node,
            data: { label: node.data.label, expanded: node.data.expanded }
        }));

        const result = await saveMap(mapId, mapName, cleanNodes, edges);
        if (result.success) {
            alert('Mapa salvo com sucesso!');
        } else {
            alert('Falha ao salvar o mapa.');
        }
    }, [nodes, edges]);

    const onLoadClick = () => {
        setIsLoadModalOpen(true);
    };

    const handleLoadMap = useCallback(async (mapId) => {
        const data = await loadMap(mapId);
        if (data) {
            // Restore functionality to nodes
            const restoredNodes = data.nodes.map(node => ({
                ...node,
                data: {
                    ...node.data,
                    // Ensure defaults
                    expanded: node.data.expanded ?? true,
                    onChange: (newLabel) => {
                        setNodes((currentNodes) => currentNodes.map((n) => {
                            if (n.id === node.id) {
                                return { ...n, data: { ...n.data, label: newLabel } };
                            }
                            return n;
                        }));
                    }
                }
            }));
            setNodes(restoredNodes);
            setEdges(data.edges);
            setIsLoadModalOpen(false);
            if (rfInstance) {
                // Determine bounds? or just fit view after a short delay
                setTimeout(() => rfInstance.fitView(), 100);
            }
        } else {
            alert('Erro ao carregar o mapa.');
        }
    }, [setNodes, setEdges, rfInstance]);

    const onExport = useCallback(async () => {
        const start = confirm("Deseja exportar o mapa como PDF?");
        if (start) {
            const success = await downloadPdf(nodes, edges);
            if (success) {
                alert("PDF gerado com sucesso!");
            } else {
                alert("Erro ao gerar PDF.");
            }
        }
    }, [nodes, edges]);

    return (
        <div style={{ width: '100vw', height: '100vh' }}>
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                onInit={setRfInstance}
                deleteKeyCode="Delete"
                fitView
            >
                <Background />
                <Controls />
                <Panel position="top-right" style={{ display: 'flex', gap: '10px' }}>
                    <button
                        onClick={addChild}
                        style={buttonStyle}
                        title="Adicionar Filho (Tab)"
                    >
                        + Filho
                    </button>
                    <button
                        onClick={addSibling}
                        style={{ ...buttonStyle, background: '#8e44ad' }}
                        title="Adicionar Irmão (Enter)"
                    >
                        + Irmão
                    </button>
                    <button
                        onClick={deleteNode}
                        style={{ ...buttonStyle, background: '#dc3545' }}
                        title="Excluir Nó Selecionado (Delete)"
                    >
                        Excluir
                    </button>
                    <button
                        onClick={onSave}
                        style={{ ...buttonStyle, background: '#28a745' }}
                    >
                        Salvar
                    </button>
                    <button
                        onClick={onLoadClick}
                        style={{ ...buttonStyle, background: '#ffc107', color: '#000' }}
                    >
                        Carregar
                    </button>
                    <button
                        onClick={onExport}
                        style={{ ...buttonStyle, background: '#17a2b8' }}
                        title="Exportar como PDF"
                    >
                        PDF
                    </button>
                </Panel>
                {isLoadModalOpen && (
                    <LoadMapModal
                        onClose={() => setIsLoadModalOpen(false)}
                        onLoad={handleLoadMap}
                    />
                )}
            </ReactFlow>
        </div>
    );
};

const buttonStyle = {
    padding: '10px 20px',
    borderRadius: '8px',
    border: 'none',
    background: '#646cff',
    color: 'white',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '14px',
    boxShadow: '0 4px 6px rgba(0,0,0,0.2)'
};

export default MindMap;
