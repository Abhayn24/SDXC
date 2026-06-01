import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { PrintJob, QueueStats, NotificationMessage } from './src/types.js';

const app = express();
const PORT = 3000;
const DATABASE_FILE = path.resolve(process.cwd(), 'database.json');

// Ensure database file exists
function readDatabase(): { jobs: PrintJob[]; notifications: NotificationMessage[] } {
  // Pre-populate with realistic, active and completed print jobs so the app opens with lively data!
  const mockJobs: PrintJob[] = [
    {
      id: 'mock-1',
      tokenNumber: 'Q120',
      studentName: 'Rahul Sharma',
      studentEmail: 'rahul.s@university.edu',
      fileName: 'Compiler_Design_Project.pdf',
      fileSize: '4.8 MB',
      pages: 18,
      copies: 2,
      isColor: false,
      paymentMethod: 'gpay',
      paymentStatus: 'completed',
      status: 'completed',
      price: 72,
      createdAt: new Date(Date.now() - 45 * 60000).toISOString(), // 45 mins ago
      queuePosition: 0,
      estimatedWaitMinutes: 0,
      logs: [
        'Job uploaded by student',
        'Payment of ₹72 verified via GPay',
        'Added to printing queue',
        'Sent to printer (Xerox Laser Jet 4)',
        'Document printed successfully',
        'Picked up by Rahul Sharma'
      ],
      notified: true
    },
    {
      id: 'mock-2',
      tokenNumber: 'Q121',
      studentName: 'Priya Patel',
      studentEmail: 'priya.patel@university.edu',
      fileName: 'Resume_2026_Color.pdf',
      fileSize: '1.2 MB',
      pages: 2,
      copies: 5,
      isColor: true,
      paymentMethod: 'upi',
      paymentStatus: 'completed',
      status: 'completed',
      price: 100, // 2 pages * 5 copies * 10 rupees = 100
      createdAt: new Date(Date.now() - 30 * 60000).toISOString(), // 30 mins ago
      queuePosition: 0,
      estimatedWaitMinutes: 0,
      logs: [
        'Job uploaded by student',
        'Payment of ₹100 verified via UPI',
        'Added to printing queue',
        'Document printed successfully in High-Quality Color',
        'Picked up by Priya Patel'
      ],
      notified: true
    },
    {
      id: 'mock-3',
      tokenNumber: 'Q122',
      studentName: 'Amit Das',
      studentEmail: 'amit.das@university.edu',
      fileName: 'Database_Systems_Assgn.pdf',
      fileSize: '2.5 MB',
      pages: 8,
      copies: 1,
      isColor: false,
      paymentMethod: 'phonepe',
      paymentStatus: 'completed',
      status: 'printing',
      price: 16, // 8 * 1 * 2 = 16
      createdAt: new Date(Date.now() - 15 * 60000).toISOString(), // 15 mins ago
      queuePosition: 1,
      estimatedWaitMinutes: 2,
      logs: [
        'Job uploaded by student',
        'Payment of ₹16 verified via PhonePe',
        'Added to printing queue',
        'Job status updated to Printing'
      ],
      notified: true
    },
    {
      id: 'mock-4',
      tokenNumber: 'Q123',
      studentName: 'Sneha Reddy',
      studentEmail: 'sneha.reddy@university.edu',
      fileName: 'Chemistry_Lab_Manual.pdf',
      fileSize: '8.4 MB',
      pages: 35,
      copies: 1,
      isColor: false,
      paymentMethod: 'paytm',
      paymentStatus: 'completed',
      status: 'waiting',
      price: 70, // 35 * 1 * 2 = 70
      createdAt: new Date(Date.now() - 10 * 60000).toISOString(), // 10 mins ago
      queuePosition: 2,
      estimatedWaitMinutes: 5,
      logs: [
        'Job uploaded by student',
        'Payment of ₹70 verified via Paytm',
        'Added to printing queue'
      ],
      notified: false
    },
    {
      id: 'mock-5',
      tokenNumber: 'Q124',
      studentName: 'Vikram Malhotra',
      studentEmail: 'v.malhotra@university.edu',
      fileName: 'Seminar_Presentation_Slides.pdf',
      fileSize: '12.1 MB',
      pages: 15,
      copies: 2,
      isColor: true,
      paymentMethod: 'gpay',
      paymentStatus: 'completed',
      status: 'waiting',
      price: 300, // 15 * 2 * 10 = 300
      createdAt: new Date(Date.now() - 5 * 60000).toISOString(), // 5 mins ago
      queuePosition: 3,
      estimatedWaitMinutes: 8,
      logs: [
        'Job uploaded by student',
        'Payment of ₹300 verified via GPay',
        'Added to printing queue'
      ],
      notified: false
    }
  ];

  const defaultDb = { jobs: mockJobs, notifications: [] };

  try {
    if (fs.existsSync(DATABASE_FILE)) {
      const data = fs.readFileSync(DATABASE_FILE, 'utf8');
      if (data && data.trim()) {
        const parsed = JSON.parse(data);
        if (parsed && typeof parsed === 'object') {
          return {
            jobs: Array.isArray(parsed.jobs) ? parsed.jobs : mockJobs,
            notifications: Array.isArray(parsed.notifications) ? parsed.notifications : []
          };
        }
      }
    }
  } catch (error) {
    console.error('Error reading database file, resetting storage:', error);
  }

  writeDatabase(defaultDb.jobs, defaultDb.notifications);
  return defaultDb;
}

