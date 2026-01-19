const fs = require('fs');
const path = require('path');

const USERS_FILE = path.join(__dirname, 'users.json');

// Helper to read users
function getUsers() {
    if (!fs.existsSync(USERS_FILE)) {
        return [];
    }
    const data = fs.readFileSync(USERS_FILE);
    return JSON.parse(data);
}

// Helper to save users
function saveUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Login or Register
// If phone exists, verify username.
// If phone does not exist, register new user.
function loginOrRegister(phone, username) {
    const users = getUsers();
    const existingUser = users.find(u => u.phone === phone);

    if (existingUser) {
        // User exists, check if username matches
        if (existingUser.username === username) {
            return { user: existingUser, isNew: false };
        } else {
            // Phone number is taken by a different username
            // In a real app, this would be a "Wrong Credentials" error.
            // Since we treat phone as unique ID:
            throw new Error('Phone number already registered with a different username.');
        }
    } else {
        // New User
        const newUser = { phone, username, createdAt: new Date().toISOString() };
        users.push(newUser);
        saveUsers(users);
        return { user: newUser, isNew: true };
    }
}

module.exports = { loginOrRegister };
