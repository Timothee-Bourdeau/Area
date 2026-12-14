import type { ApiNodeType } from '../api';

export type ConfigFieldType = 'string' | 'integer' | 'boolean' | 'string_list';

export type ConfigField = {
  name: string;
  label: string;
  type: ConfigFieldType;
  description: string;
  required?: boolean;
  default?: string | number | boolean;
  options?: string[];
};

export type NodeDefinition = {
  key: string;
  type: ApiNodeType;
  name: string;
  description: string;
  configFields: ConfigField[];
};

export const NODE_CATALOG: NodeDefinition[] = [
  {
    key: 'manual',
    type: 'trigger',
    name: 'Déclenchement manuel',
    description: 'Lance l\'AREA à la demande avec des données JSON.',
    configFields: [],
  },
  {
    key: 'condition.compare',
    type: 'condition',
    name: 'Comparer une valeur',
    description: 'Compare un champ du contenu reçu par le déclencheur.',
    configFields: [
      {
        name: 'field',
        label: 'Champ à vérifier',
        type: 'string',
        description: 'Chemin du champ, par exemple order.status.',
      },
      {
        name: 'operator',
        label: 'Opérateur',
        type: 'string',
        description: 'Comparaison à effectuer.',
        options: ['equals', 'not_equals'],
        default: 'equals',
      },
      {
        name: 'value',
        label: 'Valeur attendue',
        type: 'string',
        description: 'Valeur utilisée pour la comparaison.',
      },
    ],
  },
  {
    key: 'email.send',
    type: 'reaction',
    name: 'Envoyer un e-mail',
    description: 'Envoie une notification par e-mail.',
    configFields: [
      {
        name: 'recipients',
        label: 'Destinataires',
        type: 'string_list',
        description: 'Une adresse e-mail par ligne.',
      },
      {
        name: 'subject',
        label: 'Objet',
        type: 'string',
        description: 'Objet du message.',
        required: false,
        default: 'AREA notification',
      },
      {
        name: 'message',
        label: 'Message',
        type: 'string',
        description: 'Contenu du message.',
      },
    ],
  },
];

export function getNodeDefinition(
  key: unknown,
  type?: ApiNodeType,
): NodeDefinition | undefined {
  return NODE_CATALOG.find(
    (definition) => definition.key === key && (!type || definition.type === type),
  );
}

export function initialNodeConfig(definition: NodeDefinition): Record<string, unknown> {
  return Object.fromEntries([
    ['key', definition.key],
    ...definition.configFields
      .filter((field) => field.default !== undefined)
      .map((field) => [field.name, field.default]),
  ]);
}

export function validateNodeConfig(
  definition: NodeDefinition | undefined,
  config: Record<string, unknown>,
): string | null {
  if (typeof config.key !== 'string' || !config.key.trim()) {
    return 'La configuration doit contenir une clé « key ».';
  }
  if (!definition) return null;

  for (const field of definition.configFields) {
    const value = config[field.name];
    if (field.required !== false) {
      if (field.type === 'string_list' && (!Array.isArray(value) || value.length === 0)) {
        return `Le champ « ${field.label} » est obligatoire.`;
      }
      if (field.type !== 'string_list' && (value === undefined || value === null || value === '')) {
        return `Le champ « ${field.label} » est obligatoire.`;
      }
    }

    if (field.type === 'integer' && value !== undefined && !Number.isInteger(value)) {
      return `Le champ « ${field.label} » doit être un nombre entier.`;
    }
    if (field.type === 'boolean' && value !== undefined && typeof value !== 'boolean') {
      return `Le champ « ${field.label} » doit être vrai ou faux.`;
    }
    if (
      field.type === 'string_list' &&
      value !== undefined &&
      (!Array.isArray(value) || value.some((item) => typeof item !== 'string'))
    ) {
      return `Le champ « ${field.label} » doit contenir une liste de textes.`;
    }
  }
  return null;
}
