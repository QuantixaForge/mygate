require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mygate_clone')
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('Could not connect to MongoDB:', err));

// Schemas
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['Admin', 'Resident', 'Guard', 'ServiceProvider'], required: true },
    flatNumber: { type: String }, // Only for residents
    category: { type: String }, // For ServiceProviders
    familyMembers: { type: Number, default: 0 },
    moveInDate: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

const visitorSchema = new mongoose.Schema({
    name: String,
    purpose: String,
    visitorType: { type: String, enum: ['Guest', 'Delivery', 'Cab', 'ServiceProvider'], default: 'Guest' },
    company: { type: String },
    flatNumber: String,
    status: { type: String, enum: ['Expected', 'Pending', 'Approved', 'Denied', 'Entered', 'Exited'], default: 'Pending' },
    entryTime: { type: Date },
    exitTime: { type: Date },
    expectedDate: { type: Date },
    submittedBy: { type: String },
    passCode: { type: String },
    hasPhoto: { type: Boolean, default: false },
});
const Visitor = mongoose.model('Visitor', visitorSchema);

const blacklistSchema = new mongoose.Schema({
    name: { type: String, required: true },
    reason: { type: String, required: true },
    addedBy: { type: String, required: true },
    addedAt: { type: Date, default: Date.now }
});
const Blacklist = mongoose.model('Blacklist', blacklistSchema);

const parcelSchema = new mongoose.Schema({
    flatNumber: { type: String, required: true },
    deliveryCompany: { type: String, required: true },
    receivedByGuard: { type: String, required: true },
    status: { type: String, enum: ['At Gate', 'Collected'], default: 'At Gate' },
    receivedAt: { type: Date, default: Date.now },
    collectedAt: { type: Date }
});
const Parcel = mongoose.model('Parcel', parcelSchema);

const noticeSchema = new mongoose.Schema({
    title: String,
    content: String,
    type: { type: String, enum: ['Announcement', 'Emergency', 'Event', 'Poll'], default: 'Announcement' },
    author: String,
    createdAt: { type: Date, default: Date.now },
});
const Notice = mongoose.model('Notice', noticeSchema);

const sosAlertSchema = new mongoose.Schema({
    residentUsername: String,
    flatNumber: String,
    status: { type: String, enum: ['Active', 'Resolved'], default: 'Active' },
    createdAt: { type: Date, default: Date.now },
});
const SOSAlert = mongoose.model('SOSAlert', sosAlertSchema);

const complaintSchema = new mongoose.Schema({
    title: String,
    description: String,
    category: { type: String, enum: ['Plumbing', 'Electrical', 'Carpentry', 'Cleaning', 'Other'], required: true },
    residentUsername: String,
    status: { type: String, enum: ['Open', 'In Progress', 'Resolved'], default: 'Open' },
    imageUrl: { type: String }, // Store uploaded photo reference (mocked)
    adminNotes: { type: String },
    createdAt: { type: Date, default: Date.now },
});
const Complaint = mongoose.model('Complaint', complaintSchema);

const maintenanceBillSchema = new mongoose.Schema({
    flatNumber: String,
    amount: Number,
    month: String,
    status: { type: String, enum: ['Paid', 'Unpaid', 'Overdue'], default: 'Unpaid' },
    dueDate: Date,
    paidAt: { type: Date },
    transactionId: { type: String }
});
const MaintenanceBill = mongoose.model('MaintenanceBill', maintenanceBillSchema);

const amenitySchema = new mongoose.Schema({
    resident: String,
    facility: { type: String, enum: ['Clubhouse', 'Swimming Pool', 'Tennis Court', 'Party Hall'] },
    date: Date,
    timeSlot: String,
    amount: Number,
    transactionId: String,
    status: { type: String, enum: ['Pending', 'Confirmed'], default: 'Confirmed' }
});
const Amenity = mongoose.model('Amenity', amenitySchema);

const marketplaceSchema = new mongoose.Schema({
    title: String,
    description: String,
    price: Number,
    seller: String,
    createdAt: { type: Date, default: Date.now },
});
const Marketplace = mongoose.model('Marketplace', marketplaceSchema);

const vehicleSchema = new mongoose.Schema({
    licensePlate: String,
    owner: String,
    flatNumber: String,
    vehicleType: { type: String, enum: ['Car', 'Bike'] },
});
const Vehicle = mongoose.model('Vehicle', vehicleSchema);

