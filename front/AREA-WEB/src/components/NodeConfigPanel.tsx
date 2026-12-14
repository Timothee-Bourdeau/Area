import { useState } from 'react';
import Button from './Button';
import { getApiType } from '../workflow-model';
import type { WorkflowNode } from '../workflow-model';
import { getNodeDefinition, validateNodeConfig } from './node-catalog';
import type { ConfigField } from './node-catalog';
import './NodeConfigPanel.css';

type NodeConfigPanelProps = {
  node: WorkflowNode;
  onChange: (config: Record<string, unknown>) => void;
  onDelete: () => void;
  onClose: () => void;
};

function NodeConfigPanel({ node, onChange, onDelete, onClose }: NodeConfigPanelProps) {
  const definition = getNodeDefinition(node.config.key, getApiType(node.type));
  const [configText, setConfigText] = useState(() => JSON.stringify(node.config, null, 2));
  const [jsonError, setJsonError] = useState('');
  const validationError = validateNodeConfig(definition, node.config);

  function changeField(field: ConfigField, value: unknown) {
    onChange({ ...node.config, [field.name]: value });
  }

  function changeUnknownConfig(value: string) {
    setConfigText(value);
    try {
      const parsed: unknown = JSON.parse(value);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setJsonError('La configuration doit être un objet JSON.');
        return;
      }
      const config = parsed as Record<string, unknown>;
      if (typeof config.key !== 'string' || !config.key.trim()) {
        setJsonError('La configuration doit contenir une clé « key ».');
        return;
      }
      setJsonError('');
      onChange(config);
    } catch {
      setJsonError('JSON invalide.');
    }
  }

  return (
    <aside className="node-config-panel" aria-label="Configuration de la node">
      <header className="node-config-panel__header">
        <div>
          <p>CONFIGURATION</p>
          <h2>{definition?.name ?? String(node.config.key ?? 'Type inconnu')}</h2>
        </div>
        <button className="node-config-panel__close" type="button" onClick={onClose} aria-label="Fermer">
          ×
        </button>
      </header>

      <p className="node-config-panel__description">
        {definition?.description ?? 'Définition non reconnue. Vous pouvez modifier sa configuration JSON.'}
      </p>

      {definition ? (
        <div className="node-config-panel__fields">
          {definition.configFields.map((field) => {
            const value = node.config[field.name] ?? field.default ?? '';
            return (
              <label className="node-config-panel__field" key={field.name}>
                <span>{field.label}{field.required === false ? ' (facultatif)' : ''}</span>
                {field.options ? (
                  <select
                    value={String(value)}
                    onChange={(event) => changeField(field, event.target.value)}
                  >
                    {field.options.map((option) => (
                      <option value={option} key={option}>{option}</option>
                    ))}
                  </select>
                ) : field.type === 'boolean' ? (
                  <input
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(event) => changeField(field, event.target.checked)}
                  />
                ) : field.type === 'string_list' ? (
                  <textarea
                    rows={4}
                    value={Array.isArray(value) ? value.join('\n') : ''}
                    placeholder="Une valeur par ligne"
                    onChange={(event) =>
                      changeField(
                        field,
                        event.target.value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
                      )
                    }
                  />
                ) : field.name === 'message' ? (
                  <textarea
                    rows={5}
                    value={String(value)}
                    onChange={(event) => changeField(field, event.target.value)}
                  />
                ) : (
                  <input
                    type={field.type === 'integer' ? 'number' : 'text'}
                    value={String(value)}
                    onChange={(event) =>
                      changeField(
                        field,
                        field.type === 'integer'
                          ? event.target.value === '' ? '' : Number(event.target.value)
                          : event.target.value,
                      )
                    }
                  />
                )}
                <small>{field.description}</small>
              </label>
            );
          })}
          {definition.configFields.length === 0 && (
            <p className="node-config-panel__hint">Aucune option à configurer.</p>
          )}
        </div>
      ) : (
        <label className="node-config-panel__field">
          <span>Configuration JSON</span>
          <textarea
            rows={14}
            spellCheck={false}
            value={configText}
            onChange={(event) => changeUnknownConfig(event.target.value)}
          />
          {jsonError && <small className="node-config-panel__error">{jsonError}</small>}
        </label>
      )}

      {validationError && <p className="node-config-panel__error">{validationError}</p>}
      <Button variant="danger" onClick={onDelete}>Supprimer la node</Button>
    </aside>
  );
}

export default NodeConfigPanel;
