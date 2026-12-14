import { useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import type { ApiArea } from '../api';
import AddNodeMenu from './AddNodeMenu';
import AreaToolbar from './AreaToolbar';
import Node from './node';
import NodeConfigPanel from './NodeConfigPanel';
import { getNodeDefinition, validateNodeConfig } from './node-catalog';
import type { NodeDefinition } from './node-catalog';
import { getNodeDimensions } from './node-layout';
import './AreaBuilder.css';
import {
  buildWorkflow,
  createWorkflowNode,
  getApiType,
  getNodeLabel,
  getStaleApiNodes,
  orderWorkflowNodes,
  serializeNode,
} from '../workflow-model';
import type { Connection, WorkflowNode } from '../workflow-model';

type AreaBuilderProps = {
  token: string;
  onLogout: () => void;
};

function AreaBuilder({ token, onLogout }: AreaBuilderProps) {
  const [areas, setAreas] = useState<ApiArea[]>([]);
  const [loadedArea, setLoadedArea] = useState<ApiArea | null>(null);
  const [areaId, setAreaId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [nodes, setNodes] = useState<WorkflowNode[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [pendingConnection, setPendingConnection] = useState<{
    sourceId: number;
    sourceOutput: number;
  } | null>(null);
  const [nextId, setNextId] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [runPayload, setRunPayload] = useState('{}');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let active = true;
    api.listAreas(token)
      .then((result) => {
        if (active) setAreas(result);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 401) {
          onLogout();
          return;
        }

        setError(reason instanceof Error ? reason.message : 'Impossible de charger les AREA.');
      });

    return () => {
      active = false;
    };
  }, [token, onLogout]);

  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const selectedNode = selectedNodeId === null ? undefined : nodesById.get(selectedNodeId);

  function resetEditor() {
    setLoadedArea(null);
    setAreaId(null);
    setName('');
    setDescription('');
    setEnabled(true);
    setNodes([]);
    setConnections([]);
    setSelectedNodeId(null);
    setPendingConnection(null);
    setNextId(1);
    setRunPayload('{}');
    setDirty(false);
    setError('');
    setMessage('');
  }

  function startNewArea() {
    if (dirty && !window.confirm('Abandonner les modifications non enregistrées ?')) return;
    resetEditor();
  }

  async function selectArea(selectedAreaId: number) {
    if (dirty && !window.confirm('Abandonner les modifications non enregistrées ?')) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const area = await api.getArea(token, selectedAreaId);
      const graph = buildWorkflow(area);
      setLoadedArea(area);
      setAreaId(area.id);
      setName(area.name);
      setDescription(area.description);
      setEnabled(area.enabled);
      setNodes(graph.nodes);
      setConnections(graph.connections);
      setNextId(graph.nextId);
      setSelectedNodeId(null);
      setPendingConnection(null);
      setDirty(false);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) onLogout();
      setError(reason instanceof Error ? reason.message : 'Impossible de charger cette AREA.');
    } finally {
      setBusy(false);
    }
  }

  function addNode(definition: NodeDefinition) {
    if (definition.type === 'trigger' && nodes.some((node) => node.type === 'action')) {
      setError('Une AREA ne peut avoir qu\'un seul déclencheur.');
      return;
    }
    const node = createWorkflowNode(nextId, definition, {
      x: 390 + (nodes.length % 3) * 145,
      y: 120 + Math.floor(nodes.length / 3) * 130,
    });
    setNodes((current) => [...current, node]);
    setNextId((current) => current + 1);
    setSelectedNodeId(node.id);
    setDirty(true);
    setError('');
    setMessage('');
  }

  function deleteNode(nodeId: number) {
    setNodes((current) => current.filter((node) => node.id !== nodeId));
    setConnections((current) =>
      current.filter((connection) => connection.sourceId !== nodeId && connection.targetId !== nodeId),
    );
    setSelectedNodeId(null);
    setPendingConnection(null);
    setDirty(true);
  }

  function startConnection(sourceId: number, sourceOutput: number) {
    const source = nodesById.get(sourceId);
    if (!source) return;
    const alreadyUsed = connections.some(
      (connection) => connection.sourceId === sourceId && connection.sourceOutput === sourceOutput,
    );
    if (alreadyUsed) return;
    setPendingConnection((current) =>
      current?.sourceId === sourceId && current.sourceOutput === sourceOutput
        ? null
        : { sourceId, sourceOutput },
    );
  }

  function endConnection(targetId: number) {
    if (!pendingConnection || pendingConnection.sourceId === targetId) return;
    if (connections.some((connection) => connection.targetId === targetId)) return;
    setConnections((current) => [...current, { ...pendingConnection, targetId }]);
    setPendingConnection(null);
    setDirty(true);
    setError('');
  }

  function updateNodeConfig(nodeId: number, config: Record<string, unknown>) {
    setNodes((current) =>
      current.map((node) => node.id === nodeId ? { ...node, config } : node),
    );
    setDirty(true);
  }

  function connectionPoints(connection: Connection) {
    const source = nodesById.get(connection.sourceId);
    const target = nodesById.get(connection.targetId);
    if (!source || !target) return null;

    const { outputs, height, width } = getNodeDimensions(source.type);
    const targetHeight = getNodeDimensions(target.type).height;
    return {
      x1: source.position.x + width + 15,
      y1: source.position.y + ((connection.sourceOutput + 1) * height) / (outputs + 1),
      x2: target.position.x - 1,
      y2: target.position.y + targetHeight / 2,
    };
  }

  async function saveArea() {
    setError('');
    setMessage('');

    let orderedNodes: WorkflowNode[];
    try {
      orderedNodes = orderWorkflowNodes(nodes, connections);
      for (const node of orderedNodes) {
        const validationError = validateNodeConfig(
          getNodeDefinition(node.config.key, getApiType(node.type)),
          node.config,
        );
        if (validationError) throw new Error(validationError);
      }
      if (orderedNodes.length) {
        const roots = orderedNodes.filter(
          (node) => !connections.some((connection) => connection.targetId === node.id),
        );
        if (roots.length !== 1 || roots[0]?.type !== 'action') {
          throw new Error('Le graphe doit partir d\'un unique déclencheur.');
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Le graphe ne peut pas être enregistré.');
      return;
    }

    setBusy(true);
    let targetArea = loadedArea;
    try {
      if (areaId === null) {
        targetArea = await api.createArea(token, { name: name.trim(), description: description.trim(), enabled });
        setAreaId(targetArea.id);
        setLoadedArea(targetArea);
      } else {
        targetArea = await api.updateArea(token, areaId, {
          name: name.trim(),
          description: description.trim(),
          enabled,
        });
        setLoadedArea(targetArea);
      }

      if (!targetArea) throw new Error('Impossible de retrouver l\'AREA à enregistrer.');
      const oldArea = loadedArea ?? targetArea;
      const apiIds = new Map<number, number>();

      for (const [position, node] of orderedNodes.entries()) {
        const parentConnection = connections.find((connection) => connection.targetId === node.id);
        const parentNode = parentConnection ? nodesById.get(parentConnection.sourceId) : undefined;
        const parentId = parentNode ? apiIds.get(parentNode.id) : null;
        if (parentNode && parentId === undefined) {
          throw new Error('La node parente doit être enregistrée avant sa node enfant.');
        }

        const payload = serializeNode(
          node,
          position,
          parentId ?? null,
          parentNode?.type ?? null,
          parentConnection?.sourceOutput ?? null,
        );
        const result = node.apiId === undefined
          ? await api.createNode(token, targetArea.id, payload)
          : await api.updateNode(token, targetArea.id, node.apiId, payload);
        apiIds.set(node.id, result.id);
        setNodes((current) =>
          current.map((item) => item.id === node.id ? { ...item, apiId: result.id } : item),
        );
      }

      for (const staleNode of getStaleApiNodes(oldArea, nodes)) {
        await api.deleteNode(token, targetArea.id, staleNode.id);
      }

      const savedArea = await api.getArea(token, targetArea.id);
      setLoadedArea(savedArea);
      setAreas((current) => [
        savedArea,
        ...current.filter((area) => area.id !== savedArea.id),
      ]);
      setDirty(false);
      setMessage(`« ${savedArea.name} » a été enregistrée.`);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) onLogout();
      setError(reason instanceof Error ? reason.message : 'Impossible d\'enregistrer cette AREA.');
    } finally {
      setBusy(false);
    }
  }

  async function deleteArea() {
    if (areaId === null || !window.confirm(`Supprimer « ${name} » et toutes ses nodes ?`)) return;
    setBusy(true);
    setError('');
    try {
      await api.deleteArea(token, areaId);
      setAreas((current) => current.filter((area) => area.id !== areaId));
      resetEditor();
      setMessage('AREA supprimée.');
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) onLogout();
      setError(reason instanceof Error ? reason.message : 'Impossible de supprimer cette AREA.');
    } finally {
      setBusy(false);
    }
  }

  async function runArea() {
    if (areaId === null) return;
    setError('');
    setMessage('');

    let payload: unknown;
    try {
      payload = JSON.parse(runPayload);
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new Error('Les données de test doivent être un objet JSON.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'JSON invalide.');
      return;
    }

    setBusy(true);
    try {
      const result = await api.runArea(token, areaId, payload as Record<string, unknown>);
      setMessage(
        Array.isArray(result.executed)
          ? result.executed.length
            ? `Réactions exécutées : ${result.executed.join(', ')}`
            : 'Exécution terminée, aucune réaction déclenchée.'
          : result.executed
            ? 'AREA déclenchée.'
            : 'Aucune réaction déclenchée.',
      );
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) onLogout();
      setError(reason instanceof Error ? reason.message : 'Impossible d\'exécuter cette AREA.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="workflow-canvas">
      <AreaToolbar
        areas={areas}
        areaId={areaId}
        name={name}
        description={description}
        enabled={enabled}
        runPayload={runPayload}
        busy={busy}
        dirty={dirty}
        message={message}
        error={error}
        onSelect={(id) => void selectArea(id)}
        onNew={startNewArea}
        onChangeName={(value) => { setName(value); setDirty(true); }}
        onChangeDescription={(value) => { setDescription(value); setDirty(true); }}
        onChangeEnabled={(value) => { setEnabled(value); setDirty(true); }}
        onChangeRunPayload={setRunPayload}
        onSave={() => void saveArea()}
        onDelete={() => void deleteArea()}
        onRun={() => void runArea()}
        onLogout={onLogout}
      />

      <AddNodeMenu onAdd={addNode} />

      <svg className="workflow-connections" aria-hidden="true">
        {connections.map((connection) => {
          const points = connectionPoints(connection);
          return points
            ? <line className="workflow-connection" key={`${connection.sourceId}-${connection.sourceOutput}-${connection.targetId}`} {...points} />
            : null;
        })}
      </svg>

      {nodes.map((node) => (
        <Node
          key={node.id}
          id={node.id}
          type={node.type}
          label={getNodeLabel(node)}
          position={node.position}
          selected={node.id === selectedNodeId}
          connectionPending={pendingConnection?.sourceId === node.id}
          connectedOutputs={connections
            .filter((connection) => connection.sourceId === node.id)
            .map((connection) => connection.sourceOutput)}
          onPositionChange={(position) => {
            setNodes((current) =>
              current.map((item) => item.id === node.id ? { ...item, position } : item),
            );
          }}
          onSelect={setSelectedNodeId}
          onConnectionStart={startConnection}
          onConnectionEnd={endConnection}
        />
      ))}

      {selectedNode && (
        <NodeConfigPanel
          key={selectedNode.id}
          node={selectedNode}
          onChange={(config) => updateNodeConfig(selectedNode.id, config)}
          onDelete={() => deleteNode(selectedNode.id)}
          onClose={() => setSelectedNodeId(null)}
        />
      )}

      {dirty && areaId !== null && (
        <p className="area-builder__dirty" aria-live="polite">
          Modifications non enregistrées
        </p>
      )}
    </main>
  );
}

export default AreaBuilder;
