/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import { CheckCircle, Phone, MessageSquare, Copy, ArrowRight, Share2, Sparkles } from 'lucide-react';
import { Listing } from '../types';

interface BookingConfirmedModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedListing: Listing | null;
  totalPaid: number;
  paymentMethod: string;
  onViewOrder: () => void;
}

export default function BookingConfirmedModal({
  isOpen,
  onClose,
  selectedListing,
  totalPaid,
  paymentMethod,
  onViewOrder,
}: BookingConfirmedModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: any[] = [];
    const colors = ['#2e44ff', '#5a5d72', '#006d3a', '#ffb5a0', '#FFCC00'];

    const resize = () => {
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };

    window.addEventListener('resize', resize);
    resize();

    class Confetti {
      x = Math.random() * canvas.width;
      y = -20;
      size = Math.random() * 6 + 4;
      speedY = Math.random() * 3 + 2;
      speedX = Math.random() * 4 - 2;
      rotation = Math.random() * 360;
      rotationSpeed = Math.random() * 6 - 3;
      color = colors[Math.floor(Math.random() * colors.length)];

      update() {
        this.y += this.speedY;
        this.x += this.speedX;
        this.rotation += this.rotationSpeed;
      }

      draw() {
        ctx!.save();
        ctx!.translate(this.x, this.y);
        ctx!.rotate((this.rotation * Math.PI) / 180);
        ctx!.fillStyle = this.color;
        ctx!.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx!.restore();
      }
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (particles.length < 80) {
        particles.push(new Confetti());
      }
      particles = particles.filter((p) => p.y < canvas.height);
      particles.forEach((p) => {
        p.update();
        p.draw();
      });
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, [isOpen]);

  if (!isOpen || !selectedListing) return null;

  const txnId = `BOB-${Math.floor(Math.random() * 9000 + 1000)}-${Math.floor(Math.random() * 9000 + 1000)}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(txnId);
    // Simple alert feedback
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex justify-center items-center p-4">
      <div className="w-full max-w-xl bg-brand-bg rounded-3xl overflow-hidden shadow-2xl border border-outline-variant/30 animate-scale-in relative">
        
        {/* Absolute Canvas for celebratory confetti simulation */}
        <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none z-10 w-full h-full" />

        {/* Modal Main Success Panels */}
        <main className="p-6 md:p-8 flex flex-col items-center gap-6 overflow-y-auto max-h-[calc(100vh-100px)] custom-scrollbar relative z-20">
          
          {/* Header checkmark celebratory graphics */}
          <div className="text-center flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-brand-success text-white rounded-full flex items-center justify-center shadow-lg shadow-brand-success/15 scale-up animate-scale-in">
              <CheckCircle className="w-10 h-10 stroke-[2.5px]" />
            </div>
            <h3 className="font-display font-bold text-2xl text-on-surface mt-2">Booking Confirmed!</h3>
            <p className="text-xs text-brand-secondary max-w-sm leading-relaxed">
              Your payment was successful and the service has been scheduled. Reach out to the student worker to coordinate details.
            </p>
          </div>

          {/* Worker coordination dashboard panel (Bento Grid match) */}
          <div className="w-full bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex flex-col sm:flex-row gap-5 items-center sm:items-start">
            <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 border border-outline-variant/20 shadow-sm">
              <img
                src={selectedListing.providerAvatar}
                className="w-full h-full object-cover"
                alt={selectedListing.providerName}
              />
            </div>
            <div className="flex-grow flex flex-col gap-3.5 text-center sm:text-left">
              <div>
                <h4 className="font-display font-bold text-base text-on-surface leading-tight">
                  {selectedListing.providerName}
                </h4>
                <p className="text-xs text-primary font-semibold mt-1">
                  {selectedListing.title}
                </p>
              </div>

              {/* Instant WhatsApp / Call CTA actions */}
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <a
                  href="tel:+233000000000"
                  className="flex items-center gap-1.5 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Worker</span>
                </a>
                <a
                  href="https://wa.me/233000000000"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 bg-brand-success hover:opacity-90 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          {/* Payment breakdown and copies panel grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full text-xs">
            <div className="bg-white p-4.5 rounded-2xl border border-outline-variant/30 shadow-sm flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-brand-secondary tracking-wider">
                Total Paid
              </span>
              <span className="font-display font-bold text-lg text-on-surface">₵{totalPaid.toFixed(2)}</span>
              <p className="text-[10px] text-brand-secondary mt-1 font-semibold">via {paymentMethod}</p>
            </div>

            <div className="bg-white p-4.5 rounded-2xl border border-outline-variant/30 shadow-sm flex flex-col gap-1">
              <span className="text-[10px] uppercase font-bold text-brand-secondary tracking-wider">
                Transaction ID
              </span>
              <span className="font-mono font-bold text-sm text-on-surface leading-normal">{txnId}</span>
              <button
                onClick={handleCopy}
                className="text-primary hover:text-primary-dark font-bold text-[10px] flex items-center gap-1 mt-1 hover:underline text-left self-start"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Reference</span>
              </button>
            </div>
          </div>

          {/* Guidelines checklist next actions (Pristine match) */}
          <div className="w-full bg-white/40 p-5 rounded-2xl border-2 border-dashed border-outline-variant/50 flex flex-col gap-3">
            <h5 className="text-[10px] uppercase font-bold tracking-widest text-brand-secondary mb-1">
              Next Steps Guidelines
            </h5>
            
            <div className="flex gap-3 text-xs leading-normal">
              <div className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container font-bold text-xs flex items-center justify-center shrink-0">
                1
              </div>
              <p className="text-brand-secondary">
                Contact <span className="font-semibold">{selectedListing.providerName}</span> via Call/WhatsApp to finalize the exact meetup spot on campus.
              </p>
            </div>

            <div className="flex gap-3 text-xs leading-normal">
              <div className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container font-bold text-xs flex items-center justify-center shrink-0">
                2
              </div>
              <p className="text-brand-secondary">
                Show up at the agreed time. All payments are securely locked until you verify the session is complete.
              </p>
            </div>

            <div className="flex gap-3 text-xs leading-normal">
              <div className="w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container font-bold text-xs flex items-center justify-center shrink-0">
                3
              </div>
              <p className="text-brand-secondary">
                Rate the service after completion to help other students find the most reliable campus providers.
              </p>
            </div>
          </div>

          {/* Success actions */}
          <div className="flex flex-col sm:flex-row gap-3 w-full mt-2">
            <button
              type="button"
              onClick={onViewOrder}
              className="flex-grow py-3.5 bg-primary hover:bg-primary-dark text-white rounded-2xl font-bold text-xs transition-all active:scale-[0.98] shadow-md shadow-primary/10 flex items-center justify-center gap-1.5"
            >
              <span>View Order</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-grow py-3.5 bg-brand-bg hover:bg-brand-container/60 border border-outline-variant/30 text-brand-secondary rounded-2xl font-bold text-xs transition-all active:scale-[0.98] flex items-center justify-center gap-1.5"
            >
              <span>Explore More Gigs</span>
            </button>
          </div>

        </main>
      </div>
    </div>
  );
}
