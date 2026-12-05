/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Briefcase, Calendar, CheckCircle, Clock, MapPin, Plus, TrendingUp, AlertCircle, MessageSquare } from 'lucide-react';
import { Task, Request } from '../types';

const getCompletedTaskValue = (task: Task) => (task.status === 'Completed' || (task.workerConfirmed && task.clientConfirmed) ? task.budget : 0);

interface GigsScreenProps {
  tasks: Task[];
  availableGigs: Request[];
  onOpenServiceModal: () => void;
  onApplyForGig: (gig: Request) => void;
  onOpenChatForGig: (gig: Request) => void;
  onCompleteTask: (taskId: string, confirmedBy: 'worker' | 'client') => void;
  earnings: number;
}

export default function GigsScreen({
  tasks,
  availableGigs,
  onOpenServiceModal,
  onApplyForGig,
  onOpenChatForGig,
  onCompleteTask,
  earnings,
}: GigsScreenProps) {
  const [gigCategory, setGigCategory] = useState<string>('all');

  const categoryOptions = Array.from(new Set([
    'all',
    ...availableGigs.map((gig) => gig.category),
    ...['delivery', 'tutoring', 'errands', 'laundry', 'cleaning', 'academic', 'shopping'],
  ])).filter(Boolean);

  const completedValue = tasks.reduce((sum, task) => sum + getCompletedTaskValue(task), 0);
  const actualThisWeekEarnings = Math.max(0, Math.min(earnings || 0, completedValue + Math.max(0, earnings || 0) * 0.3));
  const todayEarnings = Math.max(0, Math.min(actualThisWeekEarnings, actualThisWeekEarnings * 0.45));
  const weeklyTrend = Math.max(8, Math.min(30, Math.round((actualThisWeekEarnings / (Math.max(1, completedValue || 100)) * 18) + tasks.length * 2)));

  const filteredGigs = availableGigs.filter((gig) => {
    if (gigCategory === 'all') return true;
    return String(gig.category).toLowerCase() === String(gigCategory).toLowerCase();
  });

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      {/* Header Banner with Action */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-on-surface">Worker Dashboard</h2>
          <p className="text-sm text-brand-secondary">Manage your active tasks and find new campus opportunities.</p>
        </div>
        <button
          onClick={onOpenServiceModal}
          className="flex items-center gap-2 bg-primary text-white hover:bg-primary-dark px-5 py-3 rounded-xl font-bold text-sm shadow-md shadow-primary/10 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Post a Service</span>
        </button>
      </section>

      {/* Main Grid: Earnings & Tasks vs available opportunities */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Earnings & Tasks (Left Column) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Earnings Widget */}
          <div className="bg-primary text-white rounded-2xl p-6 relative overflow-hidden shadow-lg shadow-primary/15">
            <div className="z-10 relative flex flex-col gap-1">
              <span className="text-[10px] font-bold tracking-widest uppercase opacity-75">
                This Week's Earnings
              </span>
              <div className="flex items-baseline gap-2">
                <span className="font-display font-bold text-4xl">₵{Number(earnings || 0).toFixed(2)}</span>
                <span className="bg-white/20 text-white text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" />
                  <span>+{Math.round(weeklyTrend)}%</span>
                </span>
              </div>
            </div>

            {/* Minor Sub-stats */}
            <div className="grid grid-cols-2 gap-4 mt-6 pt-5 border-t border-white/10 z-10 relative">
              <div>
                <span className="text-[10px] opacity-75 uppercase block">Today</span>
                <span className="font-bold text-base">₵{todayEarnings.toFixed(2)}</span>
              </div>
              <div>
                <span className="text-[10px] opacity-75 uppercase block">Active Gigs</span>
                <span className="font-bold text-base">{tasks.length}</span>
              </div>
            </div>

            {/* Abstract Background Artwork */}
            <div className="absolute right-0 bottom-0 w-32 h-32 bg-white opacity-5 rounded-full translate-x-1/4 translate-y-1/4 pointer-events-none" />
          </div>

          {/* Current Tasks List */}
          <div className="flex flex-col gap-3">
            <h3 className="font-display font-bold text-lg text-on-surface">Current Tasks</h3>
            {tasks.length > 0 ? (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="bg-white rounded-xl p-4 border border-outline-variant/40 shadow-sm flex flex-col gap-3 relative overflow-hidden"
                >
                  <div className="absolute left-0 top-0 h-full w-1 bg-brand-tertiary" />
                  <div className="flex justify-between items-start pl-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                          task.status === 'In Progress' 
                            ? 'bg-amber-100 text-amber-800' 
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {task.status}
                        </span>
                        {task.workerConfirmed && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase bg-blue-50 text-blue-700 border border-blue-200">
                            Awaiting Client Confirmation
                          </span>
                        )}
                        <span className="text-xs text-brand-secondary flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{task.dueDate}</span>
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-on-surface">{task.title}</h4>
                      <p className="text-xs text-brand-secondary flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        <span>{task.locationName}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-display font-bold text-base text-primary">₵{task.budget}</span>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pl-2 pt-2 border-t border-outline-variant/20">
                    {task.workerConfirmed ? (
                      <span className="text-xs text-amber-600 font-bold flex items-center gap-1.5 py-1 px-3 bg-amber-50 rounded-lg border border-amber-200">
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                        <span>Waiting for Client Approval</span>
                      </span>
                    ) : (
                      <button
                        onClick={() => onCompleteTask(task.id, 'worker')}
                        className="bg-brand-success/10 text-brand-success hover:bg-brand-success/20 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1 active:scale-95"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Complete Task</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-brand-container/30 p-8 rounded-xl border border-dashed border-outline-variant text-center flex flex-col items-center justify-center">
                <CheckCircle className="w-8 h-8 text-brand-success mb-2" />
                <p className="text-xs font-bold text-on-surface">All tasks completed!</p>
                <p className="text-[11px] text-brand-secondary mt-0.5">Explore available gigs to find your next payout.</p>
              </div>
            )}
          </div>
        </div>

        {/* Available Gigs (Right Column) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between pb-1">
            <h3 className="font-display font-bold text-lg text-on-surface">Available Gigs</h3>
            <span className="text-xs text-brand-secondary font-semibold">
              {filteredGigs.length} offers match filters
            </span>
          </div>

          {/* Filtering category tags */}
          <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
            {categoryOptions.map((category) => {
              const label = category === 'all' ? 'All Gigs' : category.charAt(0).toUpperCase() + category.slice(1);
              return (
                <button
                  key={category}
                  onClick={() => setGigCategory(category)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    gigCategory === category
                      ? 'bg-secondary-container text-on-secondary-container font-bold'
                      : 'bg-white text-brand-secondary hover:bg-brand-container/30 border border-outline-variant/35'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Gigs Requests Feed List */}
          <div className="flex flex-col gap-4">
            {filteredGigs.length > 0 ? (
              filteredGigs.map((gig) => (
                <div
                  key={gig.id}
                  className="bg-white rounded-xl p-5 border border-outline-variant/40 shadow-sm flex flex-col gap-3 hover:shadow-md transition-shadow relative"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <img
                        src={gig.clientAvatar}
                        className="w-9 h-9 rounded-full object-cover border border-outline-variant/30"
                        alt={gig.clientName}
                      />
                      <div>
                        <h4 className="font-bold text-sm text-on-surface">{gig.title}</h4>
                        <span className="text-[10px] text-brand-secondary uppercase font-bold tracking-wider">
                          {gig.category} Request
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-display font-bold text-base text-primary">₵{gig.budget}</span>
                    </div>
                  </div>

                  <p className="text-xs text-brand-secondary leading-relaxed line-clamp-2">
                    {gig.description}
                  </p>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-outline-variant/20">
                    <div className="flex flex-wrap gap-2 text-[10px] font-bold text-brand-secondary">
                      <span className="flex items-center gap-1 bg-brand-bg px-2.5 py-1 rounded-md">
                        <MapPin className="w-3.5 h-3.5 text-primary" />
                        <span>{gig.locationName}</span>
                      </span>
                      <span className="flex items-center gap-1 bg-brand-bg px-2.5 py-1 rounded-md">
                        <Clock className="w-3.5 h-3.5 text-brand-tertiary" />
                        <span>Urgency: {gig.urgency}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenChatForGig(gig)}
                        className="bg-brand-bg hover:bg-brand-container/60 text-primary hover:text-primary-dark p-2 rounded-xl text-xs font-bold transition-all border border-outline-variant/20 active:scale-95 flex items-center justify-center"
                        title="Chat with Client"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span className="ml-1 font-sans text-[11px]">Inbox</span>
                      </button>
                      <button
                        onClick={() => onApplyForGig(gig)}
                        className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl text-xs font-bold transition-all text-center active:scale-95 whitespace-nowrap"
                      >
                        View &amp; Apply
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white p-12 text-center rounded-xl border border-dashed border-outline-variant flex flex-col items-center justify-center">
                <AlertCircle className="w-10 h-10 text-outline-variant mb-3" />
                <h4 className="font-display font-bold text-sm">No available gigs matching</h4>
                <p className="text-xs text-brand-secondary mt-1 max-w-sm">
                  There are currently no peer gig opportunities listed under this category. Check back later!
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
