import Button from './Button';
import type { ApiArea } from '../api';
import './AreaToolbar.css';

type AreaToolbarProps = {
  areas: ApiArea[];
  areaId: number | null;
  name: string;
  description: string;
  enabled: boolean;
  runPayload: string;
  busy: boolean;
  message: string;
  error: string;
  onSelect: (areaId: number) => void;
  onNew: () => void;
  onChangeName: (name: string) => void;
  onChangeDescription: (description: string) => void;
  onChangeEnabled: (enabled: boolean) => void;
  onChangeRunPayload: (payload: string) => void;
  onSave: () => void;
  onDelete: () => void;
  onRun: () => void;
  onLogout: () => void;
  dirty: boolean;
};

function AreaToolbar({
  areas,
  areaId,
  name,
  description,
  enabled,
  runPayload,
  busy,
  dirty,
  message,
  error,
  onSelect,
  onNew,
  onChangeName,
  onChangeDescription,
  onChangeEnabled,
  onChangeRunPayload,
  onSave,
  onDelete,
  onRun,
  onLogout,
}: AreaToolbarProps) {
  return (
    <section className="area-toolbar" aria-label="Gestion de l'AREA">
      <header className="area-toolbar__header">
        <div>
          <p>AREA BUILDER</p>
          <h1>Mes automatisations</h1>
        </div>
        <Button onClick={onLogout}>Déconnexion</Button>
      </header>

      <div className="area-toolbar__area-select">
        <label htmlFor="area-select">AREA enregistrées</label>
        <select
          id="area-select"
          value={areaId ?? ''}
          onChange={(event) => {
            if (event.target.value) onSelect(Number(event.target.value));
          }}
        >
          <option value="">Nouvelle AREA</option>
          {areas.map((area) => (
            <option key={area.id} value={area.id}>{area.name}</option>
          ))}
        </select>
        <Button onClick={onNew}>Nouvelle</Button>
      </div>

      <label className="area-toolbar__field">
        Nom
        <input
          maxLength={100}
          required
          value={name}
          onChange={(event) => onChangeName(event.target.value)}
          placeholder="Nom de l'automatisation"
        />
      </label>

      <label className="area-toolbar__field">
        Description
        <textarea
          required
          rows={2}
          value={description}
          onChange={(event) => onChangeDescription(event.target.value)}
          placeholder="Description"
        />
      </label>

      <label className="area-toolbar__enabled">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onChangeEnabled(event.target.checked)}
        />
        AREA active
      </label>

      <div className="area-toolbar__actions">
        <Button variant="primary" disabled={busy || !name.trim() || !description.trim()} onClick={onSave}>
          {busy ? 'Enregistrement…' : 'Enregistrer'}
        </Button>
        <Button disabled={busy || areaId === null} onClick={onDelete}>Supprimer</Button>
      </div>

      <label className="area-toolbar__field">
        Données de test (JSON)
        <textarea
          rows={3}
          spellCheck={false}
          value={runPayload}
          onChange={(event) => onChangeRunPayload(event.target.value)}
        />
      </label>
      <Button disabled={busy || areaId === null || !enabled || dirty} onClick={onRun}>
        {busy ? 'Patientez…' : 'Exécuter'}
      </Button>
      {dirty && <small>Enregistrez avant d'exécuter.</small>}

      {(message || error) && (
        <p className={`area-toolbar__status${error ? ' is-error' : ''}`} role="status">
          {error || message}
        </p>
      )}
    </section>
  );
}

export default AreaToolbar;
