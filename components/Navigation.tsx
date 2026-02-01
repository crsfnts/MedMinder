import React from 'react';
import { LayoutDashboard, Pill, User, Phone, PlusCircle } from 'lucide-react';
import { ViewState } from '../types';

interface NavigationProps {
  currentView: ViewState;
  setView: (view: ViewState) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ currentView, setView }) => {
  // Hide navigation on these full-screen views
  if (
    currentView === ViewState.LOCK_SCREEN || 
    currentView === ViewState.ONBOARDING || 
    currentView === ViewState.PROFILE_DETAILS
  ) return null;

  const navItems = [
    { view: ViewState.DASHBOARD, icon: LayoutDashboard, label: 'Today' },
    { view: ViewState.MEDICATIONS, icon: Pill, label: 'Meds' },
    { view: ViewState.ADD_MEDICATION, icon: PlusCircle, label: 'Add', highlight: true },
    { view: ViewState.CARE_TEAM, icon: Phone, label: 'Contacts' },
    { view: ViewState.PROFILES, icon: User, label: 'Profile' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-slate-200 shadow-xl pb-safe z-50">
      <div className="flex justify-around items-center h-24 max-w-lg mx-auto px-2">
        {navItems.map((item) => {
          const isActive = currentView === item.view;
          const Icon = item.icon;
          
          if (item.highlight) {
             return (
              <button
                key={item.label}
                onClick={() => setView(item.view)}
                className="flex flex-col items-center justify-center -mt-8 p-2"
                aria-label={item.label}
              >
                <div className="bg-primary hover:bg-primary-dark text-white rounded-full p-5 shadow-xl border-4 border-white transition-transform active:scale-95">
                  <Icon size={36} />
                </div>
                <span className="text-sm font-bold mt-1 text-slate-700">{item.label}</span>
              </button>
             )
          }

          return (
            <button
              key={item.label}
              onClick={() => setView(item.view)}
              className={`flex flex-col items-center justify-center w-20 py-2 transition-colors ${
                isActive ? 'text-primary' : 'text-slate-400'
              }`}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon size={32} strokeWidth={isActive ? 3 : 2} />
              <span className={`text-sm mt-1 ${isActive ? 'font-bold' : 'font-medium'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
