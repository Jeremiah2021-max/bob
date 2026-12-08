/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  X, ArrowLeft, ArrowRight, MapPin, Info, 
  BookOpen, Sparkles, Rocket, DollarSign, Clock, Shirt, Footprints, ShoppingBag,
} from 'lucide-react';
import { Request, User, DEFAULT_GIG_CATEGORIES } from '../types';


interface PostRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (request: Omit<Request, 'id' | 'clientName' | 'clientAvatar' | 'isCompleted' | 'createdAt'>) => void;
  user: User;
}

export default function PostRequestModal({ isOpen, onClose, onSubmit, user }: PostRequestModalProps) {
  const [step, setStep] = useState(1);
  const [category, setCategory] = useState<string>('errands');
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [urgency, setUrgency] = useState<'ASAP' | 'Today' | 'This Week'>('ASAP');
  
  // Step 2 Location Info
  const [locationName, setLocationName] = useState('');
  const [selectedSchool, setSelectedSchool] = useState('');
  const [schoolSearch, setSchoolSearch] = useState('');
  const [locationType, setLocationType] = useState<'campus' | 'offcampus'>('campus');
  const [offCampusAddress, setOffCampusAddress] = useState('');
  const [agreedTerms, setRefTerms] = useState(true);

  // Mobile Money states removed — payment now uses wallet tokens
  const [paymentError, setPaymentError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const categoryOptions = Array.from(new Set([...DEFAULT_GIG_CATEGORIES, 'laundry', 'academic', 'errands', 'delivery', 'cleaning', category, customCategory].filter(Boolean)));
  const resolvedCategory = customCategory.trim() ? customCategory.trim() : category;

  const handleNext = () => {
    if (step < 2) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = async () => {
    if (!description || !budget || !locationName || !agreedTerms) return;

    setIsProcessing(true);
    setPaymentError('');

    try {
      onSubmit({
        category: resolvedCategory as any,
        title: description.slice(0, 40) + (description.length > 40 ? '...' : ''),
        description,
        budget: parseFloat(budget) || 10,
        urgency,
        locationName,
      });

      // Reset
      setCategory('errands');
      setCustomCategory('');
      setDescription('');
      setBudget('');
      setUrgency('ASAP');
      setLocationName('');
      setSelectedSchool('');
      setSchoolSearch('');
      setLocationType('campus');
      setOffCampusAddress('');
      setStep(1);
      onClose();
    } catch (err: any) {
      setPaymentError(err.message || 'Failed to post request.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
      <div className="w-full max-w-2xl bg-brand-bg rounded-3xl overflow-hidden shadow-2xl border border-outline-variant/30 animate-scale-in">
        
        {/* Modal Header */}
        <header className="bg-white px-6 h-16 border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {step > 1 && (
              <button
                type="button"
                onClick={handleBack}
                className="p-2 text-brand-secondary hover:text-primary rounded-full hover:bg-brand-bg transition-colors"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h3 className="font-display font-bold text-lg text-primary">Post a Request</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-brand-secondary hover:text-brand-error hover:bg-rose-50 rounded-full transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Wizard Progress Stepper Indicator */}
        <section className="bg-white px-6 py-4 border-b border-outline-variant/10 flex justify-between items-center">
          <div>
            <p className="text-[10px] font-bold text-primary tracking-widest uppercase">
              Step {step} of 2
            </p>
            <h4 className="font-display font-bold text-base text-on-surface">
              {step === 1 ? 'Service Details' : 'Location & Confirm'}
            </h4>
          </div>
          <div className="flex gap-1.5">
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step >= 1 ? 'w-10 bg-primary' : 'w-6 bg-outline-variant'}`} />
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step >= 2 ? 'w-10 bg-primary' : 'w-6 bg-outline-variant'}`} />
          </div>
        </section>

        {/* Modal Active Step Panel Content */}
        <main className="p-6 max-h-[calc(100vh-250px)] overflow-y-auto custom-scrollbar flex flex-col gap-5">
          
          {/* STEP 1: DETAILED SPECS */}
          {step === 1 && (
            <>
              {/* Category Picker Selector */}
              <div>
                <label className="block text-[10px] font-bold tracking-wider text-brand-secondary uppercase mb-3 ml-1">
                  Choose Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {categoryOptions.slice(0, 8).map((cat) => {
                    const id = String(cat);
                    const getCategoryIcon = (value: string) => {
                      switch (value) {
                        case 'laundry': return <Shirt className="w-5 h-5 text-primary" />;
                        case 'academic': return <BookOpen className="w-5 h-5 text-primary" />;
                        case 'errands': return <Footprints className="w-5 h-5 text-primary" />;
                        case 'delivery': return <ShoppingBag className="w-5 h-5 text-primary" />;
                        default: return <Sparkles className="w-5 h-5 text-primary" />;
                      }
                    };
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setCategory(id)}
                        className={`p-4 rounded-2xl flex flex-col items-center justify-center text-center gap-2 border-2 transition-all active:scale-[0.98] ${
                          category === id
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-transparent bg-white hover:bg-surface-container'
                        }`}
                      >
                        {getCategoryIcon(id)}
                        <span className="text-xs font-bold">{id.charAt(0).toUpperCase() + id.slice(1)}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="Add custom category"
                    className="flex-1 p-3 bg-white border border-outline-variant/35 rounded-xl focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const value = customCategory.trim();
                      if (!value) return;
                      setCategory(value.toLowerCase());
                      setCustomCategory('');
                    }}
                    className="px-3 py-3 bg-secondary-container text-on-secondary-container rounded-xl text-[10px] font-bold"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Task Description TextArea */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-brand-secondary ml-1" htmlFor="req-desc">
                  What do you need help with?
                </label>
                <textarea
                  id="req-desc"
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe your request in detail... (e.g. Need someone to tutor me on CS 101 arrays for 1.5 hours today before 5 PM)"
                  className="w-full p-4 bg-white border border-outline-variant/35 rounded-2xl focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold placeholder:text-outline-variant resize-none leading-relaxed"
                />
              </div>

              {/* Budget and Urgency Panel Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Estimated Budget Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-brand-secondary ml-1" htmlFor="req-budget">
                    Estimated Budget
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-sm text-on-surface">₵</span>
                    <input
                      id="req-budget"
                      type="number"
                      required
                      value={budget}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === '' || parseFloat(v) > 0) setBudget(v);
                      }}
                      onKeyDown={(e) => ['-', '+', 'e', 'E'].includes(e.key) && e.preventDefault()}
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      className="w-full pl-9 pr-4 py-3 bg-white border border-outline-variant/35 rounded-2xl focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-mono font-bold"
                    />
                  </div>
                </div>

                {/* Urgency selection Segmented controller */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-brand-secondary ml-1">
                    Urgency Status
                  </label>
                  <div className="bg-white p-1 rounded-2xl border border-outline-variant/35 flex w-full">
                    {['ASAP', 'Today', 'This Week'].map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUrgency(u as any)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                          urgency === u
                            ? 'bg-primary text-white shadow-sm'
                            : 'text-brand-secondary hover:text-on-surface'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Background illustrative campus image cards (Perfect screenshot match) */}
              <div className="relative h-32 rounded-2xl overflow-hidden border border-outline-variant/20 shadow-sm flex items-end p-4 text-white">
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10 z-10" />
                <div 
                  className="absolute inset-0 bg-cover bg-center" 
                  style={{ backgroundImage: `url('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=600')` }} 
                />
                <div className="z-20 relative">
                  <span className="text-[9px] uppercase font-bold tracking-widest text-primary-container block">
                    Campus Peer Network
                  </span>
                  <p className="font-bold text-sm mt-0.5 leading-snug">Reliable student helpers at your fingertips</p>
                </div>
              </div>
            </>
          )}

          {/* STEP 2: LOCATION */}
          {step === 2 && (
            <div className="flex flex-col gap-4">

              {/* Campus / Off-campus toggle */}
              <div className="bg-white p-1 rounded-2xl border border-outline-variant/35 flex">
                <button
                  type="button"
                  onClick={() => setLocationType('campus')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    locationType === 'campus' ? 'bg-primary text-white shadow-sm' : 'text-brand-secondary hover:text-on-surface'
                  }`}
                >
                  🎓 On Campus
                </button>
                <button
                  type="button"
                  onClick={() => setLocationType('offcampus')}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    locationType === 'offcampus' ? 'bg-primary text-white shadow-sm' : 'text-brand-secondary hover:text-on-surface'
                  }`}
                >
                  🏠 Off Campus / Residence
                </button>
              </div>

              {locationType === 'campus' ? (
                <>
                  {/* School Search */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider ml-1">
                      Select Your School
                    </label>
                    <input
                      type="text"
                      placeholder="Search school name..."
                      value={schoolSearch}
                      onChange={(e) => setSchoolSearch(e.target.value)}
                      className="w-full p-3 bg-white border border-outline-variant/35 rounded-xl focus:ring-1 focus:ring-primary focus:border-primary outline-none text-xs font-semibold"
                    />
                    {/* School list */}
                    <div className="max-h-40 overflow-y-auto flex flex-col gap-1 mt-1 custom-scrollbar">
                      {[
                        'University of Ghana, Legon',
                        'Kwame Nkrumah University of Science & Technology (KNUST)',
                        'University of Cape Coast (UCC)',
                        'Ashesi University',
                        'Ghana Institute of Management & Public Administration (GIMPA)',
                        'University of Professional Studies (UPSA)',
                        'Central University',
                        'Accra Technical University',
                        'Ho Technical University',
                        'Koforidua Technical University',
                        'Takoradi Technical University',
                        'University for Development Studies (UDS)',
                        'C.K. Tedam University of Technology & Applied Sciences',
                        'University of Energy & Natural Resources (UENR)',
                        'SD Dombo University of Business & Integrated Development Studies',
                        'Valley View University',
                        'Wisconsin International University College',
                        'Regent University College of Science & Technology',
                        'Methodist University',
                        'Catholic University College of Ghana',
                        'Pentecost University',
                        'Zenith University College',
                        'BlueCrest University College',
                        'Lancaster University Ghana',
                        'University of Media Arts & Communications (UniMAC)',
                        'Ghana Communication Technology University (GCTU)',
                        'University of Mines & Technology (UMaT)',
                        'Ghana Institute of Journalism (GIJ)',
                        'National Film & Television Institute (NAFTI)',
                        'Accra Institute of Technology (AIT)',
                      ]
                        .filter(s => s.toLowerCase().includes(schoolSearch.toLowerCase()))
                        .map(school => (
                          <button
                            key={school}
                            type="button"
                            onClick={() => {
                              setSelectedSchool(school);
                              setSchoolSearch(school);
                              setLocationName('');
                            }}
                            className={`text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                              selectedSchool === school
                                ? 'bg-primary/10 text-primary border border-primary/30'
                                : 'bg-white hover:bg-brand-bg border border-outline-variant/20 text-on-surface'
                            }`}
                          >
                            {school}
                          </button>
                        ))}
                    </div>
                  </div>

                  {/* Campus spots quick-pick (shown after school is selected) */}
                  {selectedSchool && (
                    <div className="flex flex-col gap-2 animate-fade-in">
                      <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider ml-1">
                        Campus Spot
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {[
                          'Main Library',
                          'Student Centre',
                          'Science Block',
                          'Administration Building',
                          'Hostel / Hall Entrance',
                          'Cafeteria / Canteen',
                          'Sports Complex',
                          'Faculty of Engineering',
                          'Health Centre / Clinic',
                        ].map(spot => (
                          <button
                            key={spot}
                            type="button"
                            onClick={() => setLocationName(`${spot}, ${selectedSchool}`)}
                            className={`p-2 rounded-xl border text-[10px] font-bold transition-all text-left ${
                              locationName === `${spot}, ${selectedSchool}`
                                ? 'border-primary bg-primary/5 text-primary'
                                : 'border-outline-variant/30 bg-white text-brand-secondary hover:bg-brand-bg'
                            }`}
                          >
                            {spot}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Specific room/block input */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-brand-secondary ml-1" htmlFor="req-location">
                      Specific Building / Room / Block
                    </label>
                    <input
                      id="req-location"
                      type="text"
                      value={locationName}
                      onChange={(e) => setLocationName(e.target.value)}
                      placeholder={selectedSchool ? `e.g. Mensah Sarbah Hall, Room 12, ${selectedSchool}` : 'Select a school first, then type exact spot'}
                      className="w-full p-3.5 bg-white border border-outline-variant/35 rounded-xl focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold"
                    />
                    <p className="text-[10px] text-brand-secondary italic ml-1">
                      Be specific — room number, block, or landmark so helpers find you fast.
                    </p>
                  </div>
                </>
              ) : (
                /* OFF-CAMPUS / RESIDENCE */
                <div className="flex flex-col gap-3 animate-fade-in">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 flex gap-2">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                    <span>For off-campus requests, provide a clear street address or landmark so the helper can reach you easily.</span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-bold text-brand-secondary ml-1">
                      Street Address / Area
                    </label>
                    <input
                      type="text"
                      value={offCampusAddress}
                      onChange={(e) => {
                        setOffCampusAddress(e.target.value);
                        setLocationName(e.target.value);
                      }}
                      placeholder="e.g. 14 Boundary Road, East Legon, Accra"
                      className="w-full p-3.5 bg-white border border-outline-variant/35 rounded-xl focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold"
                    />
                  </div>

                  {/* Common residential areas quick-pick */}
                  <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider ml-1">
                    Common Areas (tap to fill)
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      'East Legon, Accra',
                      'Adenta, Accra',
                      'Madina, Accra',
                      'Kasoa, Central Region',
                      'Kumasi City Centre',
                      'Ayeduase, Kumasi',
                      'Kotei, Kumasi',
                      'Sakumono, Tema',
                      'Cape Coast Central',
                    ].map(area => (
                      <button
                        key={area}
                        type="button"
                        onClick={() => {
                          setOffCampusAddress(area);
                          setLocationName(area);
                        }}
                        className={`p-2 rounded-xl border text-[10px] font-bold transition-all text-left ${
                          locationName === area
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-outline-variant/30 bg-white text-brand-secondary hover:bg-brand-bg'
                        }`}
                      >
                        {area}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-4 bg-brand-container/60 rounded-xl border border-outline-variant/30 flex gap-3 text-xs leading-relaxed text-brand-secondary">
                <Info className="w-5 h-5 text-primary shrink-0 animate-pulse" />
                <p>
                  {locationType === 'campus'
                    ? 'Most campus students prefer meeting at the Common Room or Hall Entrance for safety and visibility.'
                    : 'Make sure your address is accurate — helpers use it to navigate to you directly.'}
                </p>
              </div>
            </div>
          )}

          {/* STEP 3: REVIEW DETAILS AND CONFIRM */}
          {step === 3 && (
            <div className="flex flex-col gap-4">
              <div className="p-5 bg-white rounded-2xl border border-outline-variant/30 shadow-sm flex flex-col gap-3">
                <h5 className="text-[10px] uppercase font-bold tracking-wider text-brand-secondary">
                  Confirm Gig Details
                </h5>
                <div className="flex justify-between items-baseline border-b border-outline-variant/10 pb-2">
                  <h4 className="font-display font-bold text-lg text-primary capitalize">{category} help</h4>
                  <span className="text-xl font-bold text-on-surface">₵{budget}</span>
                </div>
                <p className="text-sm font-semibold text-brand-secondary leading-relaxed pt-1">
                  {description}
                </p>
                <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-outline-variant/10 text-xs">
                  <div>
                    <span className="text-brand-secondary block font-bold text-[10px] uppercase tracking-wider">Urgency Status</span>
                    <span className="font-semibold text-on-surface">{urgency}</span>
                  </div>
                  <div>
                    <span className="text-brand-secondary block font-bold text-[10px] uppercase tracking-wider">Meetup Location</span>
                    <span className="font-semibold text-on-surface">{locationName}</span>
                  </div>
                </div>
              </div>

              {/* T&C check option */}
              <label className="p-4 bg-white/40 border border-dashed border-outline-variant/60 rounded-xl flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreedTerms}
                  onChange={(e) => setRefTerms(e.target.checked)}
                  className="w-5 h-5 rounded border-outline-variant text-primary focus:ring-primary mt-0.5"
                />
                <span className="text-xs text-brand-secondary leading-relaxed">
                  I agree to Bob's <span className="text-primary underline font-bold">Terms of Service</span>. I understand my payment will be securely held in the App Escrow Account until the worker completes the task.
                </span>
              </label>

              {/* Token escrow note */}
              <div className="bg-brand-bg rounded-xl p-3 border border-outline-variant/20 text-[11px] text-brand-secondary flex justify-between items-center">
                <span>Tokens to hold in escrow:</span>
                <span className="font-mono font-bold text-primary">{(Number(budget) || 0).toFixed(2)} tokens</span>
              </div>

              {paymentError && (
                <div className="p-3 bg-rose-50 border border-brand-error/20 rounded-xl text-xs text-brand-error">
                  {paymentError}
                </div>
              )}
            </div>
          )}
        </main>

        {/* Modal Wizard Bottom Footer Action Bar */}
        <footer className="bg-white border-t border-outline-variant/20 p-4 flex justify-end gap-3 shrink-0">
          {step > 1 && (
            <button
              type="button"
              onClick={handleBack}
              className="px-5 py-3 rounded-xl border border-outline-variant text-xs font-bold text-brand-secondary hover:bg-brand-bg transition-colors"
            >
              Back
            </button>
          )}

          {step < 2 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={!description || !budget}
              className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center gap-1 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!locationName || isProcessing}
              className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center gap-1 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              {isProcessing ? (
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
              ) : (
                <Rocket className="w-4 h-4" />
              )}
              <span>Post Request ({budget ? `${Number(budget).toFixed(0)} tokens` : '0 tokens'})</span>
            </button>
          )}
        </footer>

        {paymentError && (
          <div className="absolute bottom-20 left-5 right-5 p-3 bg-rose-50 border border-brand-error/20 rounded-xl text-xs text-brand-error z-10">
            {paymentError}
          </div>
        )}

      </div>
    </div>
  );
}
