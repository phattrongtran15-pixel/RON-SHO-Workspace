import React from "react";
import {
  Home,
  MessageSquare,
  GitCompare,
  LayoutGrid,
} from "lucide-react";

export type MobileTabId = "home" | "chat" | "review" | "hub";

interface MobileBottomNavProps {
  activeTab: MobileTabId;
  changedFilesCount: number;
  pendingAlertsCount: number;
  onSelectTab: (tab: MobileTabId) => void;
}

const TABS: Array<{
  id: MobileTabId;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "home", label: "Home", icon: Home },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "review", label: "Review", icon: GitCompare },
  { id: "hub", label: "Hub", icon: LayoutGrid },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  changedFilesCount,
  pendingAlertsCount,
  onSelectTab,
}) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden shrink-0 h-14 border-t border-[#232623] bg-[#0B0D0C]/98 px-2 grid grid-cols-4 items-center pb-[env(safe-area-inset-bottom)] z-30"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeTab === tab.id;
        const badgeCount =
          tab.id === "review"
            ? changedFilesCount
            : tab.id === "hub"
            ? pendingAlertsCount
            : 0;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onSelectTab(tab.id)}
            aria-current={active ? "page" : undefined}
            className={`relative h-11 flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
              active
                ? "text-[#FF790F]"
                : "text-[#82877D] hover:text-[#DFDCD0]"
            }`}
          >
            <span className="relative inline-flex items-center justify-center">
              <Icon className="w-[18px] h-[18px]" />
              {badgeCount > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute -top-1 -right-2.5 min-w-[14px] h-[14px] px-1 rounded-full text-[9px] font-mono font-bold tabular-nums inline-flex items-center justify-center ${
                    active
                      ? "bg-[#FF790F] text-[#080A09]"
                      : "bg-[#164E3F] text-[#87C9AB]"
                  }`}
                >
                  {badgeCount}
                </span>
              )}
            </span>
            <span
              className={`text-[10px] tracking-wide font-medium ${
                active ? "text-[#F3EEDF]" : "text-[#82877D]"
              }`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
