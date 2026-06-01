/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import StudentPortal from './components/StudentPortal';
import AdminPanel from './components/AdminPanel';
import { PrintJob, QueueStats, NotificationMessage } from './types';
import { 
  Printer, 
  Users, 
  Smartphone, 
  FileText, 
  RefreshCw, 
  Layers, 
  Layout, 
  Grid 
} from 'lucide-react';

export default function App() {
  // Store lists
  const [jobs, setJobs] = useState<PrintJob[]>([]);
  const [stats, setStats] = useState<QueueStats>({
    totalJobs: 0,
    pendingJobs: 0,
    printingJobs: 0,
    completedJobs: 0,
    currentServingToken: 'Q100',
    totalRevenue: 0,
    totalPagesPrinted: 0,
    estimatedWaitTimePerJob: 3
  });
  const [notifications, setNotifications] = useState<NotificationMessage[]>([]);
  
  // Tab layout toggle: 'student' | 'admin' | 'splitscreen'
  const [activeTab, setActiveTab2] = useState<'student' | 'admin' | 'splitscreen'>('splitscreen');
  
  // Track this user's active job (persisted in localStorage)
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Initialize and read saved active job Context
  useEffect(() => {
    const savedJobId = localStorage.getItem('xerox_active_job_id');
    if (savedJobId) {
      setActiveJobId(savedJobId);
    }
  }, []);

  const refreshState = async () => {
    try {
      setIsRefreshing(true);
      // Fetch queue summary stats
      const statsResp = await fetch('/api/queue');
      if (statsResp.ok) {
        const statsData = await statsResp.json();
        setStats(statsData.stats);
      }

      // Fetch full jobs database list
      const jobsResp = await fetch('/api/jobs');
      if (jobsResp.ok) {
        const jobsData = await jobsResp.json();
        setJobs(jobsData);
      }

      // Fetch global student alert notifications list
      const notifResp = await fetch('/api/notifications');
      if (notifResp.ok) {
        const notifData = await notifResp.json();
        setNotifications(notifData);
      }
    } catch (err) {
      console.error('Error fetching full stack state synchronization:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Run initial state loading on mount
  useEffect(() => {
    refreshState();

    // Set polling interval every 5000ms for continuous state sync
    const interval = setInterval(() => {
      refreshState();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleJobCreated = (newJob: PrintJob) => {
    setJobs(prev => [...prev, newJob]);
    setActiveJobId(newJob.id);
    localStorage.setItem('xerox_active_job_id', newJob.id);
    refreshState();
  };

  const handlePaymentConfirmed = (jobId: string) => {
    setJobs(prev => prev.map(j => j.id === jobId ? { ...j, paymentStatus: 'completed', status: 'waiting' } : j));
    refreshState();
  };

  const handleCancelJob = () => {
    setActiveJobId(null);
    localStorage.removeItem('xerox_active_job_id');
    refreshState();
  };

  const handleStatusUpdate = async (jobId: string, status: string, notes?: string) => {
    try {
      const resp = await fetch(`/api/jobs/${jobId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, operatorNotes: notes })
      });
      if (resp.ok) {
        refreshState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendNotification = async (jobId: string, message: string) => {
    try {
      const resp = await fetch(`/api/jobs/${jobId}/notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      });
      if (resp.ok) {
        refreshState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleVerifyPickup = async (tokenNumber: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const resp = await fetch('/api/jobs/verify-pickup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tokenNumber })
      });
      
      const data = await resp.json();
      if (resp.ok) {
        refreshState();
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Connection failed.' };
    }
  };

  const handleSimulateCustomer = async () => {
    try {
      const resp = await fetch('/api/jobs/simulate-customer', {
        method: 'POST'
      });
      if (resp.ok) {
        refreshState();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetDatabase = async () => {
    if (confirm('Are you sure you want to reset all active queue data and start fresh?')) {
      try {
        const resp = await fetch('/api/reset', { method: 'POST' });
        if (resp.ok) {
          handleCancelJob();
          refreshState();
        }
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div id="xerox-app-container" className="min-h-screen flex flex-col bg-slate-50/50">
      
      {/* GLOBAL HIGH-CONTRAST HEADER */}
      <header className="sticky top-0 bg-white border-b border-slate-100 z-40 shadow-sm px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-xl text-white shadow-md">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-md sm:text-lg font-display font-bold text-slate-800 tracking-tight leading-none">
                Smart Digital Xerox Center
              </h1>
              <span className="text-[10px] font-mono font-medium text-slate-400 mt-1 block">
                OVERCROWDING QUEUE MITIGATION PLATFORM
              </span>
            </div>
          </div>

          {/* VIEW SWITCHER / SPLITSCREEN INJECTOR */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-150">
            {[
              { id: 'student', label: '🧑‍🎓 Student Portal', icon: Smartphone },
              { id: 'admin', label: '🖨️ Admin Panel', icon: Grid },
              { id: 'splitscreen', label: '⚡ Side-By-Side Demo', icon: Layout }
            ].map(tab => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab2(tab.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition ${
                    activeTab === tab.id
                      ? 'bg-white text-indigo-700 shadow border border-indigo-100/40'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-white/40'
                  }`}
                >
                  <TabIcon className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="inline md:hidden">{tab.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* SYNC CHIP INDICATOR */}
          <button 
            onClick={refreshState}
            className="text-xs text-slate-400 hover:text-slate-600 font-mono flex items-center gap-1 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 px-2.5 py-1.5 rounded-lg transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-slate-600' : ''}`} />
            <span className="hidden sm:inline">Sync Log Status</span>
          </button>
        </div>
      </header>

      {/* CORE PORTALS SHEET SECTIONS */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 pb-20">
        
        {activeTab === 'student' && (
          <div className="max-w-2xl mx-auto py-4">
            <StudentPortal
              jobs={jobs}
              notifications={notifications}
              currentServingToken={stats.currentServingToken}
              activeJobId={activeJobId}
              onJobCreated={handleJobCreated}
              onPaymentConfirmed={handlePaymentConfirmed}
              onCancelJob={handleCancelJob}
            />
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="max-w-4xl mx-auto py-4">
            <AdminPanel
              jobs={jobs}
              stats={stats}
              onStatusUpdate={handleStatusUpdate}
              onSendNotification={handleSendNotification}
              onVerifyPickup={handleVerifyPickup}
              onSimulateCustomer={handleSimulateCustomer}
              onResetDatabase={handleResetDatabase}
            />
          </div>
        )}

        {activeTab === 'splitscreen' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start py-2">
            <div>
              <div className="mb-4 bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-[11px] text-indigo-800 leading-tight">
                💡 <strong>Review Note:</strong> Changes on the admin side on the right (e.g. updating a status, verifying payment, sending warnings) instantly synchronize on the student side on the left because both communicate with our real Node.js database server.
              </div>
              <StudentPortal
                jobs={jobs}
                notifications={notifications}
                currentServingToken={stats.currentServingToken}
                activeJobId={activeJobId}
                onJobCreated={handleJobCreated}
                onPaymentConfirmed={handlePaymentConfirmed}
                onCancelJob={handleCancelJob}
              />
            </div>
            
            <div className="border-t lg:border-t-0 border-slate-200 pt-8 lg:pt-0">
              <AdminPanel
                jobs={jobs}
                stats={stats}
                onStatusUpdate={handleStatusUpdate}
                onSendNotification={handleSendNotification}
                onVerifyPickup={handleVerifyPickup}
                onSimulateCustomer={handleSimulateCustomer}
                onResetDatabase={handleResetDatabase}
              />
            </div>
          </div>
        )}

      </main>

      {/* FOOTER METADATA LABEL */}
      <footer className="mt-auto py-4 border-t border-slate-100 bg-white font-mono text-[9px] text-slate-400 text-center">
        Digital Xerox Center Smart Queue Platform © 2026 • Port: 3000 • Express Server DB Module Active
      </footer>

    </div>
  );
}
