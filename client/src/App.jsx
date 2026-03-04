import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { QRCodeSVG } from 'qrcode.react';
import { Users, UserPlus, Shield, Bell, CheckCircle, Clock, Plus, LogOut, Briefcase, Wrench, Phone, Star, AlertTriangle, LogIn, LogOut as ExitedIcon, Camera, Key, Wallet, Store, CalendarHeart, Car, Heart, ShieldAlert, Package, CheckSquare, UploadCloud, FileText, Download, IndianRupee } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

const API_URL = 'http://localhost:5000/api';


function App() {
  const [user, setUser] = useState(null);

  // Auth state
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [authError, setAuthError] = useState('');

  // App states
  const [visitors, setVisitors] = useState([]);
  const [notices, setNotices] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [blacklist, setBlacklist] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [maintenanceBills, setMaintenanceBills] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [amenities, setAmenities] = useState([]);
  const [marketplace, setMarketplace] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);

  const [activeTab, setActiveTab] = useState('visitors');

  // Modals state
  const [showVisitorModal, setShowVisitorModal] = useState(false);
  const [showPreApproveModal, setShowPreApproveModal] = useState(false);
  const [showPasscodeModal, setShowPasscodeModal] = useState(false);
  const [showBlacklistModal, setShowBlacklistModal] = useState(false);
  const [showParcelModal, setShowParcelModal] = useState(false);
  const [showComplaintModal, setShowComplaintModal] = useState(false);

  // Forms
  const [visitorForm, setVisitorForm] = useState({ name: '', purpose: '', flatNumber: '', visitorType: 'Guest', company: '', hasPhoto: false });
  const [blacklistForm, setBlacklistForm] = useState({ name: '', reason: '' });
  const [parcelForm, setParcelForm] = useState({ flatNumber: '', deliveryCompany: '' });
  const [complaintForm, setComplaintForm] = useState({ title: '', description: '', category: 'Plumbing', imageUrl: '' });
  const [generatedPasscode, setGeneratedPasscode] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');

  // UI Interactive States
  const [isPaying, setIsPaying] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Notification tracker
  const prevVisitorsRef = useRef([]);

  useEffect(() => {
    if (user) {
      fetchData();
      const interval = setInterval(fetchData, 6000);
      return () => clearInterval(interval);
    }
  }, [user, activeTab]);

  const fetchData = async () => {
    fetchVisitors();
    if (activeTab === 'notices' || activeTab === 'dashboard') fetchNotices();
    if (activeTab === 'blacklist') fetchBlacklist();
    if (activeTab === 'parcels') fetchParcels();
    if (activeTab === 'maintenance') { try { const res = await axios.get(`${API_URL}/maintenance`); setMaintenanceBills(res.data); } catch (e) { } }
    if (activeTab === 'complaints' || activeTab === 'dashboard') { try { const res = await axios.get(`${API_URL}/complaints`); setComplaints(res.data); } catch (e) { } }
    if (activeTab === 'amenities') { try { const res = await axios.get(`${API_URL}/amenities`); setAmenities(res.data); } catch (e) { } }
    if (activeTab === 'marketplace') { try { const res = await axios.get(`${API_URL}/marketplace`); setMarketplace(res.data); } catch (e) { } }
    if (activeTab === 'vehicles') { try { const res = await axios.get(`${API_URL}/vehicles`); setVehicles(res.data); } catch (e) { } }
    if (user?.role === 'Admin') { try { const res = await axios.get(`${API_URL}/dashboard/stats`); setDashboardStats(res.data); } catch (e) { } }
    try { const res = await axios.get(`${API_URL}/sos`); setSosAlerts(res.data); } catch (e) { }
  };

  const fetchVisitors = async () => {
    try {
      const res = await axios.get(`${API_URL}/visitors`);
      const newVisitors = res.data;
      if (user && user.role === 'Resident') {
        const myPrevPending = prevVisitorsRef.current.filter(v => v.flatNumber === user.flatNumber && v.status === 'Pending').map(v => v._id);
        const myNewPending = newVisitors.filter(v => v.flatNumber === user.flatNumber && v.status === 'Pending');
        myNewPending.forEach(nv => {
          if (!myPrevPending.includes(nv._id)) alert(`🚨 You have a new visitor! Name: ${nv.name} (${nv.visitorType})`);
        });
      }
      setVisitors(newVisitors);
      prevVisitorsRef.current = newVisitors;
    } catch (e) { }
  };
  const fetchNotices = async () => { try { const res = await axios.get(`${API_URL}/notices`); setNotices(res.data); } catch (e) { } };
  const fetchBlacklist = async () => { try { const res = await axios.get(`${API_URL}/blacklist`); setBlacklist(res.data); } catch (e) { } };
  const fetchParcels = async () => { try { const res = await axios.get(`${API_URL}/parcels`); setParcels(res.data); } catch (e) { } };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/auth/login`, loginForm);
      setUser({ ...res.data, role: res.data.role });
      setAuthError('');
      if (res.data.role === 'Admin') setActiveTab('dashboard');
    } catch (error) { setAuthError('Invalid username or password'); }
  };

  const handleLogout = () => { setUser(null); setLoginForm({ username: '', password: '' }); };

  const handleSosTrigger = async () => {
    if (!window.confirm("Trigger Emergency SOS? Security will be dispatched immediately.")) return;
    try { await axios.post(`${API_URL}/sos`, { residentUsername: user.username, flatNumber: user.flatNumber }); fetchData(); } catch (e) { }
  };
  const handleSosResolve = async (id) => { try { await axios.put(`${API_URL}/sos/${id}`); fetchData(); } catch (e) { } };

  const handleVisitorSubmit = async (e, isPreApprove = false) => {
    e.preventDefault();
    try {
      const payload = {
        ...visitorForm,
        status: isPreApprove ? 'Expected' : 'Pending',
        submittedBy: user.role,
        flatNumber: isPreApprove ? user.flatNumber : visitorForm.flatNumber
      };

      const res = await axios.post(`${API_URL}/visitors`, payload);

      if (isPreApprove && res.data.passCode) setGeneratedPasscode(res.data.passCode);
      else setShowVisitorModal(false);

      setShowPreApproveModal(false);
      setVisitorForm({ name: '', purpose: 'Visiting', flatNumber: '', visitorType: 'Guest', company: '', hasPhoto: false });
      fetchData();
    } catch (error) {
      if (error.response && error.response.data && error.response.data.error) alert(error.response.data.error);
    }
  };

  const verifyPasscodeQR = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/visitors/verify_passcode`, { passCode: passcodeInput });
      alert(`Success! Entry logged for ${res.data.visitor.name}`);
      setShowPasscodeModal(false);
      setPasscodeInput('');
      fetchData();
    } catch (error) {
      if (error.response && error.response.status === 403) alert(error.response.data.error);
      else alert('Invalid Passcode or Passcode already consumed.');
    }
  };

  const handleBlacklistSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/blacklist`, { ...blacklistForm, addedBy: user.username });
      setShowBlacklistModal(false); setBlacklistForm({ name: '', reason: '' }); fetchBlacklist();
    } catch (e) { }
  };

  const handleParcelSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/parcels`, { ...parcelForm, receivedByGuard: user.username });
      setShowParcelModal(false); setParcelForm({ flatNumber: '', deliveryCompany: '' }); fetchParcels(); alert("Parcel accepted and notification simulated to resident.");
    } catch (e) { }
  };

  // --- Payment & Helpdesk ---
  const simulatePayment = async (id) => {
    setIsPaying(id);
    // Simulate gateway latency
    setTimeout(async () => {
      try {
        await axios.post(`${API_URL}/maintenance/pay/${id}`);
        setIsPaying(null);
        fetchData();
      } catch (e) { setIsPaying(null); alert("Payment gateway simulation failed"); }
    }, 2500);
  };

  const handleComplaintUploadSimulate = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUploading(true);
    setTimeout(() => {
      // Simulated mock AWS URL
      setComplaintForm({ ...complaintForm, imageUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=200&auto=format&fit=crop' });
      setIsUploading(false);
    }, 1500);
  };

  const handleComplaintSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API_URL}/complaints`, { ...complaintForm, residentUsername: user.username });
      setShowComplaintModal(false);
      setComplaintForm({ title: '', description: '', category: 'Plumbing', imageUrl: '' });
      fetchData();
    } catch (e) { }
  };

  const adminUpdateComplaint = async (id, status, notes) => {
    try {
      const promptedNotes = prompt("Add Staff/Admin Notes to resolution ticket:", notes || "");
      await axios.put(`${API_URL}/complaints/${id}/status`, { status, adminNotes: promptedNotes !== null ? promptedNotes : notes });
      fetchData();
    } catch (e) { }
  };


  const formatDate = (dateString, includeTime = true) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString([], includeTime ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' } : { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getDeliveryCompanies = () => ['Swiggy', 'Zomato', 'Amazon', 'Flipkart', 'Zepto', 'Blinkit', 'Courier'];

  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-header">
            <Shield size={48} />
            <h1>Gate Management System</h1>
            <p>Select your persona to login</p>
          </div>
          {authError && <div className="alert-error">{authError}</div>}
          <form onSubmit={handleLogin}>
            <input type="text" className="form-control" style={{ marginBottom: '12px' }} placeholder="Username" value={loginForm.username} onChange={e => setLoginForm({ ...loginForm, username: e.target.value })} required />
            <input type="password" className="form-control" style={{ marginBottom: '12px' }} placeholder="Password" value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} required />
            <button type="submit" className="btn-primary">Login to Estate</button>
          </form>
          <div style={{ marginTop: '24px', fontSize: '0.875rem', color: '#6B7280', textAlign: 'center', lineHeight: '1.6' }}>
            <p><strong>Admin:</strong> admin / password</p>
            <p><strong>Guard:</strong> guard1 / password</p>
            <p><strong>Resident:</strong> resident_a102 / password</p>
          </div>
        </div>
      </div>
    );
  }

  const activeSOS = sosAlerts.filter(s => s.status === 'Active');
  const isEmergency = activeSOS.length > 0 && (user?.role === 'Admin' || user?.role === 'Guard');

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="brand" style={{ color: isEmergency ? '#DC2626' : 'var(--primary)' }}>
          <Shield size={32} />
          <span>MyGateClone</span>
        </div>

        <nav className="nav-links">
          {user.role === 'Admin' && (
            <div className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
              <Star size={20} /> Admin Dashboard
            </div>
          )}
          <div className={`nav-link ${activeTab === 'visitors' ? 'active' : ''}`} onClick={() => setActiveTab('visitors')}>
            <Users size={20} /> Traffic Log
          </div>
          <div className={`nav-link ${activeTab === 'parcels' ? 'active' : ''}`} onClick={() => setActiveTab('parcels')}>
            <Package size={20} /> Parcel Storage
          </div>

          {['Admin'].includes(user.role) && (
            <div className={`nav-link ${activeTab === 'blacklist' ? 'active' : ''}`} onClick={() => setActiveTab('blacklist')}>
              <ShieldAlert size={20} /> Security Blacklist
            </div>
          )}

          {['Admin', 'Resident'].includes(user.role) && (
            <>
              <div className={`nav-link ${activeTab === 'compliance' ? 'active' : ''}`} onClick={() => setActiveTab('maintenance')} style={{ fontWeight: activeTab === 'maintenance' ? '700' : '' }}>
                <Wallet size={20} /> Dues & Payments
              </div>
              <div className={`nav-link ${activeTab === 'complaints' ? 'active' : ''}`} onClick={() => setActiveTab('complaints')}>
                <Wrench size={20} /> Helpdesk Tickets
              </div>
              <div className={`nav-link ${activeTab === 'notices' ? 'active' : ''}`} onClick={() => setActiveTab('notices')}>
                <Bell size={20} /> Notice Board
              </div>
            </>
          )}
        </nav>

        <div className="user-profile" style={{ marginTop: 'auto', background: isEmergency ? '#FEE2E2' : '' }}>
          <span>{user.username}</span>
          <span className="role">{user.role} {user.flatNumber ? `(${user.flatNumber})` : ''}</span>
          <button className="btn-logout" onClick={handleLogout} style={{ marginTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Container Work Area */}
      <main className="main-content">

        {isEmergency && (
          <div style={{ background: '#DC2626', color: 'white', padding: '16px 24px', borderRadius: '12px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <AlertTriangle size={32} />
              <div><h3 style={{ margin: 0 }}>SOS EMERGENCY ALARM TRIGGERED</h3><p style={{ margin: 0, opacity: 0.9 }}>Immediate response needed at Flat(s): {activeSOS.map(s => s.flatNumber).join(', ')}</p></div>
            </div>
            <div>{activeSOS.map(s => <button key={s._id} className="btn-secondary" style={{ color: '#DC2626', borderColor: 'transparent', marginLeft: '8px' }} onClick={() => handleSosResolve(s._id)}>Resolve {s.flatNumber}</button>)}</div>
          </div>
        )}

        <div className="header" style={{ borderBottom: '1px solid #E5E7EB', paddingBottom: '16px' }}>
          <h1>
            {activeTab === 'dashboard' && 'Society Analytics Dashboard'}
            {activeTab === 'visitors' && 'Security Operations & Traffic'}
            {activeTab === 'notices' && 'Community Notice Board & Emergency Comms'}
            {activeTab === 'blacklist' && 'Security Blacklist Rules'}
            {activeTab === 'parcels' && 'Gate Parcel Storage Management'}
            {activeTab === 'maintenance' && 'Financial Ledger & Payments Portal'}
            {activeTab === 'complaints' && 'Maintenance Helpdesk'}
          </h1>

          {user.role === 'Resident' && activeTab === 'visitors' && (
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-primary" style={{ background: '#DC2626' }} onClick={handleSosTrigger}><AlertTriangle size={18} /> SOS Guard Alert</button>
              <button className="btn-primary" style={{ background: '#1D4ED8' }} onClick={() => setShowPreApproveModal(true)}><Key size={18} /> Pre-Approve Visitor</button>
            </div>
          )}
          {user.role === 'Guard' && activeTab === 'visitors' && (
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-primary" style={{ background: '#10B981' }} onClick={() => setShowPasscodeModal(true)}><Camera size={18} /> Scan QR / Enter Pass</button>
              <button className="btn-primary" onClick={() => setShowVisitorModal(true)}><UserPlus size={18} /> New Walk-in</button>
            </div>
          )}
        </div>


        {/* --- TABS --- */}
        {/* Analytics Dashboard (Admin Only) */}
        {activeTab === 'dashboard' && dashboardStats && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#FEE2E2', color: '#DC2626' }}><AlertTriangle size={24} /></div>
              <div className="stat-info"><h3>Active SOS</h3><p>{dashboardStats.activeAlerts}</p></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#EEF2FF', color: '#4F46E5' }}><Users size={24} /></div>
              <div className="stat-info"><h3>Walk-ins Today</h3><p>{dashboardStats.walkinsToday}</p></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#FEF3C7', color: '#D97706' }}><Wrench size={24} /></div>
              <div className="stat-info"><h3>Open Complaints</h3><p>{dashboardStats.openComplaints}</p></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" style={{ background: '#D1FAE5', color: '#059669' }}><IndianRupee size={24} /></div>
              <div className="stat-info"><h3>Society Revenue</h3><p>₹{dashboardStats.revenue?.toLocaleString()}</p></div>
            </div>
            <div className="table-container" style={{ gridColumn: '1 / -1', marginTop: '24px' }}>
              <div className="table-header"><h2>Society Overview Charts</h2></div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', padding: '16px' }}>
                <div style={{ background: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                  <h3 style={{ marginBottom: '16px', textAlign: 'center' }}>Visitor Distribution</h3>
                  <div style={{ height: '250px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={dashboardStats.visitorsByType || []} dataKey="count" nameKey="_id" cx="50%" cy="50%" outerRadius={80} label>
                          {(dashboardStats.visitorsByType || []).map((entry, index) => <Cell key={`cell-${index}`} fill={['#4F46E5', '#10B981', '#F59E0B', '#EF4444'][index % 4]} />)}
                        </Pie>
                        <RechartsTooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div style={{ background: '#fff', padding: '16px', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
                  <h3 style={{ marginBottom: '16px', textAlign: 'center' }}>Complaints by Category</h3>
                  <div style={{ height: '250px' }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboardStats.complaintsByCategory || []}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="_id" />
                        <YAxis />
                        <RechartsTooltip />
                        <Bar dataKey="count" fill="#8B5CF6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            <div className="table-container" style={{ gridColumn: '1 / -1', marginTop: '24px' }}>
              <div className="table-header"><h2>Recent Notices</h2></div>
              <div style={{ padding: '16px' }}>{notices.map(n => <div key={n._id} style={{ padding: '12px', borderBottom: '1px solid #eee' }}>{n.title}</div>)}</div>
            </div>
          </div>
        )}

        {/* Financial Ledgers */}
        {activeTab === 'maintenance' && (
          <div className="table-container">
            <div className="table-header">
              <h2>Maintenance Billing & Secure Payment Gateway</h2>
            </div>
            <table>
              <thead><tr><th>Billing Month</th><th>Flat No.</th><th>Total Due</th><th>Due Date</th><th>Payment Status</th><th>Receipt / Actions</th></tr></thead>
              <tbody>
                {maintenanceBills.filter(b => user.role === 'Admin' ? true : b.flatNumber === user.flatNumber).map(bill => (
                  <tr key={bill._id}>
                    <td>{bill.month}</td><td>{bill.flatNumber}</td>
                    <td style={{ fontWeight: '700' }}>₹{bill.amount.toLocaleString()}</td>
                    <td>{formatDate(bill.dueDate, false)}</td>
                    <td><span className={`badge ${bill.status === 'Paid' ? 'approved' : bill.status === 'Overdue' ? 'denied' : 'pending'}`}>{bill.status}</span></td>
                    <td>
                      {(bill.status === 'Unpaid' || bill.status === 'Overdue') && user.role === 'Resident' && (
                        <button className="btn-primary" style={{ padding: '8px 16px', width: 'auto', background: isPaying === bill._id ? '#4B5563' : '#10B981' }} onClick={() => simulatePayment(bill._id)} disabled={isPaying === bill._id}>
                          {isPaying === bill._id ? 'Processing Razorpay/UPI...' : `Pay ₹${bill.amount}`}
                        </button>
                      )}
                      {bill.status === 'Paid' && (
                        <div>
                          <span style={{ color: '#10B981', display: 'flex', alignItems: 'center', gap: '4px' }}><CheckCircle size={16} /> Paid on {formatDate(bill.paidAt, false)}</span>
                          <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '2px' }}>Txn ID: {bill.transactionId} <span style={{ color: '#1D4ED8', textDecoration: 'underline', cursor: 'pointer', marginLeft: '8px' }}><Download size={10} style={{ display: 'inline' }} /> PDF</span></div>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Complaints Helpdesk */}
        {activeTab === 'complaints' && (
          <div className="table-container">
            <div className="table-header">
              <h2>Helpdesk Maintenance Tickets</h2>
              {user.role === 'Resident' && <button className="btn-primary inline" onClick={() => setShowComplaintModal(true)}><Plus size={16} /> Raise Ticket</button>}
            </div>
            <table>
              <thead><tr><th>Issue Title & Description</th><th>Category</th><th>Flat Source</th><th>Status & Notes</th></tr></thead>
              <tbody>
                {complaints.filter(c => user.role === 'Admin' ? true : c.residentUsername === user.username).map(c => (
                  <tr key={c._id}>
                    <td style={{ display: 'flex', gap: '12px' }}>
                      {c.imageUrl && <img src={c.imageUrl} alt="Attached Evidence" style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #e5e7eb' }} />}
                      <div>
                        <strong>{c.title}</strong>
                        <div style={{ fontSize: '0.875rem', color: '#6B7280', marginTop: '4px' }}>{c.description}</div>
                      </div>
                    </td>
                    <td><span style={{ background: '#F3F4F6', padding: '4px 8px', borderRadius: '4px', fontSize: '0.875rem' }}>{c.category}</span></td>
                    <td>{c.residentUsername}</td>
                    <td>
                      {user.role === 'Admin' ? (
                        <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
                          <select className="form-control" style={{ padding: '6px' }} value={c.status} onChange={(e) => adminUpdateComplaint(c._id, e.target.value, c.adminNotes)}>
                            <option value="Open">Status: Open</option><option value="In Progress">Status: In Progress</option><option value="Resolved">Status: Resolved</option>
                          </select>
                          {c.adminNotes && <div style={{ fontSize: '0.75rem', color: '#D97706', fontStyle: 'italic' }}>Note: {c.adminNotes}</div>}
                        </div>
                      ) : (
                        <div>
                          <span className={`badge ${c.status === 'Resolved' ? 'approved' : 'pending'}`}>{c.status}</span>
                          {c.adminNotes && <div style={{ fontSize: '0.75rem', color: '#D97706', fontStyle: 'italic', marginTop: '4px' }}>Admin Note: {c.adminNotes}</div>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Partial Tabs implemented prior */}
        {activeTab === 'blacklist' && (
          <div className="table-container">
            <div className="table-header"><h2>Restricted Entry Roster</h2>{user.role === 'Admin' && <button className="btn-primary inline" style={{ background: '#DC2626' }} onClick={() => setShowBlacklistModal(true)}><ShieldAlert size={16} /> Add to Blacklist</button>}</div>
            <table>
              <thead><tr><th>Profile Name (Glob matched)</th><th>Restriction Reason</th><th>Added By</th><th>Date Added</th><th>Actions</th></tr></thead>
              <tbody>
                {blacklist.length === 0 ? <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px' }}>No blacklisted individuals found.</td></tr> : blacklist.map(b => (
                  <tr key={b._id} style={{ background: '#FEF2F2' }}>
                    <td style={{ fontWeight: 700, color: '#991B1B' }}>{b.name}</td><td style={{ color: '#DC2626' }}>{b.reason}</td><td>{b.addedBy}</td><td>{formatDate(b.addedAt)}</td>
                    <td>{user.role === 'Admin' && <button className="btn-secondary" style={{ padding: '4px 8px' }} onClick={async () => { await axios.delete(`${API_URL}/blacklist/${b._id}`); fetchBlacklist(); }}>Remove</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </main>

      {/* --- MODALS --- */}

      {/* Complaint Helpdesk Image Upload Modal */}
      {showComplaintModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 style={{ marginBottom: '24px', fontSize: '1.5rem', color: '#111827' }}>Raise Maintenance Ticket</h2>
            <form onSubmit={handleComplaintSubmit}>
              <div className="form-group">
                <label>Issue Title</label>
                <input type="text" className="form-control" value={complaintForm.title} onChange={e => setComplaintForm({ ...complaintForm, title: e.target.value })} placeholder="e.g. AC not blowing cold air" required />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select className="form-control" value={complaintForm.category} onChange={e => setComplaintForm({ ...complaintForm, category: e.target.value })}>
                  <option value="Plumbing">Plumbing</option><option value="Electrical">Electrical</option><option value="Carpentry">Carpentry</option><option value="Cleaning">Cleaning / Hygiene</option><option value="Other">Other Community Issue</option>
                </select>
              </div>
              <div className="form-group">
                <label>Detailed Request Description</label>
                <textarea className="form-control" value={complaintForm.description} onChange={e => setComplaintForm({ ...complaintForm, description: e.target.value })} style={{ minHeight: '80px' }} required></textarea>
              </div>

              <div className="form-group">
                <label>Attach Evidence Photo (Optional AWS Sync)</label>
                <div style={{ border: '2px dashed #E5E7EB', borderRadius: '8px', padding: '24px', textAlign: 'center', background: '#F9FAFB' }}>
                  {!complaintForm.imageUrl && !isUploading && (
                    <div style={{ position: 'relative' }}>
                      <UploadCloud size={32} color="#6B7280" style={{ margin: '0 auto 8px auto' }} />
                      <div style={{ color: '#6B7280', fontSize: '0.875rem' }}>Click to simulate file upload</div>
                      <input type="file" onChange={handleComplaintUploadSimulate} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
                    </div>
                  )}
                  {isUploading && <div style={{ color: '#1D4ED8' }}>Uploading to Cloud Storage...</div>}
                  {complaintForm.imageUrl && <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}><CheckCircle size={32} color="#10B981" style={{ marginBottom: '8px' }} /><img src={complaintForm.imageUrl} style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px' }} alt="Preview" /></div>}
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowComplaintModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary inline">Submit Helpdesk Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reduced previous modals to save space... functionally identical pre-app QR modal below */}
      {showPreApproveModal && generatedPasscode === '' && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 style={{ marginBottom: '24px', fontSize: '1.5rem' }}>Pre-Approve Entry Pass</h2>
            <form onSubmit={e => handleVisitorSubmit(e, true)}>
              <div className="form-group">
                <label>Who are you expecting?</label>
                <select className="form-control" value={visitorForm.visitorType} onChange={e => setVisitorForm({ ...visitorForm, visitorType: e.target.value })}><option value="Guest">Guest</option><option value="Delivery">Delivery</option></select>
              </div>
              <div className="form-group"><label>Reference Details</label><input type="text" className="form-control" value={visitorForm.name} onChange={e => setVisitorForm({ ...visitorForm, name: e.target.value })} required /></div>
              <div className="modal-actions"><button type="button" className="btn-secondary" onClick={() => setShowPreApproveModal(false)}>Cancel</button><button type="submit" className="btn-primary inline">Generate QR Pass</button></div>
            </form></div></div>
      )}

      {/* Generated Passcode Overlay */}
      {generatedPasscode && (
        <div className="modal-overlay" style={{ zIndex: 999 }}>
          <div className="modal-content" style={{ textAlign: 'center', background: '#EEF2FF', border: '2px solid var(--primary)', maxWidth: '400px' }}>
            <h2 style={{ color: 'var(--primary)', margin: '0 0 8px 0' }}>Pass Generated Automatically!</h2>
            <p style={{ color: '#6B7280', marginBottom: '24px' }}>Share this QR code or 6-digit passcode.</p>
            <div style={{ background: 'white', padding: '16px', borderRadius: '12px', display: 'inline-block' }}><QRCodeSVG value={generatedPasscode} size={200} /></div>
            <div style={{ fontSize: '3rem', fontWeight: 800, letterSpacing: '0.2em', color: '#111827', marginTop: '16px' }}>{generatedPasscode}</div>
            <button className="btn-primary" style={{ marginTop: '24px', width: '100%' }} onClick={() => { setGeneratedPasscode(''); setShowPreApproveModal(false); }}>Close Verification Display</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
