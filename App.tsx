import React, { useState, useEffect, useRef } from 'react';
import { 
  Profile, 
  Medication, 
  Log, 
  ViewState,
  Contact,
  ContactRole
} from './types';
import { Navigation } from './components/Navigation';
import { MedicationCard } from './components/MedicationCard';
import { 
  Users, 
  Plus,
  Trash2,
  Phone,
  Pill,
  Check,
  Lock,
  LogOut,
  Bell,
  AlertTriangle,
  ChevronLeft,
  Edit2,
  UserPlus,
  ChevronDown,
  Stethoscope,
  Heart,
  MessageSquare,
  BriefcaseMedical,
  User
} from 'lucide-react';

// Simple ID generator
const generateId = () => Math.random().toString(36).substr(2, 9);

const App: React.FC = () => {
  // --- State ---
  const [profiles, setProfiles] = useState<Profile[]>(() => {
    const saved = localStorage.getItem('medminder_profiles');
    return saved ? JSON.parse(saved) : [];
  });
  
  // Decide initial view based on profiles
  const [view, setView] = useState<ViewState>(() => {
    return profiles.length === 0 ? ViewState.ONBOARDING : ViewState.LOCK_SCREEN;
  });
  
  const [isLocked, setIsLocked] = useState(true);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  const [medications, setMedications] = useState<Medication[]>(() => {
    const saved = localStorage.getItem('medminder_meds');
    return saved ? JSON.parse(saved) : [];
  });

  const [logs, setLogs] = useState<Log[]>(() => {
    const saved = localStorage.getItem('medminder_logs');
    return saved ? JSON.parse(saved) : [];
  });

  // Lock Screen State
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [selectedProfileForUnlock, setSelectedProfileForUnlock] = useState<Profile | null>(null);

  // Profile Edit State
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Profile>>({});

  // Add/Edit Medication State
  const [editingMedId, setEditingMedId] = useState<string | null>(null);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDosage, setNewMedDosage] = useState('');
  const [newMedFreq, setNewMedFreq] = useState<Medication['frequency']>('Daily');
  const [newMedInstructions, setNewMedInstructions] = useState('');
  const [newMedTotal, setNewMedTotal] = useState<number>(30);
  const [newMedWarning, setNewMedWarning] = useState(''); 

  // Add Contact State
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactRole, setContactRole] = useState<ContactRole>('Primary Doctor');

  // Delete Confirmation State
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ type: 'medication' | 'contact', id: string } | null>(null);

  // --- Effects for Persistence ---
  useEffect(() => localStorage.setItem('medminder_profiles', JSON.stringify(profiles)), [profiles]);
  useEffect(() => localStorage.setItem('medminder_meds', JSON.stringify(medications)), [medications]);
  useEffect(() => localStorage.setItem('medminder_logs', JSON.stringify(logs)), [logs]);

  // --- Notifications ---
  useEffect(() => {
    if ("Notification" in window) {
      Notification.requestPermission();
    }
    
    const checkInterval = setInterval(() => {
      if (!isLocked && activeProfileId) {
        const profileMeds = medications.filter(m => m.profileId === activeProfileId);
        const untaken = profileMeds.filter(m => !isTakenToday(m.id));
        
        if (untaken.length > 0 && "Notification" in window && Notification.permission === "granted") {
           // Notification logic would go here
        }
      }
    }, 60000); 

    return () => clearInterval(checkInterval);
  }, [isLocked, activeProfileId, medications, logs]);

  // --- Helpers ---
  const activeProfile = profiles.find(p => p.id === activeProfileId);
  const activeMeds = activeProfileId ? medications.filter(m => m.profileId === activeProfileId) : [];

  const getRemainingSupply = (med: Medication) => {
    const takenCount = logs.filter(l => l.medicationId === med.id && l.status === 'taken').length;
    return med.totalPills - (takenCount * med.pillsPerDose);
  };

  const isTakenToday = (medId: string) => {
    const today = new Date().toDateString();
    return logs.some(l => l.medicationId === medId && new Date(l.timestamp).toDateString() === today && l.status === 'taken');
  };

  // --- Handlers ---
  const handleUnlock = (num: string) => {
    if (pinInput.length < 4) {
      const newPin = pinInput + num;
      setPinInput(newPin);
      setPinError(false);

      if (newPin.length === 4 && selectedProfileForUnlock) {
        if (selectedProfileForUnlock.pin === newPin) {
          setActiveProfileId(selectedProfileForUnlock.id);
          setIsLocked(false);
          setView(ViewState.DASHBOARD);
          setPinInput('');
        } else {
          setPinError(true);
          setTimeout(() => setPinInput(''), 500);
        }
      }
    }
  };

  const handleLogout = () => {
    setIsLocked(true);
    setActiveProfileId(null);
    setSelectedProfileForUnlock(null);
    setPinInput('');
    setView(ViewState.LOCK_SCREEN);
  };

  const handleTakeMed = (med: Medication) => {
    // 1. Safety Check Popup
    if (med.safetyWarning) {
      const confirmedSafe = window.confirm(`⚠️ SAFETY ALERT\n\n${med.safetyWarning}\n\nDo you really want to take this medication?`);
      if (!confirmedSafe) return;
    }

    // Direct action without confirmation dialog
    const newLog: Log = {
      id: generateId(),
      medicationId: med.id,
      timestamp: Date.now(),
      status: 'taken'
    };
    setLogs(prev => [...prev, newLog]);
  };

  // Onboarding / Create First Profile
  const handleCreateProfile = (isFirst = false) => {
    if (!editForm.name || !editForm.pin || editForm.pin.length !== 4) {
       alert("Please enter a name and a 4-digit PIN.");
       return;
    }

    const colors = ['bg-red-600', 'bg-green-600', 'bg-purple-600', 'bg-orange-600', 'bg-blue-600', 'bg-teal-600'];
    const newProfile: Profile = {
      id: generateId(),
      name: editForm.name,
      dob: editForm.dob || '',
      allergies: editForm.allergies || '',
      avatarColor: colors[Math.floor(Math.random() * colors.length)],
      isSelf: isFirst,
      pin: editForm.pin,
      contacts: []
    };
    
    setProfiles([...profiles, newProfile]);
    setEditForm({});
    
    if (isFirst) {
      setActiveProfileId(newProfile.id);
      setIsLocked(false);
      setView(ViewState.DASHBOARD);
    } else {
      setView(ViewState.PROFILES);
    }
  };
  
  // Profile Update
  const handleUpdateProfile = () => {
     if (!editingProfileId) return;
     
     setProfiles(profiles.map(p => {
       if (p.id === editingProfileId) {
         return { ...p, ...editForm } as Profile;
       }
       return p;
     }));
     
     if (activeProfileId === editingProfileId) {
       // Refresh active view logic implicitly by state update
     }
     setEditingProfileId(null);
     setEditForm({});
     setView(ViewState.PROFILES);
  };

  // --- DELETE HANDLERS ---
  const requestDeleteMed = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmation({ type: 'medication', id });
  };

  const requestDeleteContact = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmation({ type: 'contact', id });
  };

  const confirmDelete = () => {
    if (!deleteConfirmation) return;

    if (deleteConfirmation.type === 'medication') {
       setMedications(prev => prev.filter(m => m.id !== deleteConfirmation.id));
       setLogs(prev => prev.filter(l => l.medicationId !== deleteConfirmation.id));
    } else if (deleteConfirmation.type === 'contact') {
       if (activeProfileId) {
          setProfiles(prev => prev.map(p => {
             if (p.id === activeProfileId) {
               return { ...p, contacts: (p.contacts || []).filter(c => c.id !== deleteConfirmation.id) };
             }
             return p;
          }));
       }
    }
    setDeleteConfirmation(null);
  };

  const handleEditMed = (med: Medication, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    
    setEditingMedId(med.id);
    setNewMedName(med.name);
    setNewMedDosage(med.dosage);
    setNewMedFreq(med.frequency);
    setNewMedInstructions(med.instructions);
    setNewMedTotal(med.totalPills);
    setNewMedWarning(med.safetyWarning || '');
    setView(ViewState.ADD_MEDICATION);
  };

  const handleAddContact = () => {
    if (!activeProfileId) return;
    if (!contactName || !contactPhone) {
      alert("Please enter a name and phone number.");
      return;
    }

    const newContact: Contact = {
      id: generateId(),
      role: contactRole,
      name: contactName,
      phone: contactPhone
    };

    const updatedProfile = {
      ...activeProfile!,
      contacts: [...(activeProfile!.contacts || []), newContact]
    };

    setProfiles(profiles.map(p => p.id === activeProfileId ? updatedProfile : p));
    setContactName('');
    setContactPhone('');
    setContactRole('Primary Doctor');
  };

  const resetMedForm = () => {
    setNewMedName('');
    setNewMedDosage('');
    setNewMedFreq('Daily');
    setNewMedInstructions('');
    setNewMedTotal(30);
    setNewMedWarning('');
    setEditingMedId(null);
  };

  const handleSaveMedication = async () => {
    if (!newMedName) {
      alert("Please enter a medication name.");
      return;
    }
    if (!activeProfileId) return;

    const formattedName = newMedName.charAt(0).toUpperCase() + newMedName.slice(1);

    const medData: Medication = {
      id: editingMedId || generateId(),
      profileId: activeProfileId,
      name: formattedName,
      dosage: newMedDosage || 'Unknown dosage',
      frequency: newMedFreq,
      instructions: newMedInstructions || 'Follow doctor instructions',
      totalPills: Number(newMedTotal) || 30,
      pillsPerDose: 1, 
      refillThreshold: 5,
      safetyWarning: newMedWarning || undefined
    };
    
    if (editingMedId) {
      setMedications(prev => prev.map(m => m.id === editingMedId ? medData : m));
    } else {
      setMedications(prev => [...prev, medData]);
    }
    
    resetMedForm();
    setView(ViewState.MEDICATIONS);
  };

  // --- Render Views ---
  
  // Reusable Global Header
  const renderHeader = () => {
    if (!activeProfile) return null;
    return (
        <header className="bg-white px-6 py-4 shadow-sm border-b border-slate-200 flex justify-between items-center sticky top-0 z-50">
           {/* Left: App Branding */}
           <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-md shadow-primary/20">
                <Pill size={24} strokeWidth={2.5} />
              </div>
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight">MedMinder</span>
           </div>

           {/* Right: User Profile Combined */}
           <button 
            onClick={handleLogout}
            className="flex items-center gap-3 pl-4 pr-1 py-1.5 rounded-full bg-slate-50 border border-slate-100 hover:border-slate-200 hover:bg-slate-100 transition-all active:scale-95"
           >
             <div className="text-right">
               <p className="text-slate-400 font-bold text-[10px] uppercase tracking-wider leading-tight">Current User</p>
               <div className="flex items-center justify-end gap-1">
                 <span className="text-sm font-extrabold text-slate-900">{activeProfile.name}</span>
                 <ChevronDown size={14} className="text-slate-400" />
               </div>
             </div>
             <div className={`w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm border-2 border-white ${activeProfile.avatarColor}`}>
               {activeProfile.name.charAt(0)}
             </div>
           </button>
        </header>
    );
  };

  const renderDeleteModal = () => {
    if (!deleteConfirmation) return null;
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-white rounded-3xl p-8 w-full max-w-sm shadow-2xl scale-100 animate-in zoom-in-95 duration-200">
           <div className="w-20 h-20 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
             <Trash2 size={40} strokeWidth={2.5} />
           </div>
           <h3 className="text-3xl font-bold text-center text-slate-900 mb-3">Delete Item?</h3>
           <p className="text-slate-500 text-center text-xl font-medium mb-8 leading-relaxed">
             Are you sure you want to remove this? This action cannot be undone.
           </p>
           <div className="grid grid-cols-2 gap-4">
             <button 
               onClick={() => setDeleteConfirmation(null)}
               className="py-4 rounded-2xl font-bold text-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors"
             >
               Cancel
             </button>
             <button 
               onClick={confirmDelete}
               className="py-4 rounded-2xl font-bold text-xl bg-red-600 text-white hover:bg-red-700 shadow-xl shadow-red-200 transition-colors"
             >
               Delete
             </button>
           </div>
        </div>
      </div>
    );
  };

  const renderOnboarding = () => (
    <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center p-6 text-white animate-in fade-in duration-700">
       <div className="w-24 h-24 bg-primary rounded-full flex items-center justify-center mb-6 shadow-2xl shadow-primary/50">
          <Pill size={48} />
       </div>
       <h1 className="text-4xl font-extrabold mb-2 text-center">Welcome to MedMinder</h1>
       <p className="text-slate-400 text-center text-lg mb-10 max-w-md">The safe, simple way to manage medications for you and your loved ones.</p>

       <div className="w-full max-w-md bg-white text-slate-800 rounded-3xl p-6 shadow-2xl">
          <h2 className="text-2xl font-bold mb-6 text-center">Let's set you up</h2>
          <div className="space-y-4">
             <div>
               <label className="block text-sm font-bold text-slate-500 uppercase mb-1">Your Name</label>
               <input 
                 value={editForm.name || ''}
                 onChange={e => setEditForm({...editForm, name: e.target.value})}
                 className="w-full bg-slate-100 border border-slate-200 p-4 rounded-xl text-lg font-bold outline-none focus:ring-2 focus:ring-primary"
                 placeholder="e.g. John Doe"
               />
             </div>
             <div>
               <label className="block text-sm font-bold text-slate-500 uppercase mb-1">Create a PIN (4 Digits)</label>
               <input 
                 type="tel"
                 maxLength={4}
                 value={editForm.pin || ''}
                 onChange={e => setEditForm({...editForm, pin: e.target.value.replace(/[^0-9]/g, '').slice(0, 4)})}
                 className="w-full bg-slate-100 border border-slate-200 p-4 rounded-xl text-lg font-bold outline-none focus:ring-2 focus:ring-primary tracking-widest"
                 placeholder="0000"
               />
             </div>
             <div>
               <label className="block text-sm font-bold text-slate-500 uppercase mb-1">Date of Birth</label>
               <input 
                 type="date"
                 value={editForm.dob || ''}
                 onChange={e => setEditForm({...editForm, dob: e.target.value})}
                 className="w-full bg-slate-100 border border-slate-200 p-4 rounded-xl text-lg font-bold outline-none focus:ring-2 focus:ring-primary"
               />
             </div>
             <button 
               onClick={() => handleCreateProfile(true)}
               className="w-full bg-primary hover:bg-primary-dark text-white font-bold text-xl py-4 rounded-xl mt-4 shadow-lg active:scale-95 transition-all"
             >
               Get Started
             </button>
          </div>
       </div>
    </div>
  );

  const renderProfileDetails = () => {
    // Determine if creating new or editing existing
    const isNew = editingProfileId === 'NEW';
    
    return (
      <div className="min-h-screen bg-slate-50 pb-20 animate-in slide-in-from-right duration-300">
        <div className="bg-white p-4 shadow-sm border-b border-slate-200 sticky top-0 z-40 flex items-center">
          <button 
            onClick={() => {
              setEditingProfileId(null);
              setEditForm({});
              setView(ViewState.PROFILES);
            }} 
            className="p-2 text-slate-500 hover:bg-slate-100 rounded-full"
          >
             <ChevronLeft size={28} />
          </button>
          <h2 className="flex-1 text-center font-bold text-xl text-slate-800">
            {isNew ? 'New Profile' : 'Edit Profile'}
          </h2>
          <div className="w-12"></div>
        </div>

        <div className="p-6 max-w-2xl mx-auto space-y-6">
           {/* Section 1: Basics */}
           <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
              <div className="flex items-center gap-2 mb-4 text-primary">
                 <Users size={24} />
                 <h3 className="font-bold text-lg">Personal Info</h3>
              </div>
              <div className="space-y-4">
                 <div>
                   <label className="block text-sm font-bold text-slate-400 uppercase mb-1">Name</label>
                   <input 
                     value={editForm.name || ''}
                     onChange={e => setEditForm({...editForm, name: e.target.value})}
                     className="w-full bg-slate-50 p-4 rounded-xl border border-slate-200 text-lg font-bold outline-none focus:border-primary"
                     placeholder="Name"
                   />
                 </div>
                 <div>
                   <label className="block text-sm font-bold text-slate-400 uppercase mb-1">Security PIN</label>
                   <input 
                     type="tel"
                     maxLength={4}
                     value={editForm.pin || ''}
                     onChange={e => setEditForm({...editForm, pin: e.target.value.replace(/[^0-9]/g, '').slice(0, 4)})}
                     className="w-full bg-slate-50 p-4 rounded-xl border border-slate-200 text-lg font-bold outline-none focus:border-primary tracking-widest"
                     placeholder="****"
                   />
                 </div>
                 <div>
                   <label className="block text-sm font-bold text-slate-400 uppercase mb-1">Date of Birth</label>
                   <input 
                     type="date"
                     value={editForm.dob || ''}
                     onChange={e => setEditForm({...editForm, dob: e.target.value})}
                     className="w-full bg-slate-50 p-4 rounded-xl border border-slate-200 text-lg font-bold outline-none focus:border-primary"
                   />
                 </div>
              </div>
           </div>

           {/* Section 2: Medical Alert */}
           <div className="bg-red-50 p-6 rounded-3xl shadow-sm border border-red-100">
              <div className="flex items-center gap-2 mb-4 text-red-600">
                 <AlertTriangle size={24} />
                 <h3 className="font-bold text-lg">Medical Alerts</h3>
              </div>
              <div>
                 <label className="block text-sm font-bold text-red-400 uppercase mb-1">Allergies & Conditions</label>
                 <textarea 
                   value={editForm.allergies || ''}
                   onChange={e => setEditForm({...editForm, allergies: e.target.value})}
                   className="w-full bg-white p-4 rounded-xl border border-red-200 text-lg text-slate-800 font-medium outline-none focus:border-red-500 min-h-[100px]"
                   placeholder="e.g. Penicillin, Peanuts, Asthma"
                 />
                 <p className="text-red-400 text-xs mt-2 font-medium">
                   * We use this to alert you of potential drug interactions.
                 </p>
              </div>
           </div>
           
           <button 
             onClick={isNew ? () => handleCreateProfile(false) : handleUpdateProfile}
             className="w-full bg-slate-900 text-white font-bold text-xl py-5 rounded-2xl shadow-xl active:scale-[0.98] transition-all"
           >
             {isNew ? 'Create Profile' : 'Save Changes'}
           </button>
        </div>
      </div>
    );
  };

  const renderLockScreen = () => {
    // 1. Profile Selection Phase
    if (!selectedProfileForUnlock) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
          <div className="mb-10 text-center">
            <h1 className="text-4xl font-bold text-slate-800 mb-2">Welcome Back</h1>
            <p className="text-xl text-slate-500">Who is using MedMinder today?</p>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full max-w-md">
            {profiles.map(p => (
              <button 
                key={p.id}
                onClick={() => setSelectedProfileForUnlock(p)}
                className="bg-white p-6 rounded-3xl shadow-lg border-2 border-slate-100 flex flex-col items-center gap-4 active:scale-95 transition-transform"
              >
                <div className={`w-24 h-24 rounded-full flex items-center justify-center text-white text-4xl font-bold ${p.avatarColor}`}>
                  {p.name.charAt(0)}
                </div>
                <span className="text-2xl font-bold text-slate-800">{p.name}</span>
              </button>
            ))}
            
            <button 
                onClick={() => {
                  setEditingProfileId('NEW');
                  setEditForm({});
                  setView(ViewState.PROFILE_DETAILS);
                }}
                className="bg-slate-100 p-6 rounded-3xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-4 hover:bg-slate-200 transition-colors"
              >
                <div className="w-24 h-24 rounded-full bg-slate-200 text-slate-400 flex items-center justify-center">
                  <UserPlus size={40} />
                </div>
                <span className="text-xl font-bold text-slate-500">New Person</span>
              </button>
          </div>
        </div>
      );
    }

    // 2. PIN Entry Phase
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
         <button onClick={() => {
           setSelectedProfileForUnlock(null);
           setPinInput('');
           setPinError(false);
         }} className="absolute top-8 left-8 text-slate-500 font-bold text-lg">
           &larr; Back
         </button>

         <div className="text-center mb-8">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center text-white text-3xl font-bold mx-auto mb-4 ${selectedProfileForUnlock.avatarColor}`}>
              {selectedProfileForUnlock.name.charAt(0)}
            </div>
            <h2 className="text-2xl font-bold text-slate-800">Enter PIN for {selectedProfileForUnlock.name}</h2>
            {pinError && <p className="text-alert font-bold mt-2 animate-pulse">Incorrect PIN. Try again.</p>}
         </div>

         {/* PIN Dots */}
         <div className="flex gap-4 mb-10">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className={`w-6 h-6 rounded-full border-2 ${
                i < pinInput.length ? 'bg-slate-800 border-slate-800' : 'border-slate-300'
              }`} />
            ))}
         </div>

         {/* Numpad */}
         <div className="grid grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
              <button 
                key={num}
                onClick={() => handleUnlock(num.toString())}
                className="w-20 h-20 rounded-full bg-white shadow-md border border-slate-200 text-3xl font-bold text-slate-800 active:bg-slate-100"
              >
                {num}
              </button>
            ))}
            <div />
            <button 
                onClick={() => handleUnlock('0')}
                className="w-20 h-20 rounded-full bg-white shadow-md border border-slate-200 text-3xl font-bold text-slate-800 active:bg-slate-100"
              >
                0
            </button>
            <button 
              onClick={() => setPinInput(prev => prev.slice(0, -1))}
              className="w-20 h-20 flex items-center justify-center text-slate-500"
            >
              <Trash2 />
            </button>
         </div>
      </div>
    );
  };

  const renderDashboard = () => {
    if (!activeProfile) return null;

    // Filter out medications that have safety warnings from the Dashboard view
    const dashboardMeds = activeMeds.filter(m => !m.safetyWarning);

    const sortedMeds = [...dashboardMeds].sort((a, b) => {
      const aTaken = isTakenToday(a.id);
      const bTaken = isTakenToday(b.id);
      return aTaken === bTaken ? 0 : aTaken ? 1 : -1;
    });

    const pendingMeds = dashboardMeds.filter(m => !isTakenToday(m.id));
    const finishedForDay = dashboardMeds.length > 0 && pendingMeds.length === 0;

    return (
      <div className="pb-32 animate-in fade-in duration-500">
        {renderHeader()}

        <div className="p-4 max-w-2xl mx-auto space-y-6">
           
           {/* Allergy/Condition Warning Banner */}
           {activeProfile.allergies && (
             <div className="bg-red-50 border border-red-100 rounded-2xl p-4 flex items-center gap-3">
                <AlertTriangle className="text-red-500 shrink-0" size={20} />
                <p className="text-red-800 text-sm font-medium">
                   Medical Alert: {activeProfile.allergies}
                </p>
             </div>
           )}

           {/* Status Cards */}
           {finishedForDay ? (
             <div className="bg-emerald-100 border-2 border-emerald-200 rounded-3xl p-6 text-center shadow-sm">
                <div className="w-16 h-16 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-3 text-white">
                  <Check size={40} strokeWidth={3} />
                </div>
                <h2 className="text-2xl font-bold text-emerald-800">All Done!</h2>
                <p className="text-emerald-700 font-medium text-lg">You have taken all your medications for today.</p>
             </div>
           ) : (
             <div className="bg-amber-50 border-2 border-amber-200 rounded-3xl p-6 flex items-start gap-4">
               <div className="bg-amber-100 p-3 rounded-full text-amber-600">
                 <Bell size={32} />
               </div>
               <div>
                 <h2 className="text-xl font-bold text-slate-800">Action Needed</h2>
                 <p className="text-slate-600 text-lg leading-snug">You have <span className="font-bold text-slate-900">{pendingMeds.length}</span> medications left to take today.</p>
               </div>
             </div>
           )}

           <div>
              <h3 className="text-2xl font-bold text-slate-800 mb-4 px-2">Your List</h3>
              {sortedMeds.length === 0 ? (
                <div className="text-center py-10 opacity-60">
                  <p className="text-xl">
                    {activeMeds.length > 0 ? "All meds hidden due to safety alerts." : "No medications yet."}
                  </p>
                </div>
              ) : (
                sortedMeds.map(med => (
                  <MedicationCard
                    key={med.id}
                    medication={med}
                    takenToday={isTakenToday(med.id)}
                    remainingSupply={getRemainingSupply(med)}
                    onTake={handleTakeMed}
                  />
                ))
              )}
           </div>
        </div>
      </div>
    );
  };

  const renderCareTeam = () => {
    if (!activeProfile) return null;
    
    // Ensure contacts is initialized
    const contacts = activeProfile.contacts || [];

    const getRoleIcon = (role: ContactRole) => {
      switch(role) {
        case 'Primary Doctor': return <Stethoscope size={24} className="text-blue-600" />;
        case 'Pharmacy': return <Pill size={24} className="text-emerald-600" />;
        case 'Emergency': return <AlertTriangle size={24} className="text-red-600" />;
        case 'Caregiver': return <Heart size={24} className="text-pink-600" />;
        case 'Specialist': return <BriefcaseMedical size={24} className="text-purple-600" />;
        default: return <User size={24} className="text-slate-600" />;
      }
    };

    const getRoleColor = (role: ContactRole) => {
      switch(role) {
        case 'Primary Doctor': return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'Pharmacy': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
        case 'Emergency': return 'bg-red-100 text-red-800 border-red-200';
        case 'Caregiver': return 'bg-pink-100 text-pink-800 border-pink-200';
        case 'Specialist': return 'bg-purple-100 text-purple-800 border-purple-200';
        default: return 'bg-slate-100 text-slate-800 border-slate-200';
      }
    };

    return (
      <div className="pb-32 min-h-screen bg-slate-50 animate-in fade-in">
        {renderHeader()}

        <div className="p-4 max-w-2xl mx-auto space-y-8 mt-2">
           <div className="px-2">
              <h1 className="text-3xl font-extrabold text-slate-900">Care Team</h1>
              <p className="text-lg text-slate-500 font-medium">Important contacts for {activeProfile.name}</p>
           </div>
           
           {/* Add New Contact Form */}
           <div className="bg-white p-6 rounded-3xl shadow-md border border-slate-200">
             <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
               <div className="bg-slate-900 text-white p-2 rounded-xl">
                 <UserPlus size={24} />
               </div>
               <h2 className="text-xl font-bold text-slate-800">Add New Contact</h2>
             </div>

             <div className="space-y-4">
               <div>
                 <label className="block text-slate-400 font-bold text-sm uppercase mb-1">Role</label>
                 <div className="relative">
                    <select 
                      value={contactRole}
                      onChange={(e) => setContactRole(e.target.value as ContactRole)}
                      className="w-full bg-slate-50 p-4 rounded-xl border border-slate-200 text-lg font-bold outline-none focus:ring-2 focus:ring-slate-300 appearance-none text-slate-800"
                    >
                      <option value="Primary Doctor">Primary Doctor</option>
                      <option value="Pharmacy">Pharmacy</option>
                      <option value="Emergency">Emergency Contact</option>
                      <option value="Caregiver">Caregiver</option>
                      <option value="Specialist">Specialist</option>
                      <option value="Other">Other</option>
                    </select>
                    <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                 </div>
               </div>

               <div>
                 <label className="block text-slate-400 font-bold text-sm uppercase mb-1">Name</label>
                 <input 
                    className="w-full text-lg font-bold text-slate-800 bg-slate-50 p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary placeholder:text-slate-300"
                    placeholder="e.g. Dr. Smith"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                  />
               </div>

               <div>
                 <label className="block text-slate-400 font-bold text-sm uppercase mb-1">Phone Number</label>
                 <input 
                    className="w-full text-lg font-bold text-slate-800 bg-slate-50 p-4 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-primary placeholder:text-slate-300"
                    placeholder="555-0123"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
               </div>

               <button 
                onClick={handleAddContact}
                className="w-full bg-slate-900 text-white font-bold text-xl py-4 rounded-xl mt-2 active:scale-[0.98] transition-all shadow-lg hover:bg-slate-800"
               >
                 Add Contact
               </button>
             </div>
           </div>

           {/* Contacts List */}
           <div className="space-y-4">
             <h3 className="text-xl font-bold text-slate-800 px-2">Saved Contacts ({contacts.length})</h3>
             
             {contacts.length === 0 ? (
               <div className="text-center py-10 opacity-50 border-2 border-dashed border-slate-200 rounded-3xl">
                 <p className="text-lg">No contacts added yet.</p>
               </div>
             ) : (
               contacts.map(contact => (
                 <div key={contact.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative">
                    <button 
                      type="button"
                      onClick={(e) => requestDeleteContact(contact.id, e)}
                      className="absolute top-4 right-4 text-slate-300 hover:text-red-500 p-2 z-10 hover:bg-red-50 rounded-full transition-colors"
                    >
                      <Trash2 size={20} className="pointer-events-none" />
                    </button>

                    <div className="flex items-center gap-4 mb-4">
                       <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 ${getRoleColor(contact.role)}`}>
                          {getRoleIcon(contact.role)}
                       </div>
                       <div>
                          <p className="text-sm font-bold text-slate-400 uppercase tracking-wide">{contact.role}</p>
                          <h4 className="text-2xl font-bold text-slate-900 leading-tight">{contact.name}</h4>
                          <p className="text-slate-500 font-medium">{contact.phone}</p>
                       </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                       <a 
                         href={`tel:${contact.phone}`} 
                         className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold py-3 rounded-xl transition-colors active:scale-95"
                       >
                         <Phone size={20} /> Call
                       </a>
                       <a 
                         href={`sms:${contact.phone}`} 
                         className="flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold py-3 rounded-xl transition-colors active:scale-95"
                       >
                         <MessageSquare size={20} /> Text
                       </a>
                    </div>
                 </div>
               ))
             )}
           </div>

        </div>
      </div>
    );
  };

  const renderAddMedication = () => (
    <div className="pb-32 animate-in slide-in-from-bottom-5 duration-500">
       {renderHeader()}
       <div className="bg-white p-6 shadow-sm border-b border-slate-200 sticky top-20 z-20 flex items-center">
          <button onClick={() => {
            resetMedForm();
            setView(ViewState.MEDICATIONS);
          }} className="text-lg text-slate-500 font-medium p-2">Cancel</button>
          <h2 className="flex-1 text-center font-bold text-2xl text-slate-800">
            {editingMedId ? 'Edit Medicine' : 'Add Medicine'}
          </h2>
          <div className="w-16"></div> 
       </div>

       <div className="px-6 max-w-2xl mx-auto mt-6 space-y-8">
          
          <div className="space-y-6">
             <div>
               <label className="block text-slate-900 font-extrabold mb-2 text-xl">Medicine Name</label>
               <input 
                  type="text" 
                  value={newMedName}
                  onChange={e => setNewMedName(e.target.value)}
                  placeholder="Name on bottle"
                  className="w-full p-5 text-xl bg-white border-2 border-slate-200 rounded-2xl focus:border-primary focus:ring-4 focus:ring-primary/20 outline-none transition-all placeholder:text-slate-300"
               />
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-900 font-extrabold mb-2 text-lg">Strength</label>
                  <input 
                      type="text" 
                      value={newMedDosage}
                      onChange={e => setNewMedDosage(e.target.value)}
                      placeholder="e.g. 10mg"
                      className="w-full p-5 text-xl bg-white border-2 border-slate-200 rounded-2xl outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-slate-900 font-extrabold mb-2 text-lg">Total Pills</label>
                  <input 
                      type="number" 
                      value={newMedTotal}
                      onChange={e => setNewMedTotal(Number(e.target.value))}
                      className="w-full p-5 text-xl bg-white border-2 border-slate-200 rounded-2xl outline-none focus:border-primary"
                  />
                </div>
             </div>

             <div>
               <label className="block text-slate-900 font-extrabold mb-2 text-xl">How Often?</label>
               <div className="grid grid-cols-2 gap-3">
                 {['Daily', 'Twice Daily', 'Weekly', 'As Needed'].map(freq => (
                   <button
                     key={freq}
                     onClick={() => setNewMedFreq(freq as any)}
                     className={`py-4 px-2 rounded-2xl border-2 font-bold text-lg transition-all ${
                       newMedFreq === freq 
                       ? 'bg-primary text-white border-primary shadow-lg scale-[1.02]' 
                       : 'bg-white text-slate-500 border-slate-200'
                     }`}
                   >
                     {freq}
                   </button>
                 ))}
               </div>
             </div>

             <div>
               <label className="block text-slate-900 font-extrabold mb-2 text-xl">Special Instructions</label>
               <textarea 
                  value={newMedInstructions}
                  onChange={e => setNewMedInstructions(e.target.value)}
                  placeholder="e.g. With food"
                  rows={2}
                  className="w-full p-5 text-xl bg-white border-2 border-slate-200 rounded-2xl focus:border-primary outline-none resize-none"
               />
             </div>

             {/* Manual Safety Warning Input - Added since AI is removed */}
             <div className="bg-red-50 p-4 rounded-2xl border border-red-100">
               <label className="block text-red-800 font-extrabold mb-2 text-lg flex items-center gap-2">
                 <AlertTriangle size={20} /> Safety Warning (Optional)
               </label>
               <p className="text-red-600 text-sm mb-2">If this medication has known allergies or interactions, enter them here. It will hide the med from the daily list.</p>
               <input 
                  type="text" 
                  value={newMedWarning}
                  onChange={e => setNewMedWarning(e.target.value)}
                  placeholder="e.g. Contains Penicillin"
                  className="w-full p-4 text-lg bg-white border-2 border-red-200 rounded-xl focus:border-red-500 outline-none text-red-900 placeholder:text-red-200"
               />
             </div>

             <button 
               onClick={handleSaveMedication}
               className="w-full bg-slate-900 text-white font-bold text-2xl py-5 rounded-2xl shadow-xl mt-6 active:scale-[0.98] transition-all flex justify-center items-center gap-2"
             >
               {editingMedId ? 'Update Medicine' : 'Save Medicine'}
             </button>
          </div>
       </div>
    </div>
  );

  const renderMedicationsList = () => {
    if (!activeProfile) return null;
    return (
      <div className="pb-32 animate-in fade-in duration-500">
        {renderHeader()}
        <div className="px-6 py-6 max-w-2xl mx-auto">
          <h1 className="text-3xl font-extrabold text-slate-900 mb-1">My Meds</h1>
          <p className="text-lg text-slate-500 mb-6">Full list for {activeProfile.name}</p>
        
          <div className="space-y-4">
            {activeMeds.length === 0 ? (
               <p className="text-center text-slate-400 mt-10 text-xl font-medium">Your cabinet is empty.</p>
            ) : (
              activeMeds.map(med => {
                const formattedName = med.name.charAt(0).toUpperCase() + med.name.slice(1);
                const title = `${formattedName} ${med.dosage}`;
                const hasWarning = !!med.safetyWarning;
                
                return (
                  <div key={med.id} className={`bg-white p-6 rounded-3xl shadow-sm border-2 flex justify-between items-center ${
                      hasWarning ? 'border-red-200 bg-red-50' : 'border-slate-100'
                  }`}>
                     <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className={`font-extrabold text-2xl ${hasWarning ? 'text-red-900' : 'text-slate-800'}`}>
                             {title}
                          </h3>
                          {hasWarning && (
                            <span className="inline-flex items-center gap-1 bg-red-200 text-red-800 text-xxs font-extrabold px-2 py-1 rounded-full uppercase tracking-wide">
                              <AlertTriangle size={10} />
                              Safety Alert
                            </span>
                          )}
                        </div>
                        <p className="text-slate-500 text-lg font-medium mt-1">{med.frequency}</p>
                        <p className="text-slate-400 font-medium mt-1">In Bottle: {getRemainingSupply(med)}</p>
                        {hasWarning && (
                          <p className="text-red-600 text-sm font-bold mt-2">{med.safetyWarning}</p>
                        )}
                     </div>
                     <div className="flex items-center gap-2 ml-2">
                       <button 
                         type="button"
                         onClick={(e) => handleEditMed(med, e)}
                         className="p-3 text-slate-400 hover:text-primary hover:bg-slate-50 rounded-2xl transition-colors relative z-10"
                         aria-label="Edit medication"
                       >
                         <Edit2 size={24} className="pointer-events-none" />
                       </button>
                       <button 
                        type="button"
                        onClick={(e) => requestDeleteMed(med.id, e)}
                        className="p-3 text-slate-300 hover:text-alert hover:bg-red-50 rounded-2xl transition-colors relative z-10"
                        aria-label="Delete medication"
                       >
                          <Trash2 size={24} className="pointer-events-none" />
                       </button>
                     </div>
                  </div>
                );
              })
            )}
            
            <button 
              onClick={() => {
                resetMedForm();
                setView(ViewState.ADD_MEDICATION);
              }}
              className="w-full py-6 mt-8 border-4 border-dashed border-slate-200 text-slate-400 font-bold text-xl rounded-3xl hover:bg-slate-50 transition-colors flex items-center justify-center gap-3"
            >
              <Plus size={32} />
              Add New
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderProfiles = () => (
    <div className="pb-32 animate-in fade-in duration-500">
      {renderHeader()}
      
      <div className="px-6 pt-6 pb-2 max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-slate-900">Profiles</h1>
        <p className="text-slate-500 mt-2 text-xl">Manage family settings.</p>
      </div>

      <div className="px-6 max-w-2xl mx-auto space-y-6 mt-6">
         {profiles.map(profile => (
           <button 
            key={profile.id}
            onClick={() => {
              setEditingProfileId(profile.id);
              setEditForm(profile);
              setView(ViewState.PROFILE_DETAILS);
            }}
            className={`w-full flex items-center justify-between p-6 rounded-3xl border-2 transition-all border-slate-100 bg-white shadow-md hover:bg-slate-50`}
           >
              <div className="flex items-center gap-6">
                 <div className={`w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-inner ${profile.avatarColor}`}>
                   {profile.name.charAt(0)}
                 </div>
                 <div className="text-left">
                   <h3 className="font-bold text-2xl text-slate-800">{profile.name}</h3>
                   <p className="text-slate-500 text-lg font-medium">{profile.isSelf ? 'Me' : 'Family'}</p>
                 </div>
              </div>
              <div className="bg-slate-100 text-slate-400 p-3 rounded-full">
                  <Edit2 size={20}/>
              </div>
           </button>
         ))}

         {/* Removed Add New Person Button from here as requested */}

         <button 
           onClick={handleLogout}
           className="w-full py-6 mt-4 bg-slate-200 text-slate-600 font-bold text-xl rounded-3xl hover:bg-slate-300 transition-colors flex items-center justify-center gap-3"
         >
           <Lock size={24} />
           Lock App
         </button>
      </div>
    </div>
  );

  // --- Main Render ---

  if (view === ViewState.ONBOARDING) return renderOnboarding();
  if (view === ViewState.LOCK_SCREEN) return renderLockScreen();
  if (view === ViewState.PROFILE_DETAILS) return renderProfileDetails();

  return (
    <div className="min-h-screen font-sans text-slate-800 bg-slate-50 selection:bg-primary/30 relative">
       {view === ViewState.DASHBOARD && renderDashboard()}
       {view === ViewState.MEDICATIONS && renderMedicationsList()}
       {view === ViewState.ADD_MEDICATION && renderAddMedication()}
       {view === ViewState.PROFILES && renderProfiles()}
       {view === ViewState.CARE_TEAM && renderCareTeam()}
       
       {renderDeleteModal()}

       <div className="h-28"></div> {/* Larger spacer for nav */}
       <Navigation currentView={view} setView={setView} />
    </div>
  );
};

export default App;