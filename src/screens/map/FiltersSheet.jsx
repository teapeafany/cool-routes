import { useApp } from '../../state/AppContext.jsx';
import { CloseButton, Segmented, Sheet, Toggle } from '../../components/ui';
import { Building2, BusFront, Droplet, TreePine } from '../../components/Icons';
import sat from '../../assets/thumb-satellite.png';

const STYLES = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'satellite', label: 'Satellite' },
];
const LAYERS = [
  { id: 'trees', label: 'Tree Shade', icon: <TreePine size={16} strokeWidth={1.6} /> },
  { id: 'fountains', label: 'Water Fountains', icon: <Droplet size={16} strokeWidth={1.6} /> },
  { id: 'transit', label: 'Transit Stops', icon: <BusFront size={16} strokeWidth={1.6} /> },
  { id: 'buildings', label: 'Buildings', icon: <Building2 size={16} strokeWidth={1.6} /> },
];

/** Mini rendered thumbnails for Light / Dark (Satellite uses the Figma image) */
function StyleThumb({ id }) {
  if (id === 'satellite') return <img className="style-card__img" src={sat} alt="" />;
  const dark = id === 'dark';
  const block = dark ? '#3a3a3a' : '#faf5f3';
  const street = dark ? '#262626' : '#fff';
  const trees = [[14, 22], [18, 26], [56, 30], [60, 33], [75, 48], [80, 52], [30, 52], [34, 56], [27, 55], [84, 22], [88, 22]];
  return (
    <svg className="style-card__img" viewBox="0 0 90 68" preserveAspectRatio="xMidYMid slice">
      <rect width="90" height="68" fill={street} />
      {[[0, 0, 24, 30], [30, 0, 26, 30], [62, 0, 28, 30], [0, 36, 24, 32], [30, 36, 26, 32], [62, 36, 28, 32]].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="2" fill={block} />
      ))}
      {trees.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.6" fill="#5aa3a6" />
      ))}
      <circle cx="66" cy="33" r="7" fill="rgba(243,112,33,0.18)" />
      <circle cx="66" cy="33" r="2.4" fill="#f37021" stroke="#fff" strokeWidth="1" />
    </svg>
  );
}

export default function FiltersSheet() {
  const { settings, setSettings, layers, setLayers, setOverlay } = useApp();
  const set = (k) => (v) => setSettings((s) => ({ ...s, [k]: v }));
  return (
    <>
      <div className="scrim" onClick={() => setOverlay(null)} />
      <Sheet height={700} className="filters">
        <div className="sheet-head">
          <h2 className="t-sheet-title">Map filters</h2>
          <CloseButton onClick={() => setOverlay(null)} />
        </div>
        <div className="sheet-body">
          <p className="t-section filters__label">Units</p>
          <div className="filters__units">
            <Segmented value={settings.dist} onChange={set('dist')} options={[{ value: 'mi', label: 'mi' }, { value: 'km', label: 'km' }]} />
            <Segmented value={settings.temp} onChange={set('temp')} options={[{ value: 'F', label: '°F' }, { value: 'C', label: '°C' }]} />
          </div>

          <p className="t-section filters__label">Map style</p>
          <div className="filters__styles">
            {STYLES.map((s) => (
              <button key={s.id} className={`style-card ${settings.mapStyle === s.id ? 'is-on' : ''}`} onClick={() => set('mapStyle')(s.id)}>
                <StyleThumb id={s.id} />
                <span>{s.label}</span>
              </button>
            ))}
          </div>

          <p className="t-section filters__label">Show on map</p>
          <div className="filters__layers">
            {LAYERS.map((l) => (
              <div className="layer-row" key={l.id}>
                <span className="layer-row__icon">{l.icon}</span>
                <span className="layer-row__label">{l.label}</span>
                <Toggle label={l.label} checked={layers[l.id]} onChange={(v) => setLayers((x) => ({ ...x, [l.id]: v }))} />
              </div>
            ))}
          </div>

          <p className="filters__boundary-note">
            The dark outline is the Cool Routes service area. Outside it, the map is greyed out — routes stay inside the boundary.
          </p>
        </div>
      </Sheet>
    </>
  );
}
