import type { ApiArea, ApiNode, ApiNodePayload, ApiNodeType } from './api';
import { getNodeDefinition, initialNodeConfig } from './components/node-catalog';
import type { NodeDefinition } from './components/node-catalog';
import type { NodeType } from './components/node-layout';

export type WorkflowNode = {
  id: number;
  apiId?: number;
  type: NodeType;
  config: Record<string, unknown>;
  position: { x: number; y: number };
};

export type Connection = {
  sourceId: number;
  sourceOutput: number;
  targetId: number;
};

export function getVisualType(type: ApiNodeType | NodeType): NodeType {
  if (type === 'trigger') return 'action';
  if (type === 'condition') return 'conditional';
  if (type === 'reaction') return 'reaction';
  return type;
}

export function getApiType(type: NodeType): ApiNodeType {
  if (type === 'action') return 'trigger';
  if (type === 'conditional') return 'condition';
  return 'reaction';
}

export function createWorkflowNode(
  id: number,
  definition: NodeDefinition,
  position: { x: number; y: number },
): WorkflowNode {
  return {
    id,
    type: getVisualType(definition.type),
    config: initialNodeConfig(definition),
    position,
  };
}

export function getNodeLabel(node: WorkflowNode): string {
  return getNodeDefinition(node.config.key, getApiType(node.type))?.name
    ?? (typeof node.config.key === 'string' ? node.config.key : 'Type inconnu');
}

export function buildWorkflow(area: ApiArea): {
  nodes: WorkflowNode[];
  connections: Connection[];
  nextId: number;
} {
  const apiNodes = [...area.nodes].sort((a, b) => a.position - b.position);
  const byId = new Map(apiNodes.map((node) => [node.id, node]));
  const depthCache = new Map<number, number>();

  function getDepth(node: ApiNode, path = new Set<number>()): number {
    const cached = depthCache.get(node.id);
    if (cached !== undefined) return cached;
    if (node.parent === null || path.has(node.id)) return 0;
    const parent = byId.get(node.parent);
    if (!parent) return 0;
    const nextPath = new Set(path).add(node.id);
    const depth = getDepth(parent, nextPath) + 1;
    depthCache.set(node.id, depth);
    return depth;
  }

  const rowsByDepth = new Map<number, number>();
  const nodes = apiNodes.map((node) => {
    const depth = getDepth(node);
    const row = rowsByDepth.get(depth) ?? 0;
    rowsByDepth.set(depth, row + 1);
    const config =
      node.config && typeof node.config === 'object' && !Array.isArray(node.config)
        ? node.config as Record<string, unknown>
        : { key: 'unknown', value: node.config };

    return {
      id: node.id,
      apiId: node.id,
      type: getVisualType(node.type),
      config,
      position: { x: 170 + depth * 190, y: 120 + row * 130 },
    };
  });

  const connections = apiNodes.flatMap((node) => {
    if (node.parent === null || !byId.has(node.parent)) return [];
    const parent = byId.get(node.parent);
    if (!parent) return [];
    return [{
      sourceId: parent.id,
      sourceOutput:
        parent.type === 'condition' && node.parent_outcome === 'false' ? 1 : 0,
      targetId: node.id,
    }];
  });

  return {
    nodes,
    connections,
    nextId: Math.max(0, ...nodes.map((node) => node.id)) + 1,
  };
}

export function orderWorkflowNodes(
  nodes: WorkflowNode[],
  connections: Connection[],
): WorkflowNode[] {
  const incoming = new Map(nodes.map((node) => [node.id, 0]));
  const outgoing = new Map<number, Connection[]>();

  for (const connection of connections) {
    const source = nodes.find((node) => node.id === connection.sourceId);
    const targetCount = incoming.get(connection.targetId);
    if (!source || targetCount === undefined) {
      throw new Error('Une connexion référence une node absente.');
    }
    if (targetCount > 0) {
      throw new Error('Une node ne peut avoir qu\'une seule node parente.');
    }
    if (connection.sourceOutput < 0 || connection.sourceOutput >= (source.type === 'conditional' ? 2 : 1)) {
      throw new Error('Une connexion utilise une sortie invalide.');
    }

    incoming.set(connection.targetId, targetCount + 1);
    outgoing.set(connection.sourceId, [...(outgoing.get(connection.sourceId) ?? []), connection]);
  }

  const queue = nodes.filter((node) => incoming.get(node.id) === 0);
  const ordered: WorkflowNode[] = [];

  while (queue.length) {
    const node = queue.shift();
    if (!node) continue;
    ordered.push(node);

    for (const connection of outgoing.get(node.id) ?? []) {
      const target = nodes.find((candidate) => candidate.id === connection.targetId);
      if (target) queue.push(target);
    }
  }

  if (ordered.length !== nodes.length) {
    throw new Error('Le graphe contient une boucle.');
  }

  const occupiedOutputs = new Set<string>();
  for (const connection of connections) {
    const key = `${connection.sourceId}:${connection.sourceOutput}`;
    if (occupiedOutputs.has(key)) {
      throw new Error('Chaque sortie ne peut être reliée qu\'à une seule node.');
    }
    occupiedOutputs.add(key);
  }

  return ordered;
}

export function serializeNode(
  node: WorkflowNode,
  position: number,
  parent: number | null,
  parentType: NodeType | null,
  parentOutput: number | null,
): ApiNodePayload {
  const type = getApiType(node.type);
  return {
    type,
    position,
    config: node.config,
    parent,
    parent_outcome: parentType !== 'conditional' || parentOutput === null
      ? null
      : parentOutput === 0 ? 'true' : 'false',
  };
}

export function getStaleApiNodes(area: ApiArea, nodes: WorkflowNode[]): ApiNode[] {
  const retained = new Set(nodes.flatMap((node) => node.apiId === undefined ? [] : [node.apiId]));
  const stale = area.nodes.filter((node) => !retained.has(node.id));
  const staleIds = new Set(stale.map((node) => node.id));
  const byId = new Map(area.nodes.map((node) => [node.id, node]));

  function getDepth(node: ApiNode, path = new Set<number>()): number {
    if (node.parent === null || !staleIds.has(node.parent) || path.has(node.id)) return 0;
    const parent = byId.get(node.parent);
    if (!parent) return 0;
    return getDepth(parent, new Set(path).add(node.id)) + 1;
  }

  return stale.sort((a, b) => getDepth(b) - getDepth(a));
}
