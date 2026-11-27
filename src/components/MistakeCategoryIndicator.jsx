import {
  AlertCircle,
  BookOpen,
  Calculator,
  Clock,
  EyeOff,
} from 'lucide-react';

const CATEGORY_META = {
  'Formula / Sign Slip': {
    icon: AlertCircle,
    textClass: 'text-amber',
    barClass: 'bg-amber',
  },
  'Conceptual Gap': {
    icon: BookOpen,
    textClass: 'text-coral',
    barClass: 'bg-coral',
  },
  'Calculation Error': {
    icon: Calculator,
    textClass: 'text-forest-ink',
    barClass: 'bg-forest',
  },
  'Misread Question': {
    icon: EyeOff,
    textClass: 'text-slate',
    barClass: 'bg-slate',
  },
  'Time Pressure': {
    icon: Clock,
    textClass: 'text-ink-muted',
    barClass: 'bg-ink-subtle',
  },
};

export function getCategoryMeta(category) {
  return (
    CATEGORY_META[category] || {
      icon: AlertCircle,
      textClass: 'text-ink-muted',
      barClass: 'bg-ink-subtle',
    }
  );
}

export default function MistakeCategoryLabel({ category }) {
  const meta = getCategoryMeta(category);
  const Icon = meta.icon;

  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
      <Icon className={`w-3.5 h-3.5 shrink-0 ${meta.textClass}`} aria-hidden="true" />
      <span>{category}</span>
    </span>
  );
}
