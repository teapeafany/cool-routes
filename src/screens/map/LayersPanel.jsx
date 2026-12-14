import { useApp } from '../../state/AppContext.jsx';
import { CloseButton, Toggle } from '../../components/ui';
import { Building2, BusFront, Droplet, TreePine } from '../../components/Icons';

const LAYERS = [
  { id: 'trees', label: 'Tree Shade', icon: <TreePine size={16} strokeWidth={1.6} /> },
  { id: 'fountains', label: 'Water Fountains', icon: <Droplet size={16} strokeWidth={1.6} /> },
  { id: 'transit', label: 'Transit Stops', icon: <BusFront size={16} strokeWidth={1.6} /> },
  { id: 'buildings', label: 'Buildings', icon: <Building2 size={16} strokeWidth={1.6} /> },
];

/**
 * Compact expanding overlay — swaps in for the preview sheet so layers
 * toggle without stacking a second full bottom sheet.
 */
export default function LayersPanel() {
  const { layers, setLayers, setOverlay } = useApp();
  return (
    <div className="plan-layers plan-layers--preview" role="dialog" aria-label="Show on map">
      <div className="plan-layers__head">
        <h2 className="t-sheet-title">Show on map</h2>
        <CloseButton onClick={() => setOverlay(null)} />
      </div>
      <p className="plan-layers__hint">Toggle layers on this route — the map updates live.</p>
      <div className="plan-layers__list">
        {LAYERS.map((l) => (
          <div className="layer-row" key={l.id}>
            <span className="layer-row__icon">{l.icon}</span>
            <span className="layer-row__label">{l.label}</span>
            <Toggle label={l.label} checked={layers[l.id]} onChange={(v) => setLayers((x) => ({ ...x, [l.id]: v }))} />
          </div>
        ))}
      </div>
    </div>
  );
}
