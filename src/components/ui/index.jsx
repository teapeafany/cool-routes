import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, X } from '../Icons';
import './ui.css';

export function Button({ variant = 'primary', size = 'lg', icon, iconRight, className = '', children, ...rest }) {
  return (
    <button className={`btn btn--${variant} btn--${size} ${className}`} {...rest}>
      {icon}
      <span>{children}</span>
      {iconRight}
    </button>
  );
}

export function IconCircle({ children, className = '', label, ...rest }) {
  return (
    <button className={`icon-circle ${className}`} aria-label={label} {...rest}>
      {children}
    </button>
  );
}

export function BackButton({ onClick, className = '' }) {
  return (
    <button className={`back-btn ${className}`} onClick={onClick} aria-label="Back">
      <ChevronLeft size={18} strokeWidth={1.8} />
    </button>
  );
}

export function CloseButton({ onClick, className = '' }) {
  return (
    <button className={`close-btn ${className}`} onClick={onClick} aria-label="Close">
      <X size={18} strokeWidth={1.7} />
    </button>
  );
}

export function Chip({ selected, icon, children, className = '', ...rest }) {
  return (
    <button className={`chip ${selected ? 'is-selected' : ''} ${className}`} aria-pressed={!!selected} {...rest}>
      {icon}
      <span>{children}</span>
    </button>
  );
}

export function Field({ label, icon, onIconClick, className = '', ...input }) {
  return (
    <label className={`field ${className}`}>
      {label && <span className="field__label">{label}</span>}
      <span className="field__box">
        <input className="field__input" {...input} />
        {icon && (
          <button type="button" className="field__icon" onClick={onIconClick} tabIndex={onIconClick ? 0 : -1}>
            {icon}
          </button>
        )}
      </span>
    </label>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle__knob" />
    </button>
  );
}

export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`segmented ${className}`} role="radiogroup">
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          className={`segmented__opt ${value === o.value ? 'is-on' : ''}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Progress({ step, total = 2 }) {
  return (
    <div className="progress" aria-label={`Step ${step + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`progress__seg ${i === step ? 'is-on' : ''}`} />
      ))}
    </div>
  );
}

/**
 * Bottom sheet. `height` is the sheet height in px (from the Figma frame).
 * Draggable via the grabber when `draggable`; `peek` = collapsed height.
 */
export function Sheet({ children, height, className = '', grabber = false, draggable = false, peek = 150, onDismiss, style }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drag, setDrag] = useState(0);
  const start = useRef(null);

  const onDown = (e) => {
    if (!draggable) return;
    start.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e) => {
    if (start.current == null) return;
    const scale = e.currentTarget.getBoundingClientRect().height / e.currentTarget.offsetHeight || 1;
    setDrag((e.clientY - start.current) / scale);
  };
  const onUp = () => {
    if (start.current == null) return;
    start.current = null;
    if (!collapsed && drag > 60) setCollapsed(true);
    else if (collapsed && drag < -40) setCollapsed(false);
    else if (!collapsed && drag > height - 40 && onDismiss) onDismiss();
    setDrag(0);
  };

  const base = collapsed ? height - peek : 0;
  const offset = Math.max(collapsed ? -base : 0, base + drag);
  return (
    <div
      className={`sheet ${drag ? 'is-dragging' : ''} ${className}`}
      style={{ height, transform: `translateY(${offset}px)`, ...style }}
    >
      {grabber && (
        <div
          className="sheet__grab"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onClick={() => draggable && !drag && setCollapsed((c) => !c)}
        >
          <span />
        </div>
      )}
      {children}
    </div>
  );
}

/** iOS-style alert (location permission, missing fields) */
export function IOSAlert({ title, message, actions }) {
  return (
    <div className="ios-alert-backdrop">
      <div className="ios-alert" role="alertdialog" aria-label={title}>
        <div className="ios-alert__body">
          <p className="ios-alert__title">{title}</p>
          {message && <p className="ios-alert__msg">{message}</p>}
        </div>
        <div className="ios-alert__actions">
          {actions.map((a) => (
            <button key={a.label} className={`ios-alert__btn ${a.destructive ? 'is-destructive' : ''}`} onClick={a.onClick}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 1800);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div className="toast" role="status" key={message}>
      {message}
    </div>
  );
}
