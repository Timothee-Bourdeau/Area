import Button from './Button';
import { NODE_CATALOG } from './node-catalog';
import type { NodeDefinition } from './node-catalog';
import './AddNodeMenu.css';

type AddNodeMenuProps = {
  onAdd: (definition: NodeDefinition) => void;
};

const typeLabels = {
  trigger: 'Déclencheur',
  condition: 'Condition',
  reaction: 'Réaction',
} as const;

function AddNodeMenu({ onAdd }: AddNodeMenuProps) {
  return (
    <div className="add-node-menu">
      <details className="add-node-menu__details">
        <summary className="add-node-menu__trigger">
          <span aria-hidden="true">+</span>
          Ajouter une node
        </summary>
        <div className="add-node-menu__panel">
          {NODE_CATALOG.map((definition) => (
            <Button
              key={definition.key}
              className="add-node-menu__option"
              onClick={(event) => {
                onAdd(definition);
                const menu = event.currentTarget.closest('details');
                if (menu) menu.open = false;
              }}
            >
              <span>{typeLabels[definition.type]}</span>
              <strong>{definition.name}</strong>
            </Button>
          ))}
        </div>
      </details>
    </div>
  );
}

export default AddNodeMenu;
