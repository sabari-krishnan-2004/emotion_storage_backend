const express = require('express');
const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const { loginOrRegister } = require('./userManager');

const app = express();
app.use(express.json());

// 1. Cloudinary Setup
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// 2. Multer Setup (Memory storage keeps files off your local disk)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// MIDDLEWARE: Authenticate Token
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) return res.status(401).json({ error: 'Access Denied: No Token Provided' });

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid Token' });
        req.user = user; // user contains { phone, username, iat }
        next();
    });
}

// 3. Auth Routes
app.post('/auth/login', (req, res) => {
    const { phone, username } = req.body;
    if (!phone || !username) {
        return res.status(400).json({ error: 'Phone and username are required.' });
    }

    try {
        const { user, isNew } = loginOrRegister(phone, username);
        // Create Token
        const token = jwt.sign(
            { phone: user.phone, username: user.username },
            process.env.JWT_SECRET
        );
        res.json({ message: isNew ? 'User registered' : 'Login successful', token, user });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// 4. The Upload Route (Authenticated)
app.post('/upload', authenticateToken, upload.single('image'), async (req, res) => {
    try {
        const { emotion } = req.body;
        const { phone, username } = req.user; // TRUSTED from token

        // Validate if file exists
        if (!req.file) return res.status(400).send('No image uploaded.');

        // Construct the Hierarchy: users -> [phone_name] -> [emotion]
        const userFolder = `${phone}_${username}`;
        const targetFolder = `users/${userFolder}/${emotion || 'others'}`; // Default emotion if missing

        // Upload to Cloudinary using a stream
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: targetFolder,
                use_filename: true,
                unique_filename: true,
                resource_type: "auto"
            },
            (error, result) => {
                if (error) {
                    console.error("Cloudinary Error:", error);
                    return res.status(500).json(error);
                }
                res.json({
                    message: "Saved to hierarchy!",
                    path: targetFolder,
                    url: result.secure_url,
                    user: req.user
                });
            }
        );

        uploadStream.end(req.file.buffer);
    } catch (err) {
        console.error("Server Error:", err);
        res.status(500).json({ error: err.message });
    }
});

// 5. The "Retrieve" Route (Public Read, can be authenticated if needed later)
// Keeps original functioning for viewing galleries
app.get('/gallery/:phone/:username/:emotion', async (req, res) => {
    try {
        const { phone, username, emotion } = req.params;
        const folderPath = `users/${phone}_${username}/${emotion}`;

        const result = await cloudinary.api.resources({
            type: 'upload',
            prefix: folderPath, // This acts like a "Search" in that folder
            max_results: 50
        });

        res.json(result.resources);
    } catch (err) {
        console.error("Gallery Error:", err);
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server live on port ${PORT}`));