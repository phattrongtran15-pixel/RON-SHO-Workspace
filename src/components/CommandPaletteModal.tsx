import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  KanbanSquare,
  MessageSquare,
  Search,
  Settings,
  Workflow,
  X,
  CornerDownLeft,
} from "lucide-react";
import {
  searchCommandPalette,
  type CommandPaletteCategory,
  type CommandPaletteItem,
} from "../utils/workspaceShellData";

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  items: CommandPaletteItem[];
  onSelectItem: (item: CommandPaletteItem) => void;
}

const CATEGORY_ICON: Record<CommandPaletteCategory, React.ReactNode> = {
  Sessions: <MessageSquare className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />,
  Issues: <KanbanSquare className="w-3.5 h-3.5 text-[#FF790F] shrink-0" />,
  Spaces: <BookOpen className="w-3.5 h-3.5 text-[#F5B942] shrink-0" />,
  Recipes: <Workflow className="w-3.5 h-3.5 text-[#87C9AB] shrink-0" />,
  Settings: <Settings className="w-3.5 h-3.5 text-[#A8ACA3] shrink-0" />,
};

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  items,
  onSelectItem,
}) => {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(
    () => searchCommandPalette(items, query),
    [items, query]
  );

  useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length === 0 ? 0 : (prev + 1) % filtered.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        filtered.length === 0
          ? 0
          : (prev - 1 + filtered.length) % filtered.length
      );
    } else if (e.key === "Enter" && filtered[selectedIndex]) {
      e.preventDefault();
      onSelectItem(filtered[selectedIndex]);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onKeyDown={handleKeyDown}
    >
      <div
        className="fixed inset-0 bg-black/80"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl rounded-2xl border border-[#30332E] bg-[#101211] shadow-2xl overflow-hidden flex flex-col max-h-[70vh]">
        {/* Search Header */}
        <div className="px-3.5 py-3 border-b border-[#30332E] flex items-center gap-2.5">
          <Search className="w-4 h-4 text-[#FF790F] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to Sessions, Issues, Spaces, Recipes, or Settings..."
            aria-label="Command palette search"
            className="flex-1 min-w-0 bg-transparent text-sm text-[#F3EEDF] placeholder:text-[#82877D] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Command Palette"
            className="h-7 w-7 inline-flex items-center justify-center rounded-md text-[#82877D] hover:text-[#F3EEDF] hover:bg-[#1A1C1A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#82877D]">
              No matches for &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    onSelectItem(item);
                    onClose();
                  }}
                  className={`w-full px-3 py-2 rounded-lg text-left flex items-center justify-between gap-3 transition-colors ${
                    active
                      ? "bg-[#1A1C1A] border border-[#FF790F]/45 text-[#F3EEDF]"
                      : "border border-transparent text-[#DFDCD0] hover:bg-[#161816]"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {CATEGORY_ICON[item.category]}
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">
                        {item.title}
                      </div>
                      <div className="text-[10.5px] font-mono text-[#82877D] truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 rounded bg-[#080A09] border border-[#30332E] font-mono text-[10px] text-[#A8ACA3] shrink-0">
                    {item.category}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-3.5 py-2 border-t border-[#30332E] bg-[#0B0D0C] flex items-center justify-between text-[10.5px] font-mono text-[#82877D]">
          <span>↑↓ navigate · Esc close</span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="w-3 h-3" />
            Select
          </span>
        </div>
      </div>
    </div>
  );
};