// Setup dummy testing framework
const setupDummyData = async () => {
    // Wipe and reset all dummy data for this demo iteration
    await User.deleteMany({});
    await Visitor.deleteMany({});
    await Blacklist.deleteMany({});
    await Parcel.deleteMany({});
    await Notice.deleteMany({});
    await SOSAlert.deleteMany({});
    await Complaint.deleteMany({});
    await MaintenanceBill.deleteMany({});
    await Amenity.deleteMany({});
    await Marketplace.deleteMany({});
    await Vehicle.deleteMany({});

    await User.insertMany([
        { username: 'admin', password: 'password', role: 'Admin' },
        { username: 'guard1', password: 'password', role: 'Guard' },
        { username: 'resident_a102', password: 'password', role: 'Resident', flatNumber: 'A-102', familyMembers: 3 },
        { username: 'resident_b204', password: 'password', role: 'Resident', flatNumber: 'B-204', familyMembers: 2 },
        { username: 'resident_c105', password: 'password', role: 'Resident', flatNumber: 'C-105', familyMembers: 4 },
        { username: 'raju_plumber', password: 'password', role: 'ServiceProvider', category: 'Plumber' },
    ]);

    await MaintenanceBill.insertMany([
        { flatNumber: 'A-102', amount: 3500, month: 'March 2026', status: 'Unpaid', dueDate: new Date('2026-03-15') },
        { flatNumber: 'A-102', amount: 3500, month: 'February 2026', status: 'Overdue', dueDate: new Date('2026-02-15') },
        { flatNumber: 'B-204', amount: 4500, month: 'March 2026', status: 'Paid', dueDate: new Date('2026-03-15'), paidAt: new Date(), transactionId: 'TXN_ABC123' },
        { flatNumber: 'C-105', amount: 3500, month: 'March 2026', status: 'Paid', dueDate: new Date('2026-03-15'), paidAt: new Date(), transactionId: 'TXN_XYZ987' }
    ]);

    await Marketplace.insertMany([
        { title: 'Kids Bicycle (Sparrow)', description: 'Hardly used, perfect condition.', price: 2000, seller: 'resident_a102' },
        { title: 'IKEA Office Chair', description: 'Ergonomic chair, shifting out.', price: 1500, seller: 'resident_b204' },
        { title: 'Sony PlayStation 5', description: 'Includes 2 controllers and 3 games.', price: 35000, seller: 'resident_c105' }
    ]);

    await Vehicle.insertMany([
        { licensePlate: 'KA-01-AB-1234', owner: 'resident_a102', flatNumber: 'A-102', vehicleType: 'Car' },
        { licensePlate: 'MH-02-CD-5678', owner: 'resident_b204', flatNumber: 'B-204', vehicleType: 'Car' },
        { licensePlate: 'TS-09-EF-9012', owner: 'resident_c105', flatNumber: 'C-105', vehicleType: 'Bike' }
    ]);

    await Complaint.insertMany([
        { title: 'Leaking Pipe in Kitchen', description: 'Under sink pipe is leaking rapidly.', category: 'Plumbing', residentUsername: 'resident_a102', status: 'In Progress', imageUrl: 'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?q=80&w=200&auto=format&fit=crop' },
        { title: 'Corridor Light Not Working', description: 'The light near B-wing elevator is fused.', category: 'Electrical', residentUsername: 'resident_b204', status: 'Open' },
        { title: 'Garbage not collected', description: 'Door-to-door collection skipped yesterday.', category: 'Cleaning', residentUsername: 'resident_c105', status: 'Resolved', adminNotes: 'Spoke to municipal vendor.' },
        { title: 'Carpentry - broken door hinges', description: 'Main bedroom door hinges broken', category: 'Carpentry', residentUsername: 'resident_c105', status: 'Open' }
    ]);

    await Visitor.insertMany([
        { name: 'Amazon Delivery', purpose: 'Parcel', visitorType: 'Delivery', company: 'Amazon', flatNumber: 'A-102', status: 'Entered', entryTime: new Date(new Date().setHours(10, 30, 0, 0)), passCode: '112233' },
        { name: 'Rohan Sharma', purpose: 'Friend', visitorType: 'Guest', flatNumber: 'B-204', status: 'Exited', entryTime: new Date(new Date().setHours(14, 0, 0, 0)), exitTime: new Date(new Date().setHours(16, 0, 0, 0)) },
        { name: 'Mukesh (Uber)', purpose: 'Cab', visitorType: 'Cab', company: 'Uber', flatNumber: 'C-105', status: 'Pending' },
        { name: 'Raju Plumber', purpose: 'Fix leak', visitorType: 'ServiceProvider', status: 'Expected', passCode: '554433', flatNumber: 'A-102' },
        { name: 'Swiggy Instamart', purpose: 'Groceries', visitorType: 'Delivery', company: 'Swiggy', flatNumber: 'B-204', status: 'Entered', entryTime: new Date(new Date().setHours(11, 0, 0, 0)) }
    ]);

    await Parcel.insertMany([
        { flatNumber: 'B-204', deliveryCompany: 'Flipkart', receivedByGuard: 'guard1', status: 'At Gate', receivedAt: new Date() },
        { flatNumber: 'C-105', deliveryCompany: 'Myntra', receivedByGuard: 'guard1', status: 'Collected', receivedAt: new Date(Date.now() - 86400000), collectedAt: new Date() }
    ]);

    await Notice.insertMany([
        { title: 'Swimming Pool Maintenance', content: 'Pool will be closed for cleaning this Tuesday from 8AM to 4PM.', type: 'Announcement', author: 'Admin' },
        { title: 'Upcoming Holi Celebration', content: 'Join us at the clubhouse for colored festivities! Food stalls will be arranged.', type: 'Event', author: 'Admin' }
    ]);

    await Blacklist.insertMany([
        { name: 'Ramesh', reason: 'Misbehavior with guards', addedBy: 'admin', addedAt: new Date() }
    ]);

    await SOSAlert.insertMany([
        { residentUsername: 'resident_c105', flatNumber: 'C-105', status: 'Resolved', createdAt: new Date(Date.now() - 86400000) }
    ]);

    await Amenity.insertMany([
        { resident: 'resident_b204', facility: 'Clubhouse', date: new Date('2026-03-10'), timeSlot: '18:00 - 20:00', amount: 500, status: 'Confirmed', transactionId: 'AMN_XYZZ123' },
        { resident: 'resident_a102', facility: 'Tennis Court', date: new Date('2026-03-05'), timeSlot: '07:00 - 08:00', amount: 0, status: 'Confirmed', transactionId: 'FREE' }
    ]);

    console.log('Massive Dummy Data injected to all schemas for robust visualization!');
};
setupDummyData();

