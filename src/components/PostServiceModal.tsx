/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, ArrowRight, DollarSign, Calendar, Sparkles, Check, CheckSquare, ShieldAlert, ShieldCheck, Plus } from 'lucide-react';
import { Listing, DEFAULT_GIG_CATEGORIES } from '../types';

interface PostServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (service: Omit<Listing, 'id' | 'providerId' | 'providerName' | 'providerAvatar' | 'providerRating' | 'isVerified'>) => void;
}

export default function PostServiceModal({ isOpen, onClose, onSave }: { isOpen: boolean; onClose: () => void; onSave: (service: any) => void }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('tutoring');
  const [customCategory, setCustomCategory] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [rateType, setRateType] = useState<'fixed' | 'hourly'>('hourly');
  const [availability, setAvailability] = useState<string[]>(['Weekdays']);

  if (!isOpen) return null;

  const toggleAvailability = (day: string) => {
    if (availability.includes(day)) {
      setAvailability(availability.filter(d => d !== day));
    } else {
      setAvailability([...availability, day]);
    }
  };

  const categoryOptions = Array.from(new Set([...DEFAULT_GIG_CATEGORIES, category, customCategory].filter(Boolean)));
  const resolvedCategory = customCategory.trim() ? customCategory.trim() : category;

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !price) return;
    onSave({
      title,
      category: resolvedCategory as any,
      description,
      price: parseFloat(price) || 20,
      rateType,
      availability: availability.length > 0 ? availability : ['Weekdays']
    });
    // Reset state
    setTitle('');
    setDescription('');
    setPrice('');
    setCategory('tutoring');
    setCustomCategory('');
    setAvailability(['Weekdays']);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
      <div className="w-full max-w-2xl bg-brand-bg rounded-3xl overflow-hidden shadow-2xl border border-outline-variant/30 animate-scale-in">
        
        {/* Modal Header */}
        <header className="bg-white px-6 h-16 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-display font-bold text-lg text-primary">Post a Service</h3>
          <button
            onClick={onClose}
            className="p-2 text-brand-secondary hover:text-brand-error hover:bg-rose-50 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <form onSubmit={handlePublish}>
          <main className="p-6 max-h-[calc(100vh-200px)] overflow-y-auto custom-scrollbar flex flex-col gap-5">
            
            {/* Service Title */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-brand-secondary ml-1" htmlFor="srv-title">
                Service Title
              </label>
              <input
                id="srv-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Organic Chemistry Tutoring or Room Cleaning"
                className="w-full p-3.5 bg-white border border-outline-variant/35 rounded-xl focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold"
              />
            </div>

            {/* Category Chips Toggle Selection */}
            <div>
              <label className="block text-[10px] font-bold tracking-wider text-brand-secondary uppercase mb-3 ml-1">
                Select Service Category
              </label>
              <div className="flex flex-wrap gap-2">
                {categoryOptions.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95 ${
                      category === cat
                        ? 'bg-primary text-white shadow-sm'
                        : 'bg-white text-brand-secondary border border-outline-variant/30 hover:bg-brand-container/50'
                    }`}
                  >
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Add your own category"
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
                  className="px-4 py-3 bg-secondary-container text-on-secondary-container rounded-xl text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </div>

            {/* Description Textarea */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-brand-secondary ml-1" htmlFor="srv-desc">
                Service Description &amp; Details
              </label>
              <textarea
                id="srv-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what you offer, your experience, tools you own, and other student notes..."
                className="w-full p-4 bg-white border border-outline-variant/35 rounded-2xl focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold resize-none placeholder:text-outline-variant leading-relaxed"
              />
            </div>

            {/* Rates Pricing Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              {/* Price rate input field */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-brand-secondary ml-1" htmlFor="srv-price">
                  Rate / Budget
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-sm text-on-surface">₵</span>
                  <input
                    id="srv-price"
                    type="number"
                    required
                    value={price}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === '' || parseFloat(v) > 0) setPrice(v);
                    }}
                    onKeyDown={(e) => ['-', '+', 'e', 'E'].includes(e.key) && e.preventDefault()}
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    className="w-full pl-9 pr-4 py-3 bg-white border border-outline-variant/35 rounded-xl focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all text-xs font-semibold font-mono"
                  />
                </div>
              </div>

              {/* Toggle Selector Hourly vs Fixed */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-brand-secondary ml-1">
                  Billing Strategy
                </label>
                <div className="bg-white p-1 rounded-xl border border-outline-variant/35 flex">
                  <button
                    type="button"
                    onClick={() => setRateType('fixed')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                      rateType === 'fixed'
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-brand-secondary hover:text-on-surface'
                    }`}
                  >
                    Fixed Rate
                  </button>
                  <button
                    type="button"
                    onClick={() => setRateType('hourly')}
                    className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
                      rateType === 'hourly'
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-brand-secondary hover:text-on-surface'
                    }`}
                  >
                    Hourly Rate
                  </button>
                </div>
              </div>
            </div>

            {/* Typical Availability Grid Section */}
            <div>
              <label className="block text-xs font-bold text-brand-secondary mb-2.5 ml-1">
                Typical Availability
              </label>
              <div className="grid grid-cols-3 gap-3">
                {['Weekdays', 'Weekends', 'Evenings'].map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleAvailability(day)}
                    className={`p-3 rounded-xl border text-center font-bold text-xs transition-all active:scale-95 ${
                      availability.includes(day)
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-outline-variant bg-white text-brand-secondary'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>

            {/* Premium Worker Banner Info */}
            <div className="bg-primary/5 p-4 rounded-xl border-l-4 border-primary flex gap-3 text-xs leading-relaxed text-brand-secondary mt-2">
              <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
              <div>
                <h5 className="font-bold text-on-surface mb-0.5">Ready to start earning?</h5>
                <p>Make sure your details are clear. Listings with precise descriptions get 3x more bookings from campus peers.</p>
              </div>
            </div>

          </main>

          <footer className="bg-white border-t border-outline-variant/20 p-4 flex justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-3 rounded-xl border border-outline-variant text-xs font-bold text-brand-secondary hover:bg-brand-bg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title || !description || !price}
              className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-primary/10 flex items-center gap-1 active:scale-95 disabled:opacity-40 disabled:pointer-events-none"
            >
              <span>Publish Listing</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </footer>
        </form>

      </div>
    </div>
  );
}
