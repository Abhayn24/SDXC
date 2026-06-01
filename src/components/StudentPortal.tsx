import React, { useState } from 'react';
import { PrintJob, NotificationMessage } from '../types';
import { 
  FileText, 
  Layers, 
  Palette, 
  Clock, 
  CreditCard, 
  QrCode, 
  CheckCircle2, 
  RefreshCw, 
  Smartphone, 
  Upload,
  AlertCircle,
  Hash,
  ArrowRight,
  TrendingUp,
  Users,
  Printer
} from 'lucide-react';

interface StudentPortalProps {
  jobs: PrintJob[];
  notifications: NotificationMessage[];
  currentServingToken: string;
  activeJobId: string | null;
  onJobCreated: (job: PrintJob) => void;
  onPaymentConfirmed: (jobId: string) => void;
  onCancelJob: () => void;
}

export default function StudentPortal({
  jobs,
  notifications,
  currentServingToken,
  activeJobId,
  onJobCreated,
  onPaymentConfirmed,
  onCancelJob
}: StudentPortalProps) {
  // Setup local form state
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [fileName, setFileName] = useState('My_Assignment_Final.pdf');
  const [pages, setPages] = useState(5);
  const [copies, setCopies] = useState(1);
  const [isColor, setIsColor] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'gpay' | 'phonepe' | 'paytm'>('upi');
  
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customFileSelected, setCustomFileSelected] = useState(false);

  // Find the student's active job
  const activeJob = jobs.find(j => j.id === activeJobId);

  // Filter and sort active/queued jobs for live student visibility
  const activeQueueJobs = jobs.filter(j => j.status !== 'completed');
  const sortedQueueJobs = [...activeQueueJobs].sort((a, b) => {
    const statusOrder = {
      'printing': 1,
      'waiting': 2,
      'ready_for_pickup': 3,
      'pending': 4
    } as const;

    const orderA = statusOrder[a.status as keyof typeof statusOrder] || 99;
    const orderB = statusOrder[b.status as keyof typeof statusOrder] || 99;

    if (orderA !== orderB) {
      return orderA - orderB;
    }

    if (a.status === 'waiting' && b.status === 'waiting') {
      return a.queuePosition - b.queuePosition;
    }

    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  // Calculate pricing live
  const pageCost = isColor ? 10 : 2;
  const totalPrice = pages * copies * pageCost;

  // Simulate file drag and drop
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setFileName(file.name);
      setCustomFileSelected(true);
      // Randomize realistic page count based on file size if PDF, or default to random
      const pagesEstimate = Math.max(1, Math.floor(Math.random() * 15) + 2);
      setPages(pagesEstimate);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFileName(file.name);
      setCustomFileSelected(true);
      const pagesEstimate = Math.max(1, Math.floor(Math.random() * 12) + 2);
      setPages(pagesEstimate);
    }
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      alert('Please enter your name to join the print queue.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName,
          studentEmail: studentEmail || undefined,
          fileName,
          fileSize: customFileSelected ? `${(pages * 0.15 + 0.3).toFixed(1)} MB` : undefined,
          pages,
          copies,
          isColor,
          paymentMethod
        })
      });

      if (!response.ok) {
        throw new Error('Failed to create print job');
      }

      const newJob = await response.json();
      onJobCreated(newJob);
    } catch (e) {
      console.error(e);
      alert('Error entering queue. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmMockPayment = async () => {
    if (!activeJob) return;
    try {
      const response = await fetch(`/api/jobs/${activeJob.id}/pay`, {
        method: 'POST'
      });
      if (response.ok) {
        const updatedJob = await response.json();
        onPaymentConfirmed(updatedJob.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Find relevant student state notifications
  const studentNotifications = notifications.filter(
    n => activeJob && n.jobId === activeJob.id
  );

  return (
    <div id="student-portal-container" className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
          <div>
            <h2 id="student-portal-title" className="text-xl font-display font-bold text-slate-800">
              Student Print Station
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Join the Xerox queue online & prevent waiting at the counter.
            </p>
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-100/50">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-xs font-mono font-bold text-indigo-600">
              Servicing Now: {currentServingToken}
            </span>
          </div>
        </div>

        {/* Dynamic Display based on active job status */}
        {!activeJob ? (
          /* SECTION 1: JOIN QUEUE / PRINT DETAILS FORM */
          <form id="student-submission-form" onSubmit={handleSubmitRequest} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Enter your student name"
                  value={studentName}
                  onChange={e => setStudentName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm outline-none transition"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                  Student Email (Optional)
                </label>
                <input
                  type="email"
                  placeholder="name@university.edu"
                  value={studentEmail}
                  onChange={e => setStudentEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm outline-none transition"
                />
              </div>
            </div>

            {/* Document upload box */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1.5">
                Drag-and-Drop Print File
              </label>
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition cursor-pointer ${
                  dragActive
                    ? 'border-indigo-500 bg-indigo-50/50'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <input
                  type="file"
                  id="file-upload"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleFileChange}
                />
                <div className="flex flex-col items-center justify-center space-y-2">
                  <div className="p-3 bg-white rounded-full shadow-sm border border-slate-100">
                    <Upload className="w-5 h-5 text-indigo-500" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-700">
                    {customFileSelected ? 'File Loaded' : 'Upload document for fast printing'}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    {fileName}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Supports PDF, DOC, Images (Max 25MB)
                  </p>
                </div>
              </div>
            </div>

            {/* Live Document Preview Card & Print Multipliers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Document Configuration Parameters */}
              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Print Customization
                </h4>
                
                {/* Pages selection slider */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-slate-400" /> Total Pages
                    </span>
                    <span className="text-sm font-mono font-bold text-slate-800">{pages} Pages</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={pages}
                    onChange={e => setPages(parseInt(e.target.value))}
                    className="w-full accent-indigo-600 h-1 mt-2 bg-slate-200 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-mono">
                    <span>1 page</span>
                    <span>100 pages</span>
                  </div>
                </div>

                {/* Copies Counter */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-slate-400" /> Print Copies
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setCopies(Math.max(1, copies - 1))}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 flex items-center justify-center font-bold text-slate-700 text-sm transition"
                      >
                        -
                      </button>
                      <span className="text-sm font-mono font-bold text-slate-800 w-4 text-center">{copies}</span>
                      <button
                        type="button"
                        onClick={() => setCopies(copies + 1)}
                        className="w-8 h-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 flex items-center justify-center font-bold text-slate-700 text-sm transition"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* BW vs Color selection radio tab group */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                      <Palette className="w-4 h-4 text-slate-400" /> Color Profile
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setIsColor(false)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition ${
                          !isColor
                            ? 'bg-slate-800 text-white border-slate-800 shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        Black & White
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsColor(true)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition ${
                          isColor
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        Color Accent
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3D Visual Stacked Document Preview */}
              <div className="flex flex-col justify-between p-5 rounded-2xl bg-slate-950 text-slate-200 border border-slate-800 shadow-inner overflow-hidden min-h-[220px]">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="text-[10px] font-mono tracking-widest text-slate-500">REALTIME DOCUMENT PREVIEW</span>
                  <span className="text-xs font-mono text-emerald-400 bg-emerald-950/50 border border-emerald-900/30 px-1.5 py-0.5 rounded">
                    Ready
                  </span>
                </div>

                {/* Custom Simulated Document Rendering */}
                <div className="my-4 flex items-center justify-center">
                  <div className="relative">
                    {/* Shadow / Multiplier layers to stack depending on copies */}
                    {Array.from({ length: Math.min(3, copies - 1) }).map((_, i) => (
                      <div
                        key={i}
                        className="absolute bg-slate-800 rounded border border-slate-700 w-28 h-36"
                        style={{
                          top: `${(i + 1) * -4}px`,
                          left: `${(i + 1) * 4}px`,
                          opacity: 0.5 - i * 0.1,
                          zIndex: 5 - i
                        }}
                      />
                    ))}

                    {/* Main layer */}
                    <div className="relative w-28 h-36 bg-white rounded shadow-xl border border-slate-100 flex flex-col justify-between p-2.5 z-10">
                      {/* Document template structure representing file metadata */}
                      <div className="space-y-1.5">
                        <div className={`h-2.5 rounded ${isColor ? 'bg-indigo-600' : 'bg-slate-400'} w-4/5`} />
                        <div className="h-1 bg-slate-150 rounded w-full" />
                        <div className="h-1 bg-slate-150 rounded w-5/6" />
                        <div className="h-1 bg-slate-150 rounded w-full" />
                        <div className="grid grid-cols-2 gap-1 mt-2">
                          <div className={`h-6 rounded ${isColor ? 'bg-amber-400' : 'bg-slate-200'}`} />
                          <div className={`h-6 rounded ${isColor ? 'bg-emerald-400' : 'bg-slate-300'}`} />
                        </div>
                      </div>
                      <div className="flex justify-between items-center text-[7px] text-slate-400 font-mono mt-2 pt-1 border-t border-slate-100">
                        <span className="truncate max-w-[50px]">{fileName}</span>
                        <span>{pages}P</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pricing / Information summary */}
                <div className="flex justify-between items-end">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-400">Total Price Calculated</span>
                    <p className="text-lg font-display font-bold text-white font-mono">₹{totalPrice}</p>
                  </div>
                  <div className="text-[10px] text-slate-400 text-right leading-relaxed font-mono">
                    <p>{pages} pages × {copies} copies</p>
                    <p>{isColor ? 'Color (₹10/page)' : 'B&W (₹2/page)'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Submit checkout area with API submission */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="text-xs text-slate-500">
                ⭐ Joining queue registers details instantly on University Staff computer.
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold text-sm rounded-xl shadow-md cursor-pointer flex items-center justify-center gap-1.5 transition"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Entering Queue...
                  </>
                ) : (
                  <>
                    Submit & Proceed to Pay <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* SECTION 2: DIGITAL TOKEN, PAYMENT SIMULATOR, AND LIVE STATUS PROGRESS */
          <div className="space-y-6">
            
            {/* Split layout: Token + Progress on Left, Payment/Ready on Right */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Token Info Card */}
              <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-md border border-indigo-800">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono tracking-widest text-indigo-200 uppercase">UNIVERSITY PRINT TOKEN</span>
                    <h3 className="text-4xl font-display font-black text-white mt-1 font-mono tracking-wider">
                      {activeJob.tokenNumber}
                    </h3>
                  </div>
                  <div className="bg-indigo-800/80 border border-indigo-600/40 text-xs px-2.5 py-1 rounded-lg font-mono text-indigo-100">
                    {activeJob.status.replaceAll('_', ' ').toUpperCase()}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-8 pt-4 border-t border-indigo-800">
                  <div>
                    <span className="text-[10px] text-indigo-200 block">Queue Position</span>
                    <span className="text-lg font-bold font-mono">
                      {activeJob.status === 'completed' 
                        ? 'Picked Up' 
                        : activeJob.status === 'ready_for_pickup' 
                        ? 'Done!' 
                        : activeJob.queuePosition > 0 
                        ? `#${activeJob.queuePosition} in Line` 
                        : 'Checking Position...'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-indigo-200 block">Estimated Wait</span>
                    <span className="text-lg font-bold font-mono flex items-center gap-1">
                      <Clock className="w-4 h-4 text-amber-400" />
                      {activeJob.status === 'completed'
                        ? '0 mins'
                        : activeJob.status === 'ready_for_pickup'
                        ? '0 mins'
                        : `${activeJob.estimatedWaitMinutes} mins`}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-indigo-800/50 text-[11px] text-indigo-200 space-y-1">
                  <p className="truncate"><span className="text-white font-medium">Document:</span> {activeJob.fileName}</p>
                  <p><span className="text-white font-medium">Customer:</span> {activeJob.studentName}</p>
                  <p><span className="text-white font-medium">Pages × Copies:</span> {activeJob.pages} × {activeJob.copies} ({activeJob.isColor ? 'Color' : 'B&W'})</p>
                </div>
              </div>

              {/* Interaction Block: Payment Simulator or Pickup QRCode card */}
              <div className="flex flex-col justify-between">
                {activeJob.paymentStatus === 'pending' ? (
                  /* SIMULATE DIGITAL PAYMENT */
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between h-full space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-indigo-600" /> Simulate UPI Online Payment
                      </h4>
                      <p className="text-xs text-slate-500 mt-1">
                        Select a payment app and tap pay below to simulate digital queue registration.
                      </p>
                    </div>

                    {/* Integrated Payment Gateways Selector */}
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: 'upi', label: 'BHIM UPI', color: 'border-blue-200 hover:bg-blue-50/50' },
                        { id: 'gpay', label: 'GPay', color: 'border-yellow-250 hover:bg-yellow-50/50' },
                        { id: 'phonepe', label: 'PhonePe', color: 'border-purple-250 hover:bg-purple-50/50' },
                        { id: 'paytm', label: 'Paytm', color: 'border-sky-250 hover:bg-sky-50/50' }
                      ].map(gateway => (
                        <button
                          key={gateway.id}
                          type="button"
                          onClick={() => setPaymentMethod(gateway.id as any)}
                          className={`p-2.5 rounded-xl border text-center transition ${gateway.color} ${
                            paymentMethod === gateway.id
                              ? 'border-indigo-600 bg-indigo-50 font-bold text-indigo-700 shadow-sm'
                              : 'bg-white border-slate-200 text-slate-600 text-[10px]'
                          }`}
                        >
                          <span className="block text-xs font-semibold leading-tight">{gateway.label}</span>
                          <span className="text-[8px] text-slate-400 font-mono block mt-1">
                            {gateway.id === 'upi' ? 'upi@xerox' : gateway.id}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                      <div className="text-xs">
                        <p className="text-slate-500">Destination Merchant</p>
                        <p className="font-semibold text-slate-700 font-mono">xerox@upi</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Total Bill</p>
                        <p className="text-base font-bold font-mono text-indigo-600">₹{activeJob.price}</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmMockPayment}
                      className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl cursor-pointer flex items-center justify-center gap-1.5 transition shadow"
                    >
                      <CheckCircle2 className="w-4.5 h-4.5" /> Pay & Join Active Queue (₹{activeJob.price})
                    </button>
                  </div>
                ) : (
                  /* DEPOSITED PICKUP QR CODE COMPONENT */
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 flex flex-col justify-between h-full text-center space-y-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 flex items-center justify-center gap-1.5">
                        <QrCode className="w-4 h-4 text-indigo-600" /> Collection Pickup Ticket
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Scan or tell token code <strong className="font-mono">{activeJob.tokenNumber}</strong> for verification at counter.
                      </p>
                    </div>

                    {/* Highly stylized scalable SVG QR code representation containing specific Token ID */}
                    <div className="flex justify-center my-1">
                      <div className="p-3 bg-white rounded-xl border border-slate-200/60 shadow-sm relative group">
                        <svg className="w-28 h-28" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <rect width="100" height="100" fill="white" />
                          {/* Anchor squares */}
                          <rect x="5" y="5" width="25" height="25" fill="#1e1b4b" stroke="white" strokeWidth="2" />
                          <rect x="10" y="10" width="15" height="15" fill="white" />
                          <rect x="14" y="14" width="7" height="7" fill="#8b5cf6" />

                          <rect x="70" y="5" width="25" height="25" fill="#1e1b4b" stroke="white" strokeWidth="2" />
                          <rect x="75" y="10" width="15" height="15" fill="white" />
                          <rect x="79" y="14" width="7" height="7" fill="#8b5cf6" />

                          <rect x="5" y="70" width="25" height="25" fill="#1e1b4b" stroke="white" strokeWidth="2" />
                          <rect x="10" y="75" width="15" height="15" fill="white" />
                          <rect x="14" y="79" width="7" height="7" fill="#8b5cf6" />

                          {/* Center data matrix noise lines mock */}
                          <path d="M40 5h10v5H40zM55 5h10v10H55zM45 15h10v5H45zM35 25h15v5H35zM70 35H35v5h35z" fill="#1e1b4b" />
                          <path d="M40 45h10v15H40zM55 45h20v5H55zM45 65h10v10H45zM15 45h15v5H15zM20 55h10v10H20z" fill="#475569" />
                          <path d="M65 55h20v5H65zM75 65h10v10H75zM65 80h10v5H65zM55 85h25v5H55zM35 75h8v5h-8z" fill="#8b5cf6" />

                          <rect x="42" y="42" width="16" height="16" fill="#1e1b4b" rx="2" />
                          <text x="50" y="51" fill="white" fontSize="7" fontWeight="bold" textAnchor="middle" fontFamily="sans-serif">
                            {activeJob.tokenNumber}
                          </text>
                        </svg>
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-1.5 px-3 py-1 bg-white border border-slate-100 rounded-lg shadow-inner">
                      <span className={`w-2 h-2 rounded-full ${
                        activeJob.status === 'ready_for_pickup' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'
                      }`} />
                      <span className="text-xs font-mono font-semibold text-slate-600">
                        {activeJob.status === 'completed'
                          ? 'Pickup Verified!'
                          : activeJob.status === 'ready_for_pickup'
                          ? 'Ready at Counter!'
                          : 'In Active Queue...'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={onCancelJob}
                      className="text-xs text-slate-400 hover:text-rose-500 font-medium transition"
                    >
                      Cancel / Order New Document
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* LIVE QUEUE PROGRESS / WORKFLOW CHECKLIST */}
            <div className="mt-8">
              <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">
                Real-Time Print Progress Tracker
              </h4>

              <div className="relative">
                {/* Connecting track line */}
                <div className="absolute top-5 left-6 right-6 h-1 bg-slate-100 -z-0" />
                
                <div className="grid grid-cols-5 gap-2 relative z-10">
                  {[
                    { key: 'uploaded', label: 'Uploaded & Loaded', checked: true },
                    { key: 'paid', label: 'Paid Verified', checked: activeJob.paymentStatus === 'completed' },
                    { key: 'waiting', label: 'Waiting in Queue', checked: ['waiting', 'printing', 'ready_for_pickup', 'completed'].includes(activeJob.status) },
                    { key: 'printing', label: 'Xerox Printing', checked: ['printing', 'ready_for_pickup', 'completed'].includes(activeJob.status) },
                    { key: 'pickup', label: 'Ready for Pickup', checked: ['ready_for_pickup', 'completed'].includes(activeJob.status) }
                  ].map((step, idx) => (
                    <div key={idx} className="flex flex-col items-center text-center">
                      <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold transition ${
                        step.checked
                          ? 'bg-emerald-500 border-emerald-500 text-white shadow-md'
                          : 'bg-white border-slate-200 text-slate-400'
                      }`}>
                        {step.checked ? '✓' : idx + 1}
                      </div>
                      <span className={`text-[10px] mt-2 font-medium leading-tight ${
                        step.checked ? 'text-slate-800' : 'text-slate-400'
                      }`}>
                        {step.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* LIVE EVENT LOG FOR ACTIVE JOB */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4">
              <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">TELEMETRY EVENT LOG</span>
              
              <div className="space-y-2 mt-3 font-mono text-xs text-slate-600 max-h-[140px] overflow-y-auto">
                {activeJob.logs.map((logStr, i) => (
                  <div key={i} className="flex gap-2 items-start border-l-2 border-slate-200 pl-3">
                    <span className="text-[10px] text-slate-400">[{new Date(activeJob.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}]</span>
                    <span className="text-slate-700">{logStr}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* CUSTOM STAFF PUSH NOTIFICATION ALERT DISPLAYER */}
            {studentNotifications.length > 0 && (
              <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-amber-800 font-bold text-xs font-display">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  Staff Notification Messages
                </div>
                <div className="space-y-1.5 text-xs text-amber-800 font-medium">
                  {studentNotifications.map(n => (
                    <div key={n.id} className="border-b border-amber-100 last:border-0 pb-1 last:pb-0 font-mono">
                      • {n.message}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        )}
      </div>

      {/* 👥 LIVE ACTIVE QUEUE VIEW FOR STUDENTS (PREVENTING COUNTER OVERCROWDING) */}
      <div id="student-live-queue-list" className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div id="live-queue-header" className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600 shadow-sm">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 id="live-queue-title" className="text-sm font-display font-bold text-slate-800">
                Live Queue Directory
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Current active Xerox workloads and estimated times
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span id="active-queue-badge" className="text-[10px] font-mono font-bold text-indigo-600 bg-indigo-50/60 border border-indigo-100/50 px-2.5 py-1 rounded-full">
              {jobs.filter(j => j.status !== 'completed' && j.status !== 'pending').length} Active
            </span>
            {jobs.filter(j => j.status === 'pending').length > 0 && (
              <span id="pending-queue-badge" className="text-[10px] font-mono font-bold text-slate-500 bg-slate-50 border border-slate-200/50 px-2.5 py-1 rounded-full">
                {jobs.filter(j => j.status === 'pending').length} Unpaid
              </span>
            )}
          </div>
        </div>

        {sortedQueueJobs.length === 0 ? (
          <div id="empty-queue-visual" className="text-center py-8 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
            <Printer className="w-8 h-8 text-slate-300 mx-auto stroke-[1.5]" />
            <p className="text-xs text-slate-500 font-mono mt-2">
              There is currently no active volume.
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Submit your document configuration on top to receive a token code instantly!
            </p>
          </div>
        ) : (
          <div id="live-queue-items-list" className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {sortedQueueJobs.map(job => {
              const isCurrentUser = activeJobId === job.id;
              return (
                <div 
                  key={job.id} 
                  id={`queue-item-${job.id}`}
                  className={`flex flex-col sm:flex-row sm:items-center sm:justify-between p-3.5 rounded-xl border transition gap-3 ${
                    isCurrentUser 
                      ? 'bg-indigo-50/50 border-indigo-200 shadow-sm shadow-indigo-100/40 font-medium' 
                      : 'bg-white hover:bg-slate-50/50 border-slate-100 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`p-2.5 w-12 text-center rounded-xl font-mono font-bold text-xs shadow-sm flex items-center justify-center h-10 ${
                      job.status === 'ready_for_pickup'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : job.status === 'printing'
                        ? 'bg-indigo-600 text-white border border-indigo-500 animate-pulse'
                        : isCurrentUser
                        ? 'bg-indigo-500 text-white border border-indigo-400'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}>
                      {job.tokenNumber}
                    </div>

                    <div className="space-y-0.5 text-left">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                          {job.studentName}
                        </span>
                        {isCurrentUser && (
                          <span className="text-[9px] font-bold text-indigo-700 bg-indigo-100 border border-indigo-200/40 px-1.5 py-0.5 rounded font-mono uppercase tracking-wider scale-95 origin-left">
                            YOU
                          </span>
                        )}
                        
                        {/* Elegant Pill Status */}
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-mono font-bold border ${
                          job.status === 'printing'
                            ? 'bg-blue-50 text-blue-700 border-blue-200/50'
                            : job.status === 'waiting'
                            ? 'bg-amber-50 text-amber-700 border-amber-250/50'
                            : job.status === 'ready_for_pickup'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/50'
                            : 'bg-slate-50 text-slate-500 border-slate-200/50'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1 ${
                            job.status === 'printing' ? 'bg-blue-500 animate-ping' :
                            job.status === 'waiting' ? 'bg-amber-500' :
                            job.status === 'ready_for_pickup' ? 'bg-emerald-500' :
                            'bg-slate-400'
                          }`} />
                          {job.status === 'printing' ? 'PRINTING' :
                           job.status === 'waiting' ? 'QUEUED' :
                           job.status === 'ready_for_pickup' ? 'READY' :
                           'PAYMENT PENDING'}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 font-mono flex items-center gap-1.5 truncate max-w-[240px] sm:max-w-md">
                        <span className="truncate">{job.fileName}</span> 
                        <span className="text-slate-300">|</span> 
                        <span>{job.pages} pages × {job.copies} copies</span> 
                        <span className="text-slate-300">|</span> 
                        <span className={job.isColor ? 'text-indigo-600 font-medium' : 'text-slate-400'}>
                          {job.isColor ? 'Color' : 'B&W'}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Operational parameters or Queue position */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 sm:gap-1 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                    <span className="text-[10px] text-slate-400 font-mono uppercase block sm:hidden">Queue Information:</span>
                    <div className="text-right">
                      {job.status === 'ready_for_pickup' ? (
                        <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ready for Pickup
                        </span>
                      ) : job.status === 'printing' ? (
                        <span className="text-xs font-semibold text-indigo-600 flex items-center gap-1 font-mono uppercase tracking-tight">
                          ⚡ Printer Engaged
                        </span>
                      ) : job.status === 'waiting' ? (
                        <div className="text-xs font-mono text-slate-700 text-right">
                          <p className="font-semibold text-indigo-605 text-indigo-600">Position #{job.queuePosition}</p>
                          <p className="text-[9px] text-slate-400 flex items-center justify-end gap-1 mt-0.5">
                            <Clock className="w-3.5 h-3.5 text-slate-400" /> {job.estimatedWaitMinutes} min wait
                          </p>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-mono italic bg-slate-50 border border-slate-100 px-2 py-0.5 rounded">
                          Checkout Incomplete
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* QUICK INSTRUCTION MOBILE QUEUING BLOCK */}
      <div className="bg-emerald-50/50 rounded-2xl p-5 border border-emerald-100/60 flex items-center gap-4">
        <div className="p-3 bg-white rounded-xl shadow-sm border border-emerald-100 shrink-0">
          <Smartphone className="w-6 h-6 text-emerald-600" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-800 font-display">Fast Onsite Check-In</h3>
          <p className="text-xs text-slate-500 mt-1 select-all">
            Join using any mobile QR scan immediately or use URL: <strong className="text-emerald-700 underline">university.edu/xerox_portal</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
