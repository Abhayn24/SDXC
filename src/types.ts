export interface PrintJob {
  id: string;
  tokenNumber: string;
  studentName: string;
  studentEmail: string;
  fileName: string;
  fileSize: string;
  pages: number;
  copies: number;
  isColor: boolean;
  paymentMethod: 'upi' | 'gpay' | 'phonepe' | 'paytm';
  paymentStatus: 'pending' | 'completed';
  status: 'pending' | 'waiting' | 'printing' | 'ready_for_pickup' | 'completed';
  price: number;
  createdAt: string;
  queuePosition: number;
  estimatedWaitMinutes: number;
  logs: string[];
  notified: boolean;
}

export interface QueueStats {
  totalJobs: number;
  pendingJobs: number;
  printingJobs: number;
  completedJobs: number;
  currentServingToken: string;
  totalRevenue: number;
  totalPagesPrinted: number;
  estimatedWaitTimePerJob: number; // dynamically calculated minutes per job
}

export interface NotificationMessage {
  id: string;
  jobId: string;
  tokenNumber: string;
  message: string;
  type: 'info' | 'success' | 'warning';
  timestamp: string;
  read: boolean;
}
