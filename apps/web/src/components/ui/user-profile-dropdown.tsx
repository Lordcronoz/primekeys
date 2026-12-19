"use client";

import * as React from 'react';
import { MessageSquare, Settings, User, LogOut, ChevronRight, type LucideIcon } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface UserProfile {
  name: string;
  handle: string;
  avatarUrl?: string;
  tier?: 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
}

interface ActionItem {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
}

interface MenuItem {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  isDestructive?: boolean;
  hasArrow?: boolean;
}

interface UserProfileDropdownProps {
  user: UserProfile;
  actions?: ActionItem[];
  menuItems?: MenuItem[];
  onSignOut?: () => void;
}

// Calm account menu: white panel, thin dividers, ink text, gold-dark
// accent only. Tier is stated in words (see DESIGN.md).
export const UserProfileDropdown: React.FC<UserProfileDropdownProps> = ({
  user,
  actions,
  menuItems,
  onSignOut,
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const tier = user.tier || 'Bronze';

  const defaultActions: ActionItem[] = actions || [
    { icon: MessageSquare, label: 'Support', onClick: () => window.open('https://wa.me/918111956481', '_blank') },
    { icon: Settings,      label: 'Settings', onClick: () => window.location.href = '/portal?tab=settings' },
    { icon: User,          label: 'Profile',  onClick: () => window.location.href = '/portal?tab=profile'  },
  ];

  const defaultMenuItems: MenuItem[] = menuItems || [
    { icon: User,     label: 'Account Settings', hasArrow: true, onClick: () => window.location.href = '/portal?tab=settings' },
    { icon: Settings, label: 'Preferences',       hasArrow: true, onClick: () => window.location.href = '/portal?tab=preferences' },
    { icon: LogOut,   label: 'Sign Out', isDestructive: true, onClick: onSignOut },
  ];

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Account menu for ${user.name}`}
          style={{
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: 'var(--pk-paper-2)',
            border: `1px solid ${isOpen ? 'var(--pk-gold-dark)' : 'var(--pk-line)'}`,
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            fontFamily: 'inherit',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--pk-ink)' }}>
            {user.name.charAt(0)}
          </span>
        </button>
      </DropdownMenuTrigger>

      {isOpen && (
        <DropdownMenuContent
          asChild
          forceMount
          align="end"
          sideOffset={9}
          collisionPadding={{ top: 60, right: 12 }}
          className="p-0 border-0 bg-transparent shadow-none"
          style={{ width: 280, zIndex: 9999 }}
        >
          <div
            style={{
              width: 280,
              borderRadius: 16,
              overflow: 'hidden',
              background: 'var(--pk-card)',
              border: '1px solid var(--pk-line)',
              boxShadow: '0 16px 40px rgba(60,48,20,0.14)',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '20px',
                borderBottom: '1px solid var(--pk-line)',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: '50%',
                  background: 'var(--pk-paper-2)',
                  border: '1px solid var(--pk-line)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <span style={{ fontSize: 17, fontWeight: 700, color: 'var(--pk-gold-dark)' }}>
                  {user.name.charAt(0)}
                </span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: 'var(--pk-ink)',
                  letterSpacing: '-0.015em',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  margin: 0,
                }}>
                  {user.name}
                </p>
                <p style={{ fontSize: 13, color: 'var(--pk-ink-2)', margin: '2px 0 0' }}>
                  {user.handle} · <span style={{ color: 'var(--pk-gold-dark)', fontWeight: 600 }}>{tier}</span>
                </p>
              </div>
            </div>

            {/* Quick actions */}
            <div
              style={{
                padding: '14px',
                borderBottom: '1px solid var(--pk-line)',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 8,
              }}
            >
              {defaultActions.map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={action.onClick}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    minHeight: 56,
                    padding: '10px 6px',
                    borderRadius: 12,
                    background: 'var(--pk-card)',
                    border: '1px solid var(--pk-line)',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--pk-paper-2)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'var(--pk-card)' }}
                >
                  <action.icon size={16} color="var(--pk-ink-2)" />
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--pk-ink)' }}>
                    {action.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Menu items */}
            <div style={{ padding: '8px' }}>
              {defaultMenuItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    minHeight: 48,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = item.isDestructive ? 'var(--pk-red-bg)' : 'var(--pk-paper-2)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = 'transparent'
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <item.icon size={16} color={item.isDestructive ? 'var(--pk-red)' : 'var(--pk-ink-2)'} />
                    <span style={{
                      fontSize: 14,
                      fontWeight: 500,
                      color: item.isDestructive ? 'var(--pk-red)' : 'var(--pk-ink)',
                    }}>
                      {item.label}
                    </span>
                  </span>
                  {item.hasArrow && <ChevronRight size={14} color="var(--pk-ink-3)" />}
                </button>
              ))}
            </div>
          </div>
        </DropdownMenuContent>
      )}
    </DropdownMenu>
  );
};