// --- Auth Routes ---
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        const user = await User.findOne({ username, password });
        if (user) res.json(user);
        else res.status(401).json({ error: 'Invalid credentials' });
    } catch (e) { res.status(500).json({ error: 'Server error' }); }
});

// --- Generic Helpers ---
const createGetRoute = (endpoint, Model) => {
    app.get(endpoint, async (req, res) => {
        try { res.json(await Model.find().sort({ _id: -1 })); }
        catch (error) { res.status(500).json({ error: 'Server error' }); }
    });
};

createGetRoute('/api/service_providers', User); // For Service Providers
createGetRoute('/api/visitors', Visitor);
createGetRoute('/api/blacklist', Blacklist);
createGetRoute('/api/parcels', Parcel);
createGetRoute('/api/notices', Notice);
createGetRoute('/api/sos', SOSAlert);
createGetRoute('/api/complaints', Complaint);
createGetRoute('/api/maintenance', MaintenanceBill);
createGetRoute('/api/amenities', Amenity);
createGetRoute('/api/marketplace', Marketplace);
createGetRoute('/api/vehicles', Vehicle);


// --- Visitor Routes ---
app.post('/api/visitors', async (req, res) => {
    try {
        const visitorData = req.body;

        // Check Blacklist
        const isBlacklisted = await Blacklist.findOne({ name: { $regex: new RegExp(`^${visitorData.name}$`, 'i') } });
        if (isBlacklisted && visitorData.status !== 'Expected') {
            return res.status(403).json({ error: `VISITOR BLACKLISTED: ${isBlacklisted.reason}` });
        }

        if (visitorData.status === 'Expected') visitorData.passCode = Math.floor(100000 + Math.random() * 900000).toString();
        const newVisitor = new Visitor(visitorData);
        await newVisitor.save();
        res.status(201).json(newVisitor);
    } catch (error) { res.status(500).json({ error: 'Server error adding visitor' }); }
});
app.put('/api/visitors/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        const updateData = { status };
        if (status === 'Entered') updateData.entryTime = new Date();
        if (status === 'Exited') updateData.exitTime = new Date();
        res.json(await Visitor.findByIdAndUpdate(req.params.id, updateData, { new: true }));
    } catch (error) { res.status(500).json({ error: 'Server error updating visitor form' }); }
});
app.post('/api/visitors/verify_passcode', async (req, res) => {
    try {
        const { passCode } = req.body;
        const visitor = await Visitor.findOne({ passCode, status: 'Expected' });
        if (visitor) {
            const isBlacklisted = await Blacklist.findOne({ name: { $regex: new RegExp(`^${visitor.name}$`, 'i') } });
            if (isBlacklisted) return res.status(403).json({ error: `VISITOR BLACKLISTED: ${isBlacklisted.reason}` });
            visitor.status = 'Entered';
            visitor.entryTime = new Date();
            await visitor.save();
            res.json({ message: 'Pass code verified and entry logged!', visitor });
        } else res.status(400).json({ error: 'Invalid Passcode or pass code already used' });
    } catch (e) { res.status(500).json({ error: 'Server error during passcode verification' }); }
});

