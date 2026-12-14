import { CornerDownLeft, Delete, Mic, Smile } from '../../components/Icons';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** iOS keyboard visual that actually types (physical keyboard works too). */
export default function Keyboard({ onKey, onBackspace, onReturn }) {
  const press = (fn) => (e) => {
    e.preventDefault();
    fn();
  };
  return (
    <div className="kb" onMouseDown={(e) => e.preventDefault()}>
      <div className="kb__row">
        {ROWS[0].split('').map((k) => (
          <button key={k} className="kb__key" onPointerDown={press(() => onKey(k))}>{k}</button>
        ))}
      </div>
      <div className="kb__row kb__row--inset">
        {ROWS[1].split('').map((k) => (
          <button key={k} className="kb__key" onPointerDown={press(() => onKey(k))}>{k}</button>
        ))}
      </div>
      <div className="kb__row">
        <button className="kb__key kb__key--fn kb__key--shift" aria-label="Shift">
          <svg width="20" height="18" viewBox="0 0 20 18"><path d="M10 1 1 10h5v7h8v-7h5z" fill="currentColor" /></svg>
        </button>
        {ROWS[2].split('').map((k) => (
          <button key={k} className="kb__key" onPointerDown={press(() => onKey(k))}>{k}</button>
        ))}
        <button className="kb__key kb__key--fn kb__key--del" aria-label="Delete" onPointerDown={press(onBackspace)}>
          <Delete size={20} strokeWidth={1.6} />
        </button>
      </div>
      <div className="kb__row">
        <button className="kb__key kb__key--fn kb__key--num">123</button>
        <button className="kb__key kb__key--space" onPointerDown={press(() => onKey(' '))} aria-label="Space" />
        <button className="kb__key kb__key--fn kb__key--ret" aria-label="Return" onPointerDown={press(onReturn)}>
          <CornerDownLeft size={20} strokeWidth={1.6} />
        </button>
      </div>
      <div className="kb__bottom">
        <Smile size={26} strokeWidth={1.5} />
        <Mic size={22} strokeWidth={1.6} />
      </div>
    </div>
  );
}
