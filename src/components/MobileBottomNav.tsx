import React from 'react';
import {
  BookOpen,
  Download,
  Music,
  Newspaper,
  ShieldCheck,
} from 'lucide-react';

export type NavSection = 'bio' | 'music' | 'news' | 'admin';

interface MobileBottomNavProps {
  activeSection: NavSection;
  isAdmin: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenInstall: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSection,
  isAdmin,
  onNavigate,
  onOpenInstall,
}) => {
  const items: Array<{
    id: NavSection | 'install';
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      id: 'bio',
      label: 'Tiểu sử',
      icon: <BookOpen className="w-5 h-5" />,
      onClick: () => onNavigate('bio'),
    },
    {
      id: 'music',
      label: 'Âm nhạc',
      icon: <Music className="w-5 h-5" />,
      onClick: () => onNavigate('music'),
    },
    {
      id: 'news',
      label: 'Bảng tin',
      icon: <Newspaper className="w-5 h-5" />,
      onClick: () => onNavigate('news'),
    },
    ...(isAdmin
      ? [
          {
            id: 'admin' as const,
            label: 'Quản trị',
            icon: <ShieldCheck className="w-5 h-5" />,
            onClick: () => onNavigate('admin'),
          },
        ]
      : []),
    {
      id: 'install',
      label: 'Cài App',
      icon: <Download className="w-5 h-5" />,
      onClick: onOpenInstall,
    },
  ];

  return (
    <nav
      aria-label="Điều hướng ứng dụng Android"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#1a252f]/95 backdrop-blur-md border-t border-white/10 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.25)]"
    >
      <div
        className={`grid h-[60px] items-center ${
          items.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {items.map((item) => {
          const isActive = item.id === activeSection;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#c5a059]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {item.icon}
              <span className="text-[11px] font-bold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
