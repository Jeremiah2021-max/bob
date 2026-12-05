/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, Calendar, MapPin, Clock, CheckCircle, Sparkles, AlertCircle, Send, SendHorizontal, Briefcase } from 'lucide-react';
import { Request } from '../types';

interface ApplyGigModalProps {
  isOpen: boolean;
  onClose: () => void;
  gig: Request | null;
  onConfirmApply: (gig: Request, note: string) => void;
}

export default function ApplyGigModal({
  isOpen,
  onClose,
  gig,
  onConfirmApply,
}: ApplyGigModalProps) {
  const [proposalNote, setProposalNote] = useState('');
  const [stage, setStage] = useState<'details' | 'submitting' | 'success'>('details');

  if (!isOpen || !gig) return null;

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    setStage('submitting');
    setTimeout(() => {
      setStage('success');
      onConfirmApply(gig, proposalNote);
    }, 1800);
  };

  const handleCloseModal = () => {
    // Reset state and close
    setStage('details');
    setProposalNote('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
      <div className="w-full max-w-lg bg-brand-bg rounded-3xl overflow-hidden shadow-2xl border border-outline-variant/30 animate-scale-in">
        
        {/* Modal Header */}
        <header className="bg-white px-6 h-16 border-b border-outline-variant/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-primary" />
            <h3 className="font-display font-bold text-lg text-on-surface">Gig Application</h3>
          </div>
          <button
            onClick={handleCloseModal}
            className="p-2 text-brand-secondary hover:text-brand-error hover:bg-rose-50 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {stage === 'details' && (
          <form onSubmit={handleApply} className="flex flex-col">
            <main className="p-6 flex flex-col gap-5 overflow-y-auto max-h-[calc(100vh-220px)] custom-scrollbar">
              
              {/* Client Info Banner */}
              <div className="flex items-center justify-between bg-white border border-outline-variant/30 p-4 rounded-2xl shadow-sm">
                <div className="flex items-center gap-3">
                  <img
                    src={gig.clientAvatar}
                    className="w-11 h-11 rounded-full object-cover border border-outline-variant/20"
                    alt={gig.clientName}
                  />
                  <div>
                    <span className="text-[9px] font-bold text-brand-secondary uppercase tracking-wider block">Posted by</span>
                    <h4 className="font-bold text-sm text-on-surface leading-tight mt-0.5">{gig.clientName}</h4>
                    <p className="text-[11px] text-brand-secondary mt-0.5">Verified Student Client</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[9px] font-bold text-brand-secondary uppercase tracking-wider block">Budget Pay</span>
                  <span className="font-display font-black text-xl text-primary block mt-0.5">₵{gig.budget}</span>
                </div>
              </div>

              {/* Gig Title & Description */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider">Project / Listing</span>
                <h4 className="font-display font-bold text-base text-on-surface">{gig.title}</h4>
                <div className="bg-white rounded-2xl p-4 border border-outline-variant/20 text-xs text-brand-secondary leading-relaxed mt-1">
                  {gig.description}
                </div>
              </div>

              {/* Details & Metadata Chips */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/50 border border-outline-variant/20 p-3.5 rounded-xl flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-primary shrink-0" />
                  <div>
                    <span className="text-[9px] font-bold text-brand-secondary uppercase tracking-wider block">Meeting Point</span>
                    <span className="text-xs font-semibold text-on-surface block mt-0.5">{gig.locationName}</span>
                  </div>
                </div>

                <div className="bg-white/50 border border-outline-variant/20 p-3.5 rounded-xl flex items-center gap-3">
                  <Clock className="w-5 h-5 text-brand-tertiary shrink-0" />
                  <div>
                    <span className="text-[9px] font-bold text-brand-secondary uppercase tracking-wider block">Urgency Status</span>
                    <span className="text-xs font-bold text-on-surface block mt-0.5">{gig.urgency}</span>
                  </div>
                </div>
              </div>

              {/* Application Pitch text field */}
              <div className="flex flex-col gap-1.5 mt-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold text-brand-secondary uppercase tracking-wider" htmlFor="apply-pitch">
                    Your Pitch / Application Note (Optional)
                  </label>
                  <span className="text-[10px] text-brand-secondary italic">Helps secure the job</span>
                </div>
                <textarea
                  id="apply-pitch"
                  value={proposalNote}
                  onChange={(e) => setProposalNote(e.target.value)}
                  rows={3}
                  className="p-3.5 bg-white border border-outline-variant/30 rounded-xl focus:border-primary focus:outline-none text-xs text-on-surface leading-relaxed placeholder:text-brand-secondary"
                  placeholder="e.g. 'Hey, I can complete this immediately! I am currently near the location...'"
                />
              </div>

              <div className="flex items-start gap-2.5 bg-secondary-container/30 border border-outline-variant/25 p-3.5 rounded-xl">
                <AlertCircle className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <p className="text-[11px] text-brand-secondary leading-relaxed">
                  By accepting, this gig will be registered under your <span className="font-semibold text-on-surface">Active Worker Tasks</span>. Ensure you complete the terms to release the escrowed ₵{gig.budget} payout.
                </p>
              </div>

            </main>

            {/* Action Buttons */}
            <footer className="bg-white border-t border-outline-variant/20 px-6 py-4 flex items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCloseModal}
                className="px-5 py-2.5 border border-outline text-brand-secondary font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-brand-bg transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 bg-primary text-white font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-primary-dark transition-all flex items-center gap-2 hover:translate-x-0.5 active:scale-95"
              >
                <span>Submit Application</span>
                <SendHorizontal className="w-3.5 h-3.5" />
              </button>
            </footer>
          </form>
        )}

        {stage === 'submitting' && (
          <div className="p-12 flex flex-col items-center justify-center text-center gap-4 animate-fade-in min-h-[350px]">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center font-display font-black text-xs text-primary">
                BOB
              </div>
            </div>
            <div>
              <h4 className="font-display font-bold text-base text-on-surface">Registering Application...</h4>
              <p className="text-xs text-brand-secondary mt-1.5 max-w-xs mx-auto leading-relaxed">
                Communicating with the secure campus escrow and creating your contract with {gig.clientName}.
              </p>
            </div>
          </div>
        )}

        {stage === 'success' && (
          <div className="p-10 flex flex-col items-center justify-center text-center gap-5 animate-scale-in min-h-[350px]">
            <div className="w-16 h-16 bg-brand-success/15 border border-brand-success rounded-full flex items-center justify-center text-brand-success animate-bounce">
              <CheckCircle className="w-9 h-9" />
            </div>
            
            <div className="flex flex-col gap-1.5">
              <h4 className="font-display font-bold text-lg text-on-surface">Gig Claimed Successfully!</h4>
              <p className="text-xs text-brand-secondary max-w-sm mx-auto leading-relaxed">
                Your application for <span className="font-bold text-on-surface">"{gig.title}"</span> has been registered. The gig is now active under your <span className="font-semibold text-primary">Current Tasks</span>!
              </p>
            </div>

            <div className="bg-white border border-outline-variant/35 p-3.5 rounded-xl w-full text-left text-xs flex flex-col gap-1">
              <div className="flex justify-between">
                <span className="text-brand-secondary">Payout Contract:</span>
                <span className="font-bold text-primary">₵{gig.budget}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-brand-secondary">Status:</span>
                <span className="font-bold text-brand-success">In Progress</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseModal}
              className="w-full py-3 bg-primary text-white font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-primary-dark transition-all"
            >
              Excellent, Let's Do It!
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
