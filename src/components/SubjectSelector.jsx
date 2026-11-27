import { Check, Plus, X } from 'lucide-react';
import { useState } from 'react';
import {
  CLASS_10_CATALOGUE,
  SENIOR_CATALOGUE,
  STREAM_OPTIONS,
} from '../data/subjectCatalogue';

function SubjectToggleButton({ label, selected, onToggle }) {
  return (
    <button
      type="button"
      onClick={() => onToggle(label)}
      aria-pressed={selected}
      className={`inline-flex items-center gap-2 min-h-[38px] px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer text-left ${
        selected
          ? 'bg-forest text-on-forest border-forest'
          : 'bg-canvas text-ink border-border hover:bg-surface-subtle'
      }`}
    >
      <span
        className={`w-4 h-4 rounded-sm flex items-center justify-center shrink-0 border ${
          selected
            ? 'bg-on-forest/15 border-on-forest/40 text-on-forest'
            : 'border-border bg-surface text-transparent'
        }`}
        aria-hidden="true"
      >
        <Check className="w-3 h-3" />
      </span>
      <span>{label}</span>
    </button>
  );
}

export default function SubjectSelector({
  classLevel,
  stream,
  onStreamChange,
  subjects,
  onSubjectsChange,
}) {
  const [customInput, setCustomInput] = useState('');
  const [showCrossStream, setShowCrossStream] = useState(false);

  const isClass10 = Number(classLevel) === 10;

  const toggleSubject = (subjectName) => {
    const exists = subjects.includes(subjectName);
    if (exists) {
      onSubjectsChange(subjects.filter((item) => item !== subjectName));
      return;
    }

    // Keep Mathematics Standard and Mathematics Basic mutually exclusive for Class 10
    if (isClass10 && CLASS_10_CATALOGUE.mathVariants.includes(subjectName)) {
      const withoutOtherMath = subjects.filter(
        (item) => !CLASS_10_CATALOGUE.mathVariants.includes(item)
      );
      onSubjectsChange([...withoutOtherMath, subjectName]);
      return;
    }

    onSubjectsChange([...subjects, subjectName]);
  };

  const handleAddCustom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (!subjects.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      onSubjectsChange([...subjects, trimmed]);
    }
    setCustomInput('');
  };

  const handleCustomKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCustom();
    }
  };

  const activeStreamKey =
    stream === 'Commerce' || stream === 'Humanities' || stream === 'Science'
      ? stream
      : 'Science';

  const streamCoreSubjects = SENIOR_CATALOGUE[activeStreamKey]?.core || [];
  const crossStreamOptions = SENIOR_CATALOGUE.crossStreamAndOptional.filter(
    (subj) => !streamCoreSubjects.includes(subj)
  );

  // Track custom subjects not present in predefined catalogues
  const knownSubjects = new Set(
    isClass10
      ? [
          ...CLASS_10_CATALOGUE.core,
          ...CLASS_10_CATALOGUE.mathVariants,
          ...CLASS_10_CATALOGUE.languages,
          ...CLASS_10_CATALOGUE.additional,
        ]
      : [
          ...SENIOR_CATALOGUE.Science.core,
          ...SENIOR_CATALOGUE.Commerce.core,
          ...SENIOR_CATALOGUE.Humanities.core,
          ...SENIOR_CATALOGUE.languages,
          ...SENIOR_CATALOGUE.crossStreamAndOptional,
        ]
  );

  const customSubjects = subjects.filter((s) => !knownSubjects.has(s));

  return (
    <div className="space-y-6">
      {!isClass10 && (
        <div className="space-y-2.5">
          <p className="text-sm font-medium text-ink">Select your primary stream</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {STREAM_OPTIONS.map((option) => {
              const active = activeStreamKey === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onStreamChange(option.id)}
                  aria-pressed={active}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                    active
                      ? 'bg-sage border-forest text-ink'
                      : 'bg-canvas border-border hover:bg-surface-subtle text-ink'
                  }`}
                >
                  <p className="text-sm font-semibold">{option.label}</p>
                  <p className="text-xs text-ink-muted leading-snug">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {isClass10 ? (
        <div className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">
              Mathematics Level (choose Standard or Basic)
            </p>
            <div className="flex flex-wrap gap-2">
              {CLASS_10_CATALOGUE.mathVariants.map((subj) => (
                <SubjectToggleButton
                  key={subj}
                  label={subj}
                  selected={subjects.includes(subj)}
                  onToggle={toggleSubject}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">Core Subjects</p>
            <div className="flex flex-wrap gap-2">
              {CLASS_10_CATALOGUE.core.map((subj) => (
                <SubjectToggleButton
                  key={subj}
                  label={subj}
                  selected={subjects.includes(subj)}
                  onToggle={toggleSubject}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">Languages</p>
            <div className="flex flex-wrap gap-2">
              {CLASS_10_CATALOGUE.languages.map((subj) => (
                <SubjectToggleButton
                  key={subj}
                  label={subj}
                  selected={subjects.includes(subj)}
                  onToggle={toggleSubject}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">
              Optional / Skill Subjects
            </p>
            <div className="flex flex-wrap gap-2">
              {CLASS_10_CATALOGUE.additional.map((subj) => (
                <SubjectToggleButton
                  key={subj}
                  label={subj}
                  selected={subjects.includes(subj)}
                  onToggle={toggleSubject}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">
              {activeStreamKey} Subjects
            </p>
            <div className="flex flex-wrap gap-2">
              {streamCoreSubjects.map((subj) => (
                <SubjectToggleButton
                  key={subj}
                  label={subj}
                  selected={subjects.includes(subj)}
                  onToggle={toggleSubject}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-muted">Languages</p>
            <div className="flex flex-wrap gap-2">
              {SENIOR_CATALOGUE.languages.map((subj) => (
                <SubjectToggleButton
                  key={subj}
                  label={subj}
                  selected={subjects.includes(subj)}
                  onToggle={toggleSubject}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-ink-muted">
                Optional, Additional & Cross-Stream Subjects
              </p>
              <button
                type="button"
                onClick={() => setShowCrossStream((prev) => !prev)}
                className="text-xs font-semibold text-forest-ink hover:underline cursor-pointer"
              >
                {showCrossStream ? 'Hide full list' : 'Show all cross-stream subjects'}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {(showCrossStream ? crossStreamOptions : crossStreamOptions.slice(0, 5)).map(
                (subj) => (
                  <SubjectToggleButton
                    key={subj}
                    label={subj}
                    selected={subjects.includes(subj)}
                    onToggle={toggleSubject}
                  />
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom / Other Subject Input */}
      <div className="pt-2 border-t border-border space-y-2.5">
        <label htmlFor="custom-subject-input" className="block text-xs font-semibold text-ink-muted">
          Other / Custom Subject
        </label>
        <div className="flex gap-2">
          <input
            id="custom-subject-input"
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={handleCustomKeyDown}
            placeholder="e.g., Mass Media, Biotechnology, Painting"
            className="flex-1 min-h-[40px] px-3.5 py-2 rounded-lg border border-border bg-canvas text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none"
          />
          <button
            type="button"
            onClick={handleAddCustom}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-border bg-surface-subtle hover:bg-sage text-sm font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        {customSubjects.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {customSubjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => toggleSubject(subj)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest text-on-forest text-xs font-semibold cursor-pointer"
                title={`Remove ${subj}`}
              >
                <span>{subj}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Selected Summary */}
      <div className="p-3.5 rounded-xl bg-sage/60 border border-border-sage flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-ink tabular-nums">
          Selected subjects ({subjects.length})
        </span>
        <span className="text-ink-muted">
          {subjects.length > 0 ? subjects.join(', ') : 'Select at least one subject'}
        </span>
      </div>
    </div>
  );
}
