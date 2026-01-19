const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

const BASE_URL = 'http://localhost:3000';

// Create a dummy PNG file (1x1 pixel)
const pngSignature = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2d0b0000000049454e44ae426082', 'hex');
fs.writeFileSync('test_image.png', pngSignature);

async function testUpload() {
    try {
        const form = new FormData();
        form.append('phone', '1234567890');
        form.append('username', 'testuser');
        form.append('emotion', 'happy');
        form.append('image', fs.createReadStream('test_image.png'));

        const response = await axios.post(`${BASE_URL}/upload`, form, {
            headers: {
                ...form.getHeaders()
            }
        });

        console.log('Upload Response:', response.data);
        return response.data;
    } catch (error) {
        console.error('Upload Error:', error.response ? error.response.data : error.message);
    }
}

async function testGallery() {
    try {
        const phone = '1234567890';
        const username = 'testuser';
        const emotion = 'happy';

        const response = await axios.get(`${BASE_URL}/gallery/${phone}/${username}/${emotion}`);
        console.log('Gallery Response:', response.data);
    } catch (error) {
        console.error('Gallery Error:', error.response ? error.response.data : error.message);
    }
}

async function runTests() {
    console.log('--- Testing Upload ---');
    await testUpload();

    console.log('\n--- Testing Gallery ---');
    await testGallery();

    // Clean up
    fs.unlinkSync('test_image.png');
}

runTests();