// --- Blacklist & Parcels ---
app.post('/api/blacklist', async (req, res) => {
    try { const doc = new Blacklist(req.body); await doc.save(); res.status(201).json(doc); } catch (e) { }
});
app.delete('/api/blacklist/:id', async (req, res) => {
    try { await Blacklist.findByIdAndDelete(req.params.id); res.json({ success: true }); } catch (e) { }
});

app.post('/api/parcels', async (req, res) => {
    try { const doc = new Parcel(req.body); await doc.save(); res.status(201).json(doc); } catch (e) { }
});
app.put('/api/parcels/:id/collect', async (req, res) => {
    try { res.json(await Parcel.findByIdAndUpdate(req.params.id, { status: 'Collected', collectedAt: new Date() }, { new: true })); } catch (e) { }
});


// --- Maintenance Payment ---
app.post('/api/maintenance/pay/:id', async (req, res) => {
    try {
        // Auto-calculate late fee if overdue logically (simulated penalty +100 INR per day overdue)
        const mockTxnId = 'TXN_' + Math.random().toString(36).substr(2, 9).toUpperCase();

        const bill = await MaintenanceBill.findById(req.params.id);
        const overdueDays = Math.max(0, Math.floor((new Date() - new Date(bill.dueDate)) / (1000 * 60 * 60 * 24)));
        const finalAmount = bill.amount + (overdueDays * 50); // 50 penalty

        const updated = await MaintenanceBill.findByIdAndUpdate(req.params.id, {
            status: 'Paid',
            paidAt: new Date(),
            amount: finalAmount,
            transactionId: mockTxnId
        }, { new: true });

        res.json(updated);
    } catch (e) { res.status(500).json({ error: 'Server payment error' }); }
});

// --- Complaints & Helpdesk with Add Notes ---
app.post('/api/complaints', async (req, res) => {
    try { const newComplaint = new Complaint(req.body); await newComplaint.save(); res.status(201).json(newComplaint); } catch (error) { }
});
app.put('/api/complaints/:id/status', async (req, res) => {
    try { res.json(await Complaint.findByIdAndUpdate(req.params.id, { status: req.body.status, adminNotes: req.body.adminNotes }, { new: true })); } catch (error) { }
});


// --- Dashboard Stats ---
app.get('/api/dashboard/stats', async (req, res) => {
    try {
        const activeAlerts = await SOSAlert.countDocuments({ status: 'Active' });
        const openComplaints = await Complaint.countDocuments({ status: { $ne: 'Resolved' } });
        const walkinsToday = await Visitor.countDocuments({ entryTime: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } });
        const unpaidBills = await MaintenanceBill.countDocuments({ status: { $ne: 'Paid' } });

        // Sum revenue
        const result = await MaintenanceBill.aggregate([{ $match: { status: 'Paid' } }, { $group: { _id: null, total: { $sum: "$amount" } } }]);
        const revenue = result.length > 0 ? result[0].total : 0;

        // Chart Data
        const complaintsByCategory = await Complaint.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]);
        const visitorsByType = await Visitor.aggregate([{ $group: { _id: "$visitorType", count: { $sum: 1 } } }]);
        const paymentStatus = await MaintenanceBill.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);

        res.json({
            activeAlerts, openComplaints, walkinsToday, unpaidBills, revenue,
            complaintsByCategory, visitorsByType, paymentStatus
        });
    } catch (error) { res.status(500).json({ error: 'Server error' }); }
});


// Misc generic Posts
app.post('/api/notices', async (req, res) => { try { const doc = new Notice(req.body); await doc.save(); res.status(201).json(doc); } catch (e) { } });
app.post('/api/sos', async (req, res) => { try { const alert = new SOSAlert(req.body); await alert.save(); res.status(201).json(alert); } catch (error) { } });
app.put('/api/sos/:id', async (req, res) => { try { res.json(await SOSAlert.findByIdAndUpdate(req.params.id, { status: 'Resolved' }, { new: true })); } catch (error) { } });

app.post('/api/amenities', async (req, res) => {
    try {
        // Mock payment process for Amenities
        const doc = new Amenity({ ...req.body, transactionId: 'AMN_' + Math.random().toString(36).substr(2, 6).toUpperCase() });
        await doc.save();
        res.status(201).json(doc);
    } catch (e) { }
});
app.post('/api/marketplace', async (req, res) => { try { const doc = new Marketplace(req.body); await doc.save(); res.status(201).json(doc); } catch (e) { } });

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
