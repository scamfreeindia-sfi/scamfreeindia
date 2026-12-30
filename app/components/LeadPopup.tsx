"use client";

import { useState, useEffect, useRef } from "react";
import { useOptimisticLead } from "../hooks/useOptimisticLead";

export type LeadPopupProps = {
  open: boolean;
  setOpen: (open: boolean) => void;
  serviceTitle?: string;
  serviceSlug?: string;
  subService?: string;
};

export default function LeadPopup({
  open,
  setOpen,
  serviceTitle,
  serviceSlug,
  subService,
}: LeadPopupProps) {
  const [phone, setPhone] = useState("");
  const { status, error, setError, submit, reset } = useOptimisticLead("/api/scam/lead");
  const isIdle = status === "idle";
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && isIdle) {
      const timer = setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [open, isIdle]);

  // Close by itself a while after the request was confirmed.
  useEffect(() => {
    if (status !== "sent") return;
    const timer = setTimeout(() => {
      setOpen(false);
      reset();
    }, 10000);
    return () => clearTimeout(timer);
  }, [status, setOpen, reset]);

  const submitLead = async () => {
    if (phone.length < 10) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }

    const leadMessage = serviceTitle
      ? `Legal Consultation for ${serviceTitle}${subService ? ` (${subService})` : ""}${serviceSlug ? ` [slug: ${serviceSlug}]` : ""}`
      : "Lead from 10-second popup";

    const saved = await submit({
      name: serviceTitle ? `${serviceTitle} Consultation` : "Lead Popup",
      phone,
      amount: "",
      message: leadMessage,
    });

    if (saved) setPhone("");
    else setOpen(true); // closed while sending: bring the error into view
  };

  return (
    <div className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-all duration-500 ease-out ${open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"}`}>
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-brand-bg/80 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      ></div>

      <div className={`relative bg-brand-card border border-brand-border rounded-2xl p-6 sm:p-8 w-full max-w-md shadow-2xl transition-all duration-500 ease-out ${open ? "scale-100 translate-y-0" : "scale-95 translate-y-4"}`}>
        {/* Close Button */}
        <button 
          onClick={() => setOpen(false)}
          className="absolute top-4 right-4 p-2 text-brand-secondary hover:text-brand-primary bg-brand-bg/50 hover:bg-brand-bg rounded-full transition-all hover:rotate-90"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {!isIdle ? (
          <div role="status" className="py-8 flex flex-col items-center text-center space-y-6 animate-in fade-in zoom-in duration-500">
            <div className={`w-20 h-20 bg-brand-green/10 border border-brand-green/20 rounded-full flex items-center justify-center text-brand-green ring-8 ring-brand-green/5 ${status === "sending" ? "animate-pulse" : ""}`}>
              <svg className={`w-10 h-10 ${status === "sending" ? "invisible" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-brand-primary to-brand-secondary bg-clip-text text-transparent mb-2">
                {status === "sending" ? "Sending your request…" : "Consultation Requested!"}
              </h2>
              <p className="text-brand-secondary">
                {status === "sending"
                  ? "Just a moment, we are passing your number to our team."
                  : "Our legal experts will call you back within hours to guide you."}
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="text-center mb-6 mt-2 relative">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-brand-blue/10 text-brand-blue mb-4 ring-8 ring-brand-blue/5">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-brand-primary to-brand-secondary bg-clip-text text-transparent">
                {serviceTitle ? `Consult a ${serviceTitle} Lawyer` : "Need Advice?"}
              </h2>
              <p className="text-brand-secondary text-[15px] mt-2">
                {serviceTitle
                  ? `Speak directly with a specialist advocate for ${serviceTitle}. Leave your mobile number for a callback.`
                  : "Speak with Professionals. Leave your number and our team will call you back for a consultation."}
              </p>    
            </div>

            <div className="space-y-5">
              <div className="group">
                <label className="block text-sm font-medium text-brand-secondary mb-1.5 transition-colors group-focus-within:text-brand-blue">Your Mobile Number</label>
                <div className="flex shadow-sm">
                  <span className="inline-flex items-center px-4 bg-brand-bg border border-r-0 border-brand-border rounded-l-xl text-brand-secondary font-medium">
                    +91
                  </span>
                  <input
                    ref={inputRef}
                    type="tel"
                    placeholder="Enter 10-digit number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={10}
                    className="w-full bg-brand-bg text-brand-primary border border-brand-border rounded-r-xl px-4 py-3 outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="text-sm font-semibold text-red-300 bg-red-500/10 border border-red-500/20 rounded-xl p-3">
                  {error}
                </p>
              )}

              <button
                onClick={submitLead}
                className="w-full bg-brand-blue text-white py-4 rounded-xl font-bold text-base transition-all hover:bg-brand-blue/90 hover:shadow-lg hover:shadow-brand-blue/20 active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100 flex items-center justify-center gap-2"
              >
                Request Consultation
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
              </button>
              
              {/* <div className="bg-brand-bg/50 rounded-xl p-3 border border-brand-border/50">
                <p className="text-xs text-center text-brand-secondary flex items-center justify-center gap-2">
                  <svg className="w-4 h-4 text-brand-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  Secured with 256-bit encryption
                </p>
              </div> */}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