function writeDatabase(jobs: PrintJob[], notifications: NotificationMessage[]) {
  try {
    fs.writeFileSync(DATABASE_FILE, JSON.stringify({ jobs, notifications }, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing database file:', error);
  }
}

// Enable JSON parse middle-ware
app.use(express.json());

// Helper to recalculate queue positioning and wait times dynamically
function updateQueueTelemetry(jobs: PrintJob[]): PrintJob[] {
  if (!Array.isArray(jobs)) {
    return [];
  }
  // Sort currently active jobs in the queue: waiting and printing jobs are ordered by creation date
  const queueJobs = jobs.filter(j => j && (j.status === 'waiting' || j.status === 'printing'));
  
  // Sort them sequentially by creation date to find true order
  queueJobs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  return jobs.map(job => {
    if (!job) return job;
    if (job.status === 'completed') {
      return { ...job, queuePosition: 0, estimatedWaitMinutes: 0 };
    }
    if (job.status === 'ready_for_pickup') {
      return { ...job, queuePosition: 0, estimatedWaitMinutes: 0 };
    }
    
    const indexInQueue = queueJobs.findIndex(qj => qj.id === job.id);
    if (indexInQueue === -1) {
      return { ...job, queuePosition: 0, estimatedWaitMinutes: 0 };
    }

    // Positions are 1-indexed (1st, 2nd, etc)
    const pos = indexInQueue + 1;
    // Estimate: 3 minutes per job ahead
    const waitTime = Math.max(0, (pos - 1) * 3);

    return {
      ...job,
      queuePosition: pos,
      estimatedWaitMinutes: waitTime === 0 ? 2 : waitTime // minimum 2 min if printing
    };
  });
}

// Rest API endpoints

// GET Queue statistics and summary
app.get('/api/queue', (req, res) => {
  try {
    const { jobs } = readDatabase();
    const updatedJobs = updateQueueTelemetry(jobs);
    
    const activeJobs = updatedJobs.filter(j => j && (j.status === 'waiting' || j.status === 'printing'));
    const printing = updatedJobs.filter(j => j && j.status === 'printing');
    const completed = updatedJobs.filter(j => j && j.status === 'completed');
    
    // Calculate revenue
    const totalRevenue = updatedJobs
      .filter(j => j && j.paymentStatus === 'completed')
      .reduce((sum, j) => sum + (j.price || 0), 0);

    // Total pages printed
    const totalPagesPrinted = completed.reduce((sum, j) => sum + ((j.pages || 0) * (j.copies || 0)), 0);

    // Find oldest printing or waiting job for token currently serving
    const servingJob = printing[0] || activeJobs[0];
    const currentServingToken = servingJob ? servingJob.tokenNumber : (completed[completed.length - 1]?.tokenNumber || 'Q100');

    const stats: QueueStats = {
      totalJobs: updatedJobs.length,
      pendingJobs: updatedJobs.filter(j => j && j.status === 'pending').length,
      printingJobs: printing.length,
      completedJobs: completed.length,
      currentServingToken,
      totalRevenue,
      totalPagesPrinted,
      estimatedWaitTimePerJob: 3
    };

    res.json({
      stats,
      activeQueueCount: activeJobs.length,
      readyCount: updatedJobs.filter(j => j && j.status === 'ready_for_pickup').length
    });
  } catch (error: any) {
    console.error('Error in GET /api/queue:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// GET All jobs list
app.get('/api/jobs', (req, res) => {
  try {
    const { jobs } = readDatabase();
    const updatedJobs = updateQueueTelemetry(jobs);
    // Persist updated telemetry calculations
    const { notifications } = readDatabase();
    writeDatabase(updatedJobs, notifications);

    res.json(updatedJobs);
  } catch (error: any) {
    console.error('Error in GET /api/jobs:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// GET Specific job
app.get('/api/jobs/:id', (req, res) => {
  try {
    const { jobs } = readDatabase();
    const updatedJobs = updateQueueTelemetry(jobs);
    const job = updatedJobs.find(j => j && j.id === req.params.id);
    
    if (!job) {
      return res.status(404).json({ error: 'Print job not found' });
    }

    res.json(job);
  } catch (error: any) {
    console.error(`Error in GET /api/jobs/${req.params.id}:`, error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// POST Create new job
app.post('/api/jobs', (req, res) => {
  try {
    const { studentName, studentEmail, fileName, fileSize, pages, copies, isColor, paymentMethod } = req.body;
    
    if (!studentName || !fileName || !pages || !copies) {
      return res.status(400).json({ error: 'Missing required print parameters.' });
    }

    const { jobs, notifications } = readDatabase();

    // Find next token number increment
    let maxTokenVal = 100;
    jobs.forEach(j => {
      if (j && j.tokenNumber) {
        const num = parseInt(j.tokenNumber.replace(/\D/g, ''));
        if (!isNaN(num) && num > maxTokenVal) {
          maxTokenVal = num;
        }
      }
    });
    const tokenNumber = `Q${maxTokenVal + 1}`;

    // Price pricing policy: ₹2 for B&W, ₹10 for Color page
    const pageCost = isColor ? 10 : 2;
    const price = pages * copies * pageCost;

    const newJob: PrintJob = {
      id: 'job_' + Date.now().toString(36),
      tokenNumber,
      studentName,
      studentEmail: studentEmail || `${studentName.toLowerCase().replace(/\s+/g, '')}@university.edu`,
      fileName,
      fileSize: fileSize || `${((pages * 0.12) + 0.3).toFixed(1)} MB`,
      pages,
      copies,
      isColor,
      paymentMethod,
      paymentStatus: 'pending', // Pending online payment confirm
      status: 'pending',
      price,
      createdAt: new Date().toISOString(),
      queuePosition: 0,
      estimatedWaitMinutes: 0,
      logs: ['Registration initiated', 'Document loaded successfully', 'Pending digital payment verification'],
      notified: false
    };

    const updatedJobs = [...jobs, newJob];
    const telemetryJobs = updateQueueTelemetry(updatedJobs);
    writeDatabase(telemetryJobs, notifications);

    res.status(201).json(telemetryJobs.find(j => j && j.id === newJob.id));
  } catch (error: any) {
    console.error('Error in POST /api/jobs:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// POST Simulation: Complete payment
app.post('/api/jobs/:id/pay', (req, res) => {
  try {
    const { jobs, notifications } = readDatabase();
    const index = jobs.findIndex(j => j && j.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const job = jobs[index];
    job.paymentStatus = 'completed';
    job.status = 'waiting'; // enters active waiting queue
    job.logs.push(`Payment of ₹${job.price} verified via ${job.paymentMethod.toUpperCase()}`);
    job.logs.push('Added to active printing queue');

    const telemetryJobs = updateQueueTelemetry(jobs);
    
    // Log message notification
    const alert: NotificationMessage = {
      id: 'notif_' + Math.random().toString(36).substring(2, 9),
      jobId: job.id,
      tokenNumber: job.tokenNumber,
      message: `Payment of ₹${job.price} verified. Token ${job.tokenNumber} is now Active in queue.`,
      type: 'success',
      timestamp: new Date().toISOString(),
      read: false
    };
    const updatedNotifs = [alert, ...notifications];

    writeDatabase(telemetryJobs, updatedNotifs);
    res.json(telemetryJobs[index]);
  } catch (error: any) {
    console.error(`Error in POST /api/jobs/${req.params.id}/pay:`, error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// POST Admin update job status
app.post('/api/jobs/:id/status', (req, res) => {
  try {
    const { status, operatorNotes } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'Status is required' });
    }

    const { jobs, notifications } = readDatabase();
    const index = jobs.findIndex(j => j && j.id === req.params.id);

    if (index === -1) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const job = jobs[index];
    job.status = status;
    
    let label = '';
    let alertType: 'info' | 'success' | 'warning' = 'info';
    
    if (status === 'printing') {
      label = 'Printing center sent job to Xerox Printer';
      job.logs.push('Printing process started');
    } else if (status === 'ready_for_pickup') {
      label = 'Job print completed! Ready at the pickup counter.';
      alertType = 'success';
      job.logs.push('Print finished. Packed and stacked for customer pickup.');
    } else if (status === 'completed') {
      label = 'Document picked up and checked.';
      job.logs.push('Verified pickup QR. Job Completed.');
    } else if (status === 'waiting') {
      label = 'Job returned to active queue list.';
      job.logs.push('Queue status reset to waiting');
    }

    if (operatorNotes) {
      job.logs.push(`Staff Note: ${operatorNotes}`);
    }

    const telemetryJobs = updateQueueTelemetry(jobs);

    // Trigger automated notification for student
    const alert: NotificationMessage = {
      id: 'notif_' + Math.random().toString(36).substring(2, 9),
      jobId: job.id,
      tokenNumber: job.tokenNumber,
      message: `Token ${job.tokenNumber} update: ${label}`,
      type: alertType,
      timestamp: new Date().toISOString(),
      read: false
    };

    const updatedNotifs = [alert, ...notifications];
    writeDatabase(telemetryJobs, updatedNotifs);

    res.json(telemetryJobs[index]);
  } catch (error: any) {
    console.error(`Error in POST /api/jobs/${req.params.id}/status:`, error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// POST Trigger custom staff notification to student
app.post('/api/jobs/:id/notify', (req, res) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Notification message is required' });
    }

    const { jobs, notifications } = readDatabase();
    const job = jobs.find(j => j && j.id === req.params.id);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    job.logs.push(`Staff Broadcast: "${message}"`);
    job.notified = true;

    const alert: NotificationMessage = {
      id: 'notif_' + Math.random().toString(36).substring(2, 9),
      jobId: job.id,
      tokenNumber: job.tokenNumber,
      message: `Message from Printer: ${message}`,
      type: 'warning',
      timestamp: new Date().toISOString(),
      read: false
    };

    const updatedNotifs = [alert, ...notifications];
    writeDatabase(jobs, updatedNotifs);

    res.json(job);
  } catch (error: any) {
    console.error(`Error in POST /api/jobs/${req.params.id}/notify:`, error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// POST Verification / scan pickup QR code
app.post('/api/jobs/verify-pickup', (req, res) => {
  try {
    const { tokenNumber } = req.body;
    if (!tokenNumber) {
      return res.status(400).json({ error: 'Token number is required for pickup verification' });
    }

    const { jobs, notifications } = readDatabase();
    const index = jobs.findIndex(j => j && j.tokenNumber && j.tokenNumber.toUpperCase() === tokenNumber.toUpperCase());

    if (index === -1) {
      return res.status(404).json({ error: `Token ${tokenNumber} not found` });
    }

    const job = jobs[index];
    if (job.status === 'completed') {
      return res.status(400).json({ error: `Token ${tokenNumber} was already picked up.` });
    }

    job.status = 'completed';
    job.logs.push('Verified Pickup Code successfully');
    job.logs.push('Job finalized and closed.');

    const telemetryJobs = updateQueueTelemetry(jobs);

    const alert: NotificationMessage = {
      id: 'notif_' + Math.random().toString(36).substring(2, 9),
      jobId: job.id,
      tokenNumber: job.tokenNumber,
      message: `Document collection complete! Hope you enjoyed the Digital Xerox Queue service.`,
      type: 'success',
      timestamp: new Date().toISOString(),
      read: false
    };

    const updatedNotifs = [alert, ...notifications];
    writeDatabase(telemetryJobs, updatedNotifs);

    res.json(telemetryJobs[index]);
  } catch (error: any) {
    console.error('Error in POST /api/jobs/verify-pickup:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// GET Notifications list
app.get('/api/notifications', (req, res) => {
  try {
    const { notifications } = readDatabase();
    res.json(notifications || []);
  } catch (error: any) {
    console.error('Error in GET /api/notifications:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// POST Simulate new high-workload randomized customer print request (Admin convenience tool!)
app.post('/api/jobs/simulate-customer', (req, res) => {
  try {
    const firstNames = ['Arjun', 'Kabir', 'Rohan', 'Neha', 'Divya', 'Ananya', 'Siddharth', 'Aditi', 'Shreya', 'Karan'];
    const lastNames = ['Verma', 'Kumar', 'Kapoor', 'Mehta', 'Sen', 'Grover', 'Rao', 'Iyer', 'Nair', 'Sinha'];
    const documentNames = [
      'Thesis_Draft_V4_Final.docx',
      'AI_ML_Assignment_3.pdf',
      'Economics_Notes_Unit2.pdf',
      'Internship_Report_Signatures.pdf',
      'Hostel_Application_Form.pdf',
      'Event_Poster_Brochure_10C.pdf',
      'Python_CheatSheet_3S.pdf',
      'Circuit_Design_Lab_Output.pdf'
    ];

    const studentName = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
    const fileName = documentNames[Math.floor(Math.random() * documentNames.length)];
    const pages = Math.floor(Math.random() * 25) + 2;
    const copies = Math.floor(Math.random() * 3) + 1;
    const isColor = Math.random() > 0.75; // 25% chance of color
    const paymentMethods: Array<'upi' | 'gpay' | 'phonepe' | 'paytm'> = ['upi', 'gpay', 'phonepe', 'paytm'];
    const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)];

    const { jobs, notifications } = readDatabase();

    let maxTokenVal = 100;
    jobs.forEach(j => {
      if (j && j.tokenNumber) {
        const num = parseInt(j.tokenNumber.replace(/\D/g, ''));
        if (!isNaN(num) && num > maxTokenVal) {
          maxTokenVal = num;
        }
      }
    });
    const tokenNumber = `Q${maxTokenVal + 1}`;
    const pageCost = isColor ? 10 : 2;
    const price = pages * copies * pageCost;

    const newJob: PrintJob = {
      id: 'sim_job_' + Date.now().toString(36),
      tokenNumber,
      studentName,
      studentEmail: `${studentName.toLowerCase().replace(/\s+/g, '')}@university.edu`,
      fileName,
      fileSize: `${((pages * 0.15) + 0.2).toFixed(1)} MB`,
      pages,
      copies,
      isColor,
      paymentMethod,
      paymentStatus: 'completed', // Direct completed payment simulation
      status: 'waiting',          // Immediate join active queue in 'waiting'
      price,
      createdAt: new Date().toISOString(),
      queuePosition: 0,
      estimatedWaitMinutes: 0,
      logs: ['Registration initiated', 'Quick QR Code Scan Access', 'Simulated automated secure payment verified', 'Joined active Xerox queue'],
      notified: false
    };

    const updatedJobs = [...jobs, newJob];
    const telemetryJobs = updateQueueTelemetry(updatedJobs);

    const alert: NotificationMessage = {
      id: 'sim_notif_' + Math.random().toString(36).substring(2, 9),
      jobId: newJob.id,
      tokenNumber,
      message: `Automated Simulation: ${studentName} joined the queue with Token ${tokenNumber}`,
      type: 'success',
      timestamp: new Date().toISOString(),
      read: false
    };

    const updatedNotifs = [alert, ...notifications];
    writeDatabase(telemetryJobs, updatedNotifs);

    res.status(201).json(newJob);
  } catch (error: any) {
    console.error('Error in POST /api/jobs/simulate-customer:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// Reset entire database to default
app.post('/api/reset', (req, res) => {
  try {
    if (fs.existsSync(DATABASE_FILE)) {
      fs.unlinkSync(DATABASE_FILE);
    }
    const reloaded = readDatabase();
    res.json({ message: 'Database reset succeeded', jobs: reloaded.jobs });
  } catch (error: any) {
    console.error('Error in POST /api/reset:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message || String(error) });
  }
});

// Fallback 404 handler for any unhandled /api requests to prevent returning HTML
app.all('/api/*', (req, res) => {
  console.log(`[404 Fallback] Unhandled API request: ${req.method} ${req.originalUrl}`);
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

// Vite Middleware for development hot asset reloading
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);

    // Serve index.html transformed dynamically for Vite fallback routing in development
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      if (url.startsWith('/api')) {
        return next();
      }
      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e: any) {
        vite.ssrFixStacktrace(e);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Digital Xerox Server booting up on port ${PORT}`);
  });
}

// Ensure database file bootstraps with records right away
readDatabase();
startServer();
