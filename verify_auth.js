const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3000';
const TEST_IMAGE_PATH = path.join(__dirname, 'test_image.jpg'); // Ensure this exists or create a dummy one

// Create a dummy image if it doesn't exist
if (!fs.existsSync(TEST_IMAGE_PATH)) {
    fs.writeFileSync(TEST_IMAGE_PATH, 'dummy image content');
}

async function runTests() {
    try {
        console.log('--- 1. Testing Registration/Login ---');
        const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
            phone: '1234567890',
            username: 'testuser'
        });
        console.log('Login Response:', loginRes.data);
        const token = loginRes.data.token;

        if (!token) throw new Error('No token received!');

        console.log('\n--- 2. Testing Upload (Authenticated) ---');
        const form = new FormData();
        form.append('image', fs.createReadStream(TEST_IMAGE_PATH), 'test_image.jpg');
        form.append('emotion', 'happy');

        const uploadRes = await axios.post(`${BASE_URL}/upload`, form, {
            headers: {
                ...form.getHeaders(),
                'Authorization': `Bearer ${token}`
            }
        });
        console.log('Upload Response:', uploadRes.data);

        console.log('\n--- 3. Testing Upload (Unauthenticated) ---');
        try {
            const form2 = new FormData();
            form2.append('image', fs.createReadStream(TEST_IMAGE_PATH), 'test_image2.jpg');

            await axios.post(`${BASE_URL}/upload`, form2, {
                headers: { ...form2.getHeaders() }
            });
            console.error('FAIL: Unauthenticated upload should have failed!');
        } catch (err) {
            console.log('PASS: Unauthenticated upload failed as expected:', err.response ? err.response.data : err.message);
        }

        console.log('\n--- 4. Testing Gallery (Public) ---');
        const galleryRes = await axios.get(`${BASE_URL}/gallery/1234567890/testuser/happy`);
        console.log('Gallery Response (Status):', galleryRes.status);
        // Note: It might be empty array if Cloudinary upload was mocked or async, but 200 OK means route works.

    } catch (err) {
        console.error('Test Failed:', err.response ? err.response.data : err.message);
    }
}

// Check if server is running? Ideally we'd start it, but for now assuming user runs it or we ask user to run it.
// I can try to start it in background if I can.
runTests();
