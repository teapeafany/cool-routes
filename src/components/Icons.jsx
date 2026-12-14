/**
 * Icons. Custom glyphs where the Figma icon isn't in Lucide; everything else
 * re-exported from lucide-react so it can be swapped for Figma components later.
 */
export {
  ChevronLeft,
  X,
  Search,
  Mail,
  Eye,
  EyeOff,
  Sun,
  Moon,
  TreePine,
  Hourglass,
  Droplet,
  Building2,
  Map as MapIcon,
  Bookmark,
  Calendar,
  LocateFixed,
  Plus,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  MapPin,
  CircleCheck,
  Thermometer,
  Star,
  Bike,
  Undo2,
  Redo2,
  LogOut,
  RotateCcw,
  Delete,
  Smile,
  Mic,
  CornerDownLeft,
} from 'lucide-react';

const base = (size, sw = 1.6) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: sw,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

/** Walking person (Walking / Walk chips, nav footer) */
export const Walk = ({ size = 18, strokeWidth = 1.6, ...p }) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <circle cx="13" cy="4" r="1.7" />
    <path d="M10.2 21l1.6-6.2 2.4 2.4V21" />
    <path d="M11.8 14.8 12.6 8.6l-3.4 1.6-1.4 3.2" />
    <path d="M12.6 8.6l1.7 2.6 3 1.2" />
  </svg>
);

/** Tab bar "Plan" glyph: two pins joined by a path */
export const PlanRoute = ({ size = 24, strokeWidth = 1.6, ...p }) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <path d="M6 10.2c-1.9-1.7-3.1-3.2-3.1-4.6a3.1 3.1 0 0 1 6.2 0c0 1.4-1.2 2.9-3.1 4.6z" />
    <circle cx="6" cy="5.6" r="0.6" fill="currentColor" stroke="none" />
    <path d="M18 21.2c-1.9-1.7-3.1-3.2-3.1-4.6a3.1 3.1 0 0 1 6.2 0c0 1.4-1.2 2.9-3.1 4.6z" />
    <circle cx="18" cy="16.6" r="0.6" fill="currentColor" stroke="none" />
    <path d="M8.5 11.5 15.5 14.5" />
  </svg>
);

/** Map options button: two rails with pill knobs */
export const Sliders = ({ size = 24, strokeWidth = 1.6, ...p }) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <path d="M4 8.5h16M4 15.5h16" />
    <rect x="8.5" y="6" width="7" height="5" rx="2.5" fill="var(--icon-bg, #fff)" />
    <rect x="8.5" y="13" width="7" height="5" rx="2.5" fill="var(--icon-bg, #fff)" />
  </svg>
);

/** Nav recenter (paper-plane style navigation arrow from Figma) */
export const NavArrow = ({ size = 22, strokeWidth = 1.6, ...p }) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <path d="M20 4 4.5 10.6l6.4 2.5 2.5 6.4L20 4z" />
  </svg>
);

/** Transit stop: bus front */
export const BusFront = ({ size = 18, strokeWidth = 1.6, ...p }) => (
  <svg {...base(size, strokeWidth)} {...p}>
    <rect x="5" y="3.5" width="14" height="15" rx="3" />
    <path d="M5 10.5h14M9 6.5h6" />
    <circle cx="8.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="14.5" r="0.9" fill="currentColor" stroke="none" />
    <path d="M7.5 18.5v2M16.5 18.5v2" />
  </svg>
);

/** Location dot used inside the "Current Location" row */
export const CurrentDot = ({ size = 18 }) => (
  <span className="current-dot" style={{ width: size, height: size }} aria-hidden />
);
