/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  X, ArrowLeft, ArrowRight, MapPin, CheckCircle, Info, 
  BookOpen, Sparkles, Rocket, DollarSign, Clock, Shirt, Footprints, ShoppingBag,
  Smartphone, AlertCircle, Loader2
} from 'lucide-react';import { Request, User, DEFAULT_GIG_CATEGORIES } from '../types';

const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3000';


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

  // Mobile Money integration states
  const [momoNumber, setMomoNumber] = useState('');
  const [momoNetwork, setMomoNetwork] = useState<'mtn' | 'telecel'>('mtn');
  const [phoneError, setPhoneError] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentState, setPaymentState] = useState<'Idle' | 'Waiting' | 'Approved' | 'Failed' | 'OTPRequired' | 'PINRequired'>('Idle');
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [otpValue, setOtpValue] = useState('');
  const [pinValue, setPinValue] = useState('');
  const [paystackReference, setPaystackReference] = useState('');
  const [isSubmittingAuthStep, setIsSubmittingAuthStep] = useState(false);
  const [authErrorMessage, setAuthErrorMessage] = useState('');

  // ⚠️ useEffect must come BEFORE any early return to comply with React rules of hooks
  useEffect(() => {
    if (!activeRequestId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/bookings/requests/${activeRequestId}`, { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        const status = data.request?.paymentStatus || data.paymentStatus;
        if (status === 'Paid' || status === 'SUCCESS') {
          setPaymentState('Approved');
          setIsProcessing(false);
          clearInterval(interval);
        } else if (status === 'Failed' || status === 'FAILED') {
          setPaymentState('Failed');
          setIsProcessing(false);
          setPaymentError('Mobile Money payment authorization failed. Please try again.');
          clearInterval(interval);
        }
      } catch {}
    }, 3000);
    return () => clearInterval(interval);
  }, [activeRequestId]);

  if (!isOpen) return null;

  const categoryOptions = Array.from(new Set([...DEFAULT_GIG_CATEGORIES, 'laundry', 'academic', 'errands', 'delivery', 'cleaning', category, customCategory].filter(Boolean)));
  const resolvedCategory = customCategory.trim() ? customCategory.trim() : category;

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmit = async () => {
    if (!description || !budget || !locationName || !agreedTerms) return;

    const phoneClean = momoNumber.trim().replace(/\D/g, '');
    if (!phoneClean) {
      setPhoneError('Mobile Money phone number is required.');
      return;
    }
    // Ghanaian phone validation (starts with 0 or 233, 9 to 12 digits total)
    if (!/^(0|233)?[235][0-9]{8}$/.test(phoneClean)) {
      setPhoneError('Please enter a valid Ghanaian phone number (e.g., 0541234567).');
      return;
    }

    setPhoneError('');
    setIsProcessing(true);
    setPaymentError('');

    try {
      console.log('[PostRequestModal] Dispatching Custom Request payment push request to server...');
      const response = await fetch(`${API_BASE}/api/requests/initiate`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          title: description.slice(0, 40) + (description.length > 40 ? '...' : ''),
          description,
          budget: Number(budget),
          urgency,
          locationName,
          phoneNumber: phoneClean,
          network: momoNetwork,
          clientId: user.id || 'usr_anonymous',
          clientName: user.name || 'Anonymous Client',
          customerEmail: user.email || 'jerryjkm123@gmail.com',
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || errData.message || 'Payment initiation failed.');
      }

      const data = await response.json();
      console.log('[PostRequestModal] Request payment push initiated:', data);

      if (data.success && data.requestId) {
        setActiveRequestId(data.requestId);
        setPaystackReference(data.referenceNumber || data.requestId);
        
        if (data.paystackStatus === 'send_otp') {
          setPaymentState('OTPRequired');
        } else if (data.paystackStatus === 'send_pin') {
          setPaymentState('PINRequired');
        } else {
          setPaymentState('Waiting');
        }
      } else {
        throw new Error(data.message || 'Failed to trigger Mobile Money push notification.');
      }
    } catch (err: any) {
      console.error('[PostRequestModal] Request payment initialization error:', err);
      setPaymentError(err.message || 'Unable to connect to payment server. Please verify keys or try again.');
      setIsProcessing(false);
    }
  };

  const handleSubmitOTP = async () => {
    if (!otpValue.trim()) {
      setAuthErrorMessage('Please enter the verification code (OTP).');
      return;
    }

    setIsSubmittingAuthStep(true);
    setAuthErrorMessage('');

    try {
      console.log(`[PostRequestModal] Submitting OTP for request: ${activeRequestId}, reference: ${paystackReference}`);
      const response = await fetch(`${API_BASE}/api/bookings/submit-otp`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: activeRequestId,
          otp: otpValue.trim(),
          reference: paystackReference,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'OTP verification failed.');
      }

      console.log('[PostRequestModal] OTP submitted successfully:', data);

      if (data.paystackStatus === 'send_pin') {
        setPaymentState('PINRequired');
        setAuthErrorMessage('');
        setPinValue('');
      } else if (data.paystackStatus === 'success' || data.paystackStatus === 'pending' || data.paystackStatus === 'Waiting' || !data.paystackStatus) {
        setPaymentState('Waiting');
      } else {
        setPaymentState('Waiting');
      }
    } catch (err: any) {
      console.error('[PostRequestModal] Error submitting OTP:', err);
      setAuthErrorMessage(err.message || 'Verification failed. Please check the code and try again.');
    } finally {
      setIsSubmittingAuthStep(false);
    }
  };

  const handleSubmitPIN = async () => {
    if (!pinValue.trim()) {
      setAuthErrorMessage('Please enter your Mobile Money PIN.');
      return;
    }

    setIsSubmittingAuthStep(true);
    setAuthErrorMessage('');

    try {
      console.log(`[PostRequestModal] Submitting PIN for request: ${activeRequestId}, reference: ${paystackReference}`);
      const response = await fetch(`${API_BASE}/api/bookings/submit-pin`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: activeRequestId,
          pin: pinValue.trim(),
          reference: paystackReference,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'PIN verification failed.');
      }

      console.log('[PostRequestModal] PIN submitted successfully:', data);

      if (data.paystackStatus === 'send_otp') {
        setPaymentState('OTPRequired');
        setAuthErrorMessage('');
        setOtpValue('');
      } else if (data.paystackStatus === 'success' || data.paystackStatus === 'pending' || data.paystackStatus === 'Waiting' || !data.paystackStatus) {
        setPaymentState('Waiting');
      } else {
        setPaymentState('Waiting');
      }
    } catch (err: any) {
      console.error('[PostRequestModal] Error submitting PIN:', err);
      setAuthErrorMessage(err.message || 'Verification failed. Please check the PIN and try again.');
    } finally {
      setIsSubmittingAuthStep(false);
    }
  };

  const handleFinish = () => {
    // Notify parent to generate local alerts & close
    onSubmit({
      category: resolvedCategory as any,
      title: description.slice(0, 40) + (description.length > 40 ? '...' : ''),
      description,
      budget: parseFloat(budget) || 10,
      urgency,
      locationName,
    });

    // Reset state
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
    setMomoNumber('');
    setPaymentState('Idle');
    setActiveRequestId(null);
    setStep(1);
    onClose();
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
              Step {step} of 3
            </p>
            <h4 className="font-display font-bold text-base text-on-surface">
              {step === 1 ? 'Details' : step === 2 ? 'Select Location' : 'Review & Confirm'}
            </h4>
          </div>
          {/* Stepper Progress bar visual */}
          <div className="flex gap-1.5">
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step >= 1 ? 'w-10 bg-primary' : 'w-6 bg-outline-variant'}`} />
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step >= 2 ? 'w-10 bg-primary' : 'w-6 bg-outline-variant'}`} />
            <div className={`h-1.5 rounded-full transition-all duration-300 ${step >= 3 ? 'w-10 bg-primary' : 'w-6 bg-outline-variant'}`} />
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

              {/* UPFRONT PAYMENT PANEL */}
              <div className="flex flex-col gap-2.5 bg-white border border-outline-variant/30 rounded-2xl p-4 shadow-sm">
                <h5 className="text-xs font-bold text-on-surface flex items-center gap-1.5 border-b border-outline-variant/10 pb-2">
                  <Smartphone className="w-4 h-4 text-primary" />
                  <span>Upfront Mobile Money Escrow Deposit</span>
                </h5>
                
                {/* Ghana local MoMo options */}
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {/* MTN Mobile Money Option */}
                  <label className={`flex items-center justify-between p-2.5 rounded-xl border-2 cursor-pointer transition-all ${
                    momoNetwork === 'mtn' ? 'border-primary bg-primary/5' : 'border-outline-variant/30 bg-white hover:bg-brand-bg'
                  }`}>
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="postMomoNetwork"
                        checked={momoNetwork === 'mtn'}
                        onChange={() => setMomoNetwork('mtn')}
                        className="hidden"
                      />
                      <div className="w-7 h-7 bg-[#FFCC00] rounded-lg flex items-center justify-center font-black text-[9px] text-black shrink-0 select-none">
                        MTN
                      </div>
                      <span className="font-bold text-[11px] text-on-surface">MTN MoMo</span>
                    </div>
                    {momoNetwork === 'mtn' && (
                      <CheckCircle className="w-4 h-4 text-primary fill-primary text-white" />
                    )}
                  </label>

                  {/* Telecel Cash Option */}
                  <label className={`flex items-center justify-between p-2.5 rounded-xl border-2 cursor-pointer transition-all ${
                    momoNetwork === 'telecel' ? 'border-primary bg-primary/5' : 'border-outline-variant/30 bg-white hover:bg-brand-bg'
                  }`}>
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="postMomoNetwork"
                        checked={momoNetwork === 'telecel'}
                        onChange={() => setMomoNetwork('telecel')}
                        className="hidden"
                      />
                      <div className="w-7 h-7 bg-[#E60000] text-white rounded-lg flex items-center justify-center font-black text-[9px] shrink-0 uppercase select-none">
                        TELE
                      </div>
                      <span className="font-bold text-[11px] text-on-surface">Telecel Cash</span>
                    </div>
                    {momoNetwork === 'telecel' && (
                      <CheckCircle className="w-4 h-4 text-primary fill-primary text-white" />
                    )}
                  </label>
                </div>

                {/* Momo Phone input */}
                <div className="relative mt-1">
                  <span className="absolute left-3 top-2.5 text-[10px] font-bold text-brand-secondary font-mono">
                    GH
                  </span>
                  <input
                    type="tel"
                    value={momoNumber}
                    onChange={(e) => {
                      setMomoNumber(e.target.value);
                      if (phoneError) setPhoneError('');
                    }}
                    className="w-full pl-9 pr-4 py-2 bg-brand-bg border border-outline-variant rounded-xl text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                    placeholder="e.g. 0541234567"
                    disabled={isProcessing}
                  />
                </div>
                {phoneError ? (
                  <p className="text-[10px] text-brand-error font-medium flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{phoneError}</span>
                  </p>
                ) : (
                  <p className="text-[9px] text-brand-secondary leading-normal">
                    Enter your Ghana MoMo number. Authorization prompt will be sent via STK Push.
                  </p>
                )}

                {/* Breakdown price note */}
                <div className="bg-brand-bg rounded-xl p-2.5 border border-outline-variant/10 text-[11px] text-brand-secondary mt-1 flex justify-between items-center">
                  <span>Escrow Security Deposit:</span>
                  <span className="font-mono font-bold text-on-surface">₵{(Number(budget) || 0).toFixed(2)}</span>
                </div>
              </div>

              {paymentError && (
                <div className="p-3 bg-rose-50 border border-brand-error/20 rounded-xl flex gap-2 text-xs text-brand-error">
                  <AlertCircle className="w-4 h-4 text-brand-error shrink-0 mt-0.5" />
                  <span>{paymentError}</span>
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

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={step === 1 ? !description || !budget : !locationName}
              className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center gap-1 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!agreedTerms || isProcessing}
              className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center gap-1.5 active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              {isProcessing && paymentState === 'Idle' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Rocket className="w-4 h-4" />
              )}
              <span>Pay & Publish Gig</span>
            </button>
          )}
        </footer>

        {/* ------------------ GORGEOUS GHANA MOBILE MONEY STK PUSH OVERLAY ------------------ */}
        {paymentState !== 'Idle' && (
          <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-center items-center p-6 text-center text-white animate-fade-in">
            
            {/* OTP VERIFICATION SCREEN */}
            {paymentState === 'OTPRequired' && (
              <div className="flex flex-col items-center gap-5 max-w-xs animate-scale-in">
                <div className="relative w-16 h-16 bg-[#FFCC00]/10 rounded-full flex items-center justify-center text-[#FFCC00]">
                  <Smartphone className="w-8 h-8 text-[#FFCC00] animate-pulse" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h4 className="font-display font-black text-lg tracking-tight text-[#FFCC00]">
                    Verification Required
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed font-mono">
                    Paystack has sent a one-time verification code (OTP) to your mobile number <span className="text-white font-bold underline">{momoNumber}</span>.
                  </p>
                </div>
                <div className="w-full flex flex-col gap-3">
                  <input
                    type="text"
                    maxLength={10}
                    value={otpValue}
                    onChange={(e) => setOtpValue(e.target.value)}
                    placeholder="Enter OTP Code"
                    className="w-full text-center tracking-widest font-mono font-bold text-lg bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                    disabled={isSubmittingAuthStep}
                  />
                  {authErrorMessage && (
                    <p className="text-xs text-rose-400 font-medium font-mono">
                      {authErrorMessage}
                    </p>
                  )}
                  <button
                    onClick={handleSubmitOTP}
                    disabled={isSubmittingAuthStep}
                    className="w-full py-3 bg-[#FFCC00] hover:bg-[#E6B800] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmittingAuthStep ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Verify and Continue</span>
                    )}
                  </button>
                </div>
                <button
                  onClick={() => {
                    setPaymentState('Idle');
                    setIsProcessing(false);
                  }}
                  className="mt-2 text-xs font-bold text-gray-400 hover:text-white border-b border-gray-600 hover:border-white transition-all cursor-pointer"
                  disabled={isSubmittingAuthStep}
                >
                  Cancel and Go Back
                </button>
              </div>
            )}

            {/* PIN VERIFICATION SCREEN */}
            {paymentState === 'PINRequired' && (
              <div className="flex flex-col items-center gap-5 max-w-xs animate-scale-in">
                <div className="relative w-16 h-16 bg-[#FFCC00]/10 rounded-full flex items-center justify-center text-[#FFCC00]">
                  <Smartphone className="w-8 h-8 text-[#FFCC00] animate-pulse" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h4 className="font-display font-black text-lg tracking-tight text-[#FFCC00]">
                    Enter MoMo PIN
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed font-mono">
                    Please authorize the ₵{(Number(budget) || 0).toFixed(2)} escrow deposit transaction by typing your MoMo PIN code below.
                  </p>
                </div>
                <div className="w-full flex flex-col gap-3">
                  <input
                    type="password"
                    maxLength={8}
                    value={pinValue}
                    onChange={(e) => setPinValue(e.target.value)}
                    placeholder="••••"
                    className="w-full text-center tracking-widest font-mono font-bold text-xl bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#FFCC00]"
                    disabled={isSubmittingAuthStep}
                  />
                  {authErrorMessage && (
                    <p className="text-xs text-rose-400 font-medium font-mono">
                      {authErrorMessage}
                    </p>
                  )}
                  <button
                    onClick={handleSubmitPIN}
                    disabled={isSubmittingAuthStep}
                    className="w-full py-3 bg-[#FFCC00] hover:bg-[#E6B800] text-black font-black text-xs uppercase tracking-wider rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isSubmittingAuthStep ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <span>Verify PIN</span>
                    )}
                  </button>
                </div>
                <button
                  onClick={() => {
                    setPaymentState('Idle');
                    setIsProcessing(false);
                  }}
                  className="mt-2 text-xs font-bold text-gray-400 hover:text-white border-b border-gray-600 hover:border-white transition-all cursor-pointer"
                  disabled={isSubmittingAuthStep}
                >
                  Cancel and Go Back
                </button>
              </div>
            )}

            {/* WAITING FOR APPROVAL STK PUSH POPUP */}
            {paymentState === 'Waiting' && (
              <div className="flex flex-col items-center gap-6 max-w-xs animate-scale-in">
                <div className="w-16 h-16 rounded-full bg-primary/20 border-2 border-primary border-t-transparent animate-spin flex items-center justify-center">
                  <Smartphone className="w-7 h-7 text-primary animate-pulse" />
                </div>
                <div className="flex flex-col gap-2">
                  <h4 className="font-display font-bold text-base text-primary">
                    Authorizing STK Push...
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed font-mono">
                    Check your phone for the ₵{(Number(budget) || 0).toFixed(2)} payment prompt from <span className="text-white font-bold underline uppercase">{momoNetwork}</span>.
                  </p>
                  <p className="text-[10px] text-brand-secondary leading-normal mt-2 border border-white/10 rounded-lg p-2 bg-white/5 font-mono">
                    ⚠️ Simulating carrier network response... It takes about 5 seconds to automatically confirm approval.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setPaymentState('Idle');
                    setIsProcessing(false);
                  }}
                  className="text-xs font-bold text-gray-400 hover:text-white border-b border-gray-600 hover:border-white transition-all cursor-pointer py-1"
                >
                  Cancel Payment
                </button>
              </div>
            )}

            {/* APPROVED & SECURED IN ESCROW */}
            {paymentState === 'Approved' && (
              <div className="flex flex-col items-center gap-6 max-w-xs animate-scale-in">
                <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-green-500/20">
                  <CheckCircle className="w-9 h-9" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h4 className="font-display font-black text-lg text-green-400">
                    Escrow Fund Secured! 🎉
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed font-mono">
                    ₵{(Number(budget) || 0).toFixed(2)} has been securely deposited and locked in the App Escrow vault. Your help request is now live!
                  </p>
                </div>
                <button
                  onClick={handleFinish}
                  className="w-full py-3 bg-green-500 hover:bg-green-600 text-white font-black text-xs uppercase tracking-wider rounded-xl transition-all shadow-md shadow-green-500/10 cursor-pointer"
                >
                  Go to Marketplace
                </button>
              </div>
            )}

            {/* PAYMENT FAILED */}
            {paymentState === 'Failed' && (
              <div className="flex flex-col items-center gap-6 max-w-xs animate-scale-in">
                <div className="w-16 h-16 bg-rose-500 rounded-full flex items-center justify-center text-white shadow-lg shadow-rose-500/20">
                  <AlertCircle className="w-9 h-9" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h4 className="font-display font-black text-lg text-rose-400">
                    Payment Failed
                  </h4>
                  <p className="text-xs text-gray-300 leading-relaxed font-mono">
                    {paymentError || 'Mobile Money transaction was rejected or timed out.'}
                  </p>
                </div>
                <div className="flex flex-col gap-2 w-full">
                  <button
                    onClick={() => {
                      setPaymentState('Idle');
                      setIsProcessing(false);
                    }}
                    className="w-full py-2.5 bg-white text-black font-bold text-xs uppercase tracking-widest hover:bg-gray-200 transition-all rounded-xl cursor-pointer"
                  >
                    Try Again
                  </button>
                  <button
                    onClick={() => {
                      setPaymentState('Idle');
                      setIsProcessing(false);
                      onClose();
                    }}
                    className="text-xs text-gray-400 hover:text-white transition-colors py-1 cursor-pointer"
                  >
                    Cancel Posting
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
