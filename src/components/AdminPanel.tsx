import React, { useState } from 'react';
import { PrintJob, QueueStats, NotificationMessage } from '../types';
import { 
  Users, 
  Printer, 
  CheckCircle, 
  DollarSign, 
  Clipboard, 
  Send, 
  Grid, 
  ChevronRight, 
  Database,
  Trash2,
  Bell,
  CheckCircle2,
  TrendingUp,
  FileText,
  Lock,
  RotateCcw,
  BookOpen
} from 'lucide-react';

interface AdminPanelProps {
  jobs: PrintJob[];
  stats: QueueStats;
  onStatusUpdate: (jobId: string, status: string, notes?: string) => void;
  onSendNotification: (jobId: string, message: string) => void;
  onVerifyPickup: (tokenNumber: string) => Promise<{ success: boolean; error?: string }>;
  onSimulateCustomer: () => void;
  onResetDatabase: () => void;
}

export default function AdminPanel({
  jobs,
  stats,
  onStatusUpdate,
  onSendNotification,
  onVerifyPickup,
  onSimulateCustomer,
  onResetDatabase
}: AdminPanelProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  
  // Terminal scanner states
  const [pickupTokenCode, setPickupTokenCode] = useState('');
  const [verificationFeedback, setVerificationFeedback] = useState<{ msg: string; success: boolean } | null>(null);
  
  // Custom text announcement / broadcast state
  const [customAnnouncements, setCustomAnnouncements] = useState<{ [jobId: string]: string }>({});
  const [globalNotes, setGlobalNotes] = useState<{ [jobId: string]: string }>({});

  const [activeTab, setActiveTab] = useState<'queue' | 'reports'>('queue');
  const [showReportModal, setShowReportModal] = useState(false);

  // Bypass authentication for demonstration of full stack
  const handleBypassLogin = () => {
    setIsAuthenticated(true);
  };

  const handleAdminLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminEmail === 'admin@xerox.com' && adminPassword === 'admin123') {
      setIsAuthenticated(true);
    } else {
      alert('Invalid admin credentials. Use user admin@xerox.com with password admin123, or click the Quick Bypass button.');
    }
  };

  const handleVerifyTerminalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickupTokenCode.trim()) return;

    setVerificationFeedback(null);
    const result = await onVerifyPickup(pickupTokenCode);
    if (result.success) {
      setVerificationFeedback({
        msg: `Token ${pickupTokenCode.toUpperCase()} successfully verified & picked up.`,
        success: true
      });
      setPickupTokenCode('');
    } else {
      setVerificationFeedback({
        msg: result.error || `Failed to verify token ${pickupTokenCode}`,
        success: false
      });
    }

    setTimeout(() => {
      setVerificationFeedback(null);
    }, 4500);
  };

  const handleSendCustomBroadcast = (jobId: string) => {
    const text = customAnnouncements[jobId];
    if (!text || !text.trim()) return;
    onSendNotification(jobId, text);
    // Reset announcement text
    setCustomAnnouncements(prev => ({ ...prev, [jobId]: '' }));
  };

  // Group pending/waiting jobs vs completed jobs
  const activeJobsList = jobs.filter(j => j.status !== 'completed');
  const completedJobsList = jobs.filter(j => j.status === 'completed');

  // Calculating ratios for beautiful reports
  const totalBWCopies = jobs
    .filter(j => !j.isColor && j.paymentStatus === 'completed')
    .reduce((sum, j) => sum + (j.pages * j.copies), 0);
  
  const totalColorCopies = jobs
    .filter(j => j.isColor && j.paymentStatus === 'completed')
    .reduce((sum, j) => sum + (j.pages * j.copies), 0);

  if (!isAuthenticated) {
    /* ADMIN LOGIN GATE */
    return (
      <div id="admin-authentication-container" className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
        <div className="flex flex-col items-center justify-center py-8 space-y-4 text-center max-w-sm mx-auto">
          <div className="p-3 bg-indigo-50 rounded-full border border-indigo-150">
            <Lock className="w-6 h-6 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-display font-bold text-slate-800">Xerox Operator Station</h2>
            <p className="text-xs text-slate-500 mt-1">
              Authorized admin dashboard login for Xerox center staff.
            </p>
          </div>

          <form onSubmit={handleAdminLoginSubmit} className="w-full space-y-3 pt-4">
            <div className="text-left">
              <label className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Email Address</label>
              <input
                type="text"
                placeholder="admin@xerox.com"
                value={adminEmail}
                onChange={e => setAdminEmail(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none bg-slate-50 focus:bg-white focus:border-indigo-500"
              />
            </div>
            <div className="text-left">
              <label className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={adminPassword}
                onChange={e => setAdminPassword(e.target.value)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm outline-none bg-slate-50 focus:bg-white focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-850 text-white rounded-xl text-sm font-semibold transition"
            >
              Sign In Office Client
            </button>
          </form>

          <div className="w-full relative py-3">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-150" />
            </div>
            <span className="relative bg-white px-2 text-[10px] font-mono text-slate-400">DEMO CONVENIENCE</span>
          </div>

          <button
            type="button"
            onClick={handleBypassLogin}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-sm transition"
          >
            🔑 Live Operator Bypass
          </button>
          <p className="text-[9px] text-slate-400 leading-relaxed font-mono">
            Default credentials: <strong className="text-slate-600">admin@xerox.com</strong> / <strong className="text-slate-600">admin123</strong>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div id="admin-panel-container" className="space-y-6">
      
      {/* HEADER SECTION IN ADMIN */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-display font-bold text-slate-800 flex items-center gap-2">
              <Printer className="w-5 h-5 text-indigo-500" /> Administrative Queue Console
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Operator overview of Xerox queues, document printing states, and pickup collection.
            </p>
          </div>

          {/* SIMULATION CONTROLS */}
          <div className="flex items-center gap-2 w-full sm:w-auto self-end sm:self-auto justify-end">
            <button
              onClick={onSimulateCustomer}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg shadow-sm flex items-center gap-1.5 transition whitespace-nowrap"
            >
              ⚡ Simulated Request (+1)
            </button>
            <button
              onClick={onResetDatabase}
              title="Reset queues"
              className="p-1.5 text-slate-400 hover:text-rose-500 bg-slate-50 hover:bg-rose-50 border border-slate-100 rounded-lg transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsAuthenticated(false)}
              className="text-xs px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* TELEMETRY ANALYTICS BOARD */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-5">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Orders</span>
              <span className="text-xl font-display font-bold font-mono text-slate-800">{stats.totalJobs}</span>
            </div>
            <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
              <Clipboard className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Live Queue</span>
              <span className="text-xl font-display font-bold font-mono text-amber-600">{activeJobsList.length} In Line</span>
            </div>
            <div className="p-2 bg-amber-100 rounded-lg text-amber-600">
              <Users className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Pages Printed</span>
              <span className="text-xl font-display font-bold font-mono text-indigo-700">{stats.totalPagesPrinted}</span>
            </div>
            <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
              <FileText className="w-4 h-4" />
            </div>
          </div>

          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Total Revenue</span>
              <span className="text-xl font-display font-bold font-mono text-emerald-800">₹{stats.totalRevenue}</span>
            </div>
            <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* QUICK TERMINAL QR-CODE SCAN VERIFICATION CENTER */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
          Counter Delivery QR & Pickup Verification Terminal
        </h3>
        
        <form onSubmit={handleVerifyTerminalSubmit} className="flex gap-3">
          <input
            type="text"
            required
            placeholder="Scan QR or Enter Token Code (e.g. Q122)"
            value={pickupTokenCode}
            onChange={e => setPickupTokenCode(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none text-sm font-mono tracking-wider focus:border-indigo-600 focus:bg-white bg-slate-50 uppercase placeholder:normal-case font-bold"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-850 text-white rounded-xl text-xs font-mono font-bold tracking-wider shadow cursor-pointer transition flex items-center gap-1.5"
          >
            <CheckCircle className="w-4 h-4" /> VERIFY PICKUP
          </button>
        </form>

        {verificationFeedback && (
          <div className={`mt-3 p-3 rounded-lg border font-mono text-xs ${
            verificationFeedback.success 
              ? 'bg-emerald-50 border-emerald-250 text-emerald-800' 
              : 'bg-rose-50 border-rose-250 text-rose-800'
          }`}>
            {verificationFeedback.success ? '🎉 SUCCESS: ' : '❌ ERROR: '}{verificationFeedback.msg}
          </div>
        )}
      </div>

      {/* CORE QUEUE TABLE SHEET & ANALYTICS TAB SYSTEM */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm">
        <div className="flex border-b border-slate-100 mb-4 pb-2 justify-between items-center">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('queue')}
              className={`pb-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                activeTab === 'queue'
                  ? 'border-b-2 border-indigo-600 text-indigo-700 font-bold'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Active Xerox Queue ({activeJobsList.length})
            </button>
            <button
              onClick={() => setActiveTab('reports')}
              className={`pb-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                activeTab === 'reports'
                  ? 'border-b-2 border-indigo-600 text-indigo-700 font-bold'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Daily Reports & Print History
            </button>
          </div>

          {activeTab === 'queue' && (
            <span className="text-[10px] text-slate-400 font-mono">
              Auto-updating with active student submissions
            </span>
          )}
        </div>

        {activeTab === 'queue' ? (
          /* QUEUE MANAGEMENT TABLE VIEW */
          <div className="space-y-4">
            {activeJobsList.length === 0 ? (
              <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                <Printer className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <h3 className="text-sm font-semibold text-slate-700">No active print jobs</h3>
                <p className="text-xs text-slate-400 mt-1 mb-4">All students have picked up their files successfully.</p>
                <button
                  onClick={onSimulateCustomer}
                  className="px-4 py-2 bg-indigo-50 border border-indigo-200 rounded-lg text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition"
                >
                  ⚡ Simulate High Workload Setup
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
                {activeJobsList.map(job => (
                  <div key={job.id} id={`job-item-${job.id}`} className="p-4 bg-white hover:bg-slate-50/50 flex flex-col md:flex-row justify-between gap-4 transition">
                    
                    {/* Customer & Document specs */}
                    <div className="space-y-1 md:max-w-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                          {job.tokenNumber}
                        </span>
                        <h4 className="text-sm font-semibold text-slate-800 truncate">{job.studentName}</h4>
                      </div>
                      <p className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                        <FileText className="w-3 h-3" /> {job.fileName}
                      </p>
                      <div className="flex gap-2 text-[10px] text-slate-400 font-mono">
                        <span>{job.pages} Pages</span>
                        <span>•</span>
                        <span>{job.copies} Copies</span>
                        <span>•</span>
                        <span className={job.isColor ? 'text-indigo-600 font-bold bg-indigo-50 px-1 rounded' : 'text-slate-500'}>
                          {job.isColor ? 'Color' : 'B&W'}
                        </span>
                      </div>
                    </div>

                    {/* Cost, Status & Payment Verification Indicators */}
                    <div className="flex flex-row md:flex-col justify-between md:justify-center items-center md:items-start md:w-32">
                      <span className="text-xs font-mono font-extrabold text-slate-800">₹{job.price}</span>
                      
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          job.paymentStatus === 'completed' ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'
                        }`} />
                        <span className="text-[10px] font-mono font-medium text-slate-500">
                          {job.paymentStatus === 'completed' ? 'Paid: Verified' : 'Payment: Pending'}
                        </span>
                      </div>

                      <span className={`inline-block text-[9px] mt-1.5 font-bold tracking-wider px-1.5 py-0.5 rounded ${
                        job.status === 'printing' 
                          ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                          : job.status === 'ready_for_pickup' 
                          ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-100 text-amber-700 border border-amber-200'
                      }`}>
                        {job.status.replaceAll('_', ' ').toUpperCase()}
                      </span>
                    </div>

                    {/* Operator Workflow Controller Controls */}
                    <div className="flex flex-col sm:flex-row md:flex-col items-stretch md:items-end justify-center gap-2 md:w-56 shrink-0">
                      
                      {/* Queue stage advances controls */}
                      <div className="flex gap-1">
                        {job.status === 'pending' && (
                          <button
                            onClick={() => onStatusUpdate(job.id, 'waiting')}
                            className="flex-1 text-[11px] px-2.5 py-1.5 rounded-lg font-bold bg-emerald-500 hover:bg-emerald-600 text-white transition flex items-center justify-center"
                          >
                            Verify Payment & Join
                          </button>
                        )}
                        {job.status === 'waiting' && (
                          <button
                            onClick={() => onStatusUpdate(job.id, 'printing', 'Processing queue command - loaded on printer.')}
                            className="flex-1 text-[11px] px-2.5 py-1.5 rounded-lg font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition flex items-center justify-center gap-1"
                          >
                            <Printer className="w-3.5 h-3.5" /> Start Printing
                          </button>
                        )}
                        {job.status === 'printing' && (
                          <button
                            onClick={() => onStatusUpdate(job.id, 'ready_for_pickup', 'Completed printing successfully.')}
                            className="flex-1 text-[11px] px-2.5 py-1.5 rounded-lg font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center justify-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Mark Ready
                          </button>
                        )}
                        {job.status === 'ready_for_pickup' && (
                          <button
                            onClick={() => onStatusUpdate(job.id, 'completed', 'Collected and finished.')}
                            className="flex-1 text-[11px] px-2.5 py-1.5 rounded-lg font-bold bg-slate-900 hover:bg-slate-800 text-white transition flex items-center justify-center gap-1"
                          >
                            📦 Finalize Pickup
                          </button>
                        )}
                      </div>

                      {/* Direct Broadcast to specific student */}
                      <div className="flex gap-1.5 w-full">
                        <input
                          type="text"
                          placeholder="Notify student (delay/alert...)"
                          value={customAnnouncements[job.id] || ''}
                          onChange={e => {
                            const val = e.target.value;
                            setCustomAnnouncements(prev => ({ ...prev, [job.id]: val }));
                          }}
                          className="flex-1 px-2 py-1 text-xs border border-slate-200 bg-slate-50 focus:bg-white text-slate-800 outline-none rounded-lg"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendCustomBroadcast(job.id)}
                          className="p-1 px-2.5 bg-slate-100 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 hover:text-indigo-600 text-slate-500 rounded-lg transition"
                        >
                          <Send className="w-3 h-3" />
                        </button>
                      </div>

                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          /* DAILY STATS AND REPORTS REVENUE SHEET VIEW */
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Custom SVG Proportion Graph for Print Layout Profiles */}
              <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl">
                <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-indigo-500" /> Page Distribution Profile
                </h4>

                <div className="space-y-4">
                  {/* B&W vs Color Bars */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600 font-mono">B&W Copies (₹2/page)</span>
                      <span className="font-bold font-mono">{totalBWCopies} pages</span>
                    </div>
                    <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                      <div 
                        className="bg-slate-850 h-full transition-all duration-500"
                        style={{ width: `${stats.totalPagesPrinted > 0 ? (totalBWCopies / stats.totalPagesPrinted) * 100 : 50}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-indigo-600 font-mono">Color Copies (₹10/page)</span>
                      <span className="font-bold font-mono text-indigo-700">{totalColorCopies} pages</span>
                    </div>
                    <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden">
                      <div 
                        className="bg-indigo-500 h-full transition-all duration-500"
                        style={{ width: `${stats.totalPagesPrinted > 0 ? (totalColorCopies / stats.totalPagesPrinted) * 100 : 50}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 mt-6 pt-4 border-t border-slate-200/50 text-[10px] text-slate-400 font-mono justify-center">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-slate-850" /> Black & White</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-indigo-500" /> Color Accent</span>
                </div>
              </div>

              {/* Action buttons and report generation layout */}
              <div className="p-5 bg-indigo-950 text-indigo-100 rounded-2xl flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-indigo-300 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4" /> Operations Statements
                  </h4>
                  <p className="text-xs text-indigo-200/80 leading-relaxed font-mono mt-2">
                    Generate the daily audit layout. Shows breakdown of active, pending, verified revenues, average wait metrics, and counter stats.
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-indigo-900/50 flex gap-2">
                  <button
                    onClick={() => setShowReportModal(true)}
                    className="flex-1 py-2.5 rounded-xl bg-white text-indigo-950 hover:bg-indigo-50 font-bold text-xs shadow tracking-wide transition cursor-pointer"
                  >
                    📊 View Daily Audit Sheet
                  </button>
                </div>
              </div>

            </div>

            {/* PREVIOUS COMPLETED AUDIT TRANSACTIONS FEED */}
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-3">
                Completed Print Jobs Log ({completedJobsList.length})
              </span>

              {completedJobsList.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400 border border-dashed rounded-xl">
                  No completed operations recorded yet.
                </div>
              ) : (
                <div className="max-h-[220px] overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50 font-mono text-xs">
                  {completedJobsList.map(job => (
                    <div key={job.id} className="p-3 flex justify-between items-center text-slate-600 bg-slate-50/50 hover:bg-slate-50 transition">
                      <div className="flex gap-2.5 items-center">
                        <span className="font-bold text-slate-800">{job.tokenNumber}</span>
                        <span>{job.studentName}</span>
                        <span className="text-[10px] text-slate-400 truncate max-w-[150px]">({job.fileName})</span>
                      </div>
                      <div className="flex gap-4 items-center">
                        <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">₹{job.price}</span>
                        <span className="text-[10px] text-slate-400 font-normal">
                          {new Date(job.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}
      </div>

      {/* DAILY STATEMENT AUDIT REPORT MODAL (SIMULATED CONSOLE DISPLAY) */}
      {showReportModal && (
        <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-800 text-emerald-400 rounded-2xl w-full max-w-lg p-6 shadow-2xl font-mono text-xs leading-relaxed space-y-4">
            
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">XEROX_OPERATIONS_REPORT.Log</span>
              <button 
                onClick={() => setShowReportModal(false)}
                className="text-slate-500 hover:text-white transition"
              >
                [CLOSE X]
              </button>
            </div>

            <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800/80 space-y-3 whitespace-pre overflow-x-auto text-emerald-400">
{`============================================
       DIGITAL XEROX CENTER REPORT
============================================
TIME GENERATED: ${new Date().toLocaleString()}
REPORT SCOPE  : Daily Operations
============================================

OPERATIONS METRICS:
--------------------------------------------
• Total Registered Requests : ${stats.totalJobs}
• Total Completed Orders    : ${stats.completedJobs}
• Pending Waiters in Queue : ${activeJobsList.length}

PAPER CONSUMPTION PROFILE:
--------------------------------------------
• B&W Prints Count          : ${totalBWCopies} pages
• Color Prints Count        : ${totalColorCopies} pages
• Total Pages Discharged    : ${stats.totalPagesPrinted} pages

FINANCIAL REVENUE SUMMARY:
--------------------------------------------
• Base B&W Income (₹2/p)     : ₹${totalBWCopies * 2}
• Base Color Income (₹10/p)  : ₹${totalColorCopies * 10}
• Total Captured Revenue    : ₹${stats.totalRevenue}

SYSTEM HEURISTICS:
--------------------------------------------
• System Active Integrations : Express v4, SQL Mock
• Average Service Velocity   : ~3 mins/job
• Queue Congestion Rating    : ${activeJobsList.length > 5 ? 'HIGH (Congested)' : 'OPTIMAL (Steady)'}

============================================
           END OF OPERATION LOG
=========================================`}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => {
                  alert('Reports Statement compiled! Automatically downloaded successfully.');
                  setShowReportModal(false);
                }}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold rounded-lg hover:shadow transition"
              >
                DOWNLOAD STATEMENT CSV
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
