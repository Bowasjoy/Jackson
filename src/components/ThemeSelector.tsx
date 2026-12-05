import { useEffect, useRef, useState } from 'react';
import { Check, Palette } from 'lucide-react';
import { useWeddingTheme } from '../context/ThemeContext';

interface ThemeSelectorProps {
  variant: 'opening' | 'floating';
}

export function ThemeSelector({ variant }: ThemeSelectorProps) {
  const { themeId, theme, themes, setThemeId } = useWeddingTheme();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!popoverOpen || variant !== 'floating') return;

    const handleOutsideClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopoverOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [popoverOpen, variant]);

  if (variant === 'opening') {
    return (
      <div
        role="radiogroup"
        aria-label="Choose Your Colour"
        onClick={(e) => e.stopPropagation()}
        className="inline-flex flex-col items-center gap-2 rounded-2xl px-4 py-2.5 backdrop-blur-sm border shadow-[0_12px_28px_rgba(0,0,0,0.34)] transition-colors duration-300"
        style={{
          backgroundColor: `rgba(${theme.panelDarkRgb}, 0.78)`,
          borderColor: `color-mix(in srgb, ${theme.gold} 58%, transparent)`,
        }}
      >
        <span
          className="font-ornament text-[10px] sm:text-[10.5px] font-medium tracking-[0.2em] uppercase"
          style={{ color: theme.goldHighlight }}
        >
          Choose Your Colour
        </span>

        <div className="flex items-center gap-3">
          {themes.map((option) => {
            const isSelected = option.id === themeId;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={option.name}
                title={option.name}
                onClick={(e) => {
                  e.stopPropagation();
                  setThemeId(option.id);
                }}
                className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  isSelected ? 'scale-110' : ''
                }`}
                style={{
                  backgroundColor: option.swatchColor,
                  border: isSelected
                    ? `2px solid ${option.goldHighlight}`
                    : `1.5px solid ${option.gold}`,
                  boxShadow: isSelected
                    ? `0 0 0 2px rgba(${theme.panelDarkRgb}, 0.9), 0 0 12px ${option.gold}`
                    : 'inset 0 1px 2px rgba(255,255,255,0.25)',
                }}
              >
                {isSelected && (
                  <Check
                    className="w-4 h-4 text-[#FFFDF9] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={popoverRef} className="fixed bottom-4 left-4 z-50">
      {popoverOpen && (
        <div
          role="dialog"
          aria-label="Choose invitation colour theme"
          className="mb-2.5 w-[228px] rounded-2xl p-3 border shadow-[0_18px_40px_rgba(0,0,0,0.28)] backdrop-blur-md transition-colors duration-300"
          style={{
            backgroundColor: theme.ivorySoft,
            borderColor: theme.gold,
          }}
        >
          <p
            className="font-ornament text-[10px] font-semibold tracking-[0.18em] uppercase text-center mb-2.5"
            style={{ color: theme.goldDark }}
          >
            Choose Your Colour
          </p>

          <div className="grid grid-cols-4 gap-2">
            {themes.map((option) => {
              const isSelected = option.id === themeId;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-label={`Select ${option.name} theme`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setThemeId(option.id);
                  }}
                  className="flex flex-col items-center gap-1 py-1 rounded-xl cursor-pointer transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    outlineColor: option.gold,
                  }}
                >
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center transition-transform duration-200"
                    style={{
                      backgroundColor: option.swatchColor,
                      border: isSelected
                        ? `2px solid ${option.goldHighlight}`
                        : `1.5px solid ${option.gold}`,
                      boxShadow: isSelected
                        ? `0 0 0 2px ${theme.ivorySoft}, 0 0 0 3.5px ${option.gold}`
                        : 'none',
                    }}
                  >
                    {isSelected && (
                      <Check
                        className="w-3.5 h-3.5 text-[#FFFDF9]"
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span
                    className="text-[10px] font-medium leading-none"
                    style={{ color: isSelected ? theme.headingInk : theme.mutedInk }}
                  >
                    {option.shortName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setPopoverOpen((prev) => !prev)}
        aria-expanded={popoverOpen}
        aria-label="Change invitation colour theme"
        title={`Theme: ${theme.name}`}
        className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-full emerald-pill-btn flex items-center gap-2 text-xs font-medium tracking-wide cursor-pointer whitespace-nowrap transition-transform active:scale-[0.97]"
      >
        <Palette className="w-4 h-4 shrink-0" style={{ color: theme.goldLight }} aria-hidden="true" />
        <span
          className="w-3 h-3 rounded-full border shrink-0"
          style={{
            backgroundColor: theme.swatchColor,
            borderColor: theme.goldHighlight,
          }}
          aria-hidden="true"
        />
        <span className="hidden sm:inline" style={{ color: theme.onPrimaryText }}>
          {theme.shortName}
        </span>
      </button>
    </div>
  );
}
