export type NodeType = 'action' | 'conditional' | 'reaction';

export function getNodeDimensions(type: NodeType) {
  return {
    outputs: type === 'conditional' ? 2 : 1,
    height: 96,
    width: 120,
  };
}
