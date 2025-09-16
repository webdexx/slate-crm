/**
 * Data Store for Slate CRM
 * Handles data validation, storage, and retrieval
 */

class DataStore {
    constructor() {
        this.users = new Map();
        this.sessions = new Map();
        this.init();
    }

    /**
     * Initialize the data store
     */
    init() {
        // Load existing data from localStorage
        this.loadFromStorage();
        
        // Set up default users if none exist
        if (this.users.size === 0) {
            this.createDefaultUsers();
        }
    }

    /**
     * Load data from localStorage
     */
    loadFromStorage() {
        try {
            const storedUsers = localStorage.getItem('slate_crm_users');
            if (storedUsers) {
                const usersArray = JSON.parse(storedUsers);
                usersArray.forEach(user => {
                    this.users.set(user.id, user);
                });
            }
        } catch (error) {
            console.error('Error loading users from storage:', error);
        }
    }

    /**
     * Save data to localStorage
     */
    saveToStorage() {
        try {
            const usersArray = Array.from(this.users.values());
            localStorage.setItem('slate_crm_users', JSON.stringify(usersArray));
        } catch (error) {
            console.error('Error saving users to storage:', error);
        }
    }

    /**
     * Create default users for testing
     */
    createDefaultUsers() {
        const defaultUsers = [
            {
                id: 'admin',
                username: 'Administrator',
                password: 'admin123',
                role: 'admin',
                email: 'admin@slatecrm.com',
                created: Date.now(),
                lastLogin: null,
                isActive: true
            },
            {
                id: 'teacher1',
                username: 'John Smith',
                password: 'teacher123',
                role: 'teacher',
                email: 'john.smith@slatecrm.com',
                created: Date.now(),
                lastLogin: null,
                isActive: true
            },
            {
                id: 'parent1',
                username: 'Jane Doe',
                password: 'parent123',
                role: 'parent',
                email: 'jane.doe@slatecrm.com',
                created: Date.now(),
                lastLogin: null,
                isActive: true
            },
            {
                id: 'student1',
                username: 'Student User',
                password: 'student123',
                role: 'student',
                email: 'student@slatecrm.com',
                created: Date.now(),
                lastLogin: null,
                isActive: true
            }
        ];

        defaultUsers.forEach(user => {
            this.users.set(user.id, user);
        });

        this.saveToStorage();
    }

    /**
     * Validate user credentials
     * @param {string} userId - User ID
     * @param {string} password - Password
     * @returns {Promise<Object|null>} - User object if valid, null otherwise
     */
    async validateUser(userId, password) {
        try {
            // Check if user exists
            const user = this.users.get(userId);
            
            if (!user) {
                return null;
            }

            // Check if user is active
            if (!user.isActive) {
                throw new Error('Account is deactivated');
            }

            // Validate password (in real app, this would be hashed)
            if (user.password !== password) {
                return null;
            }

            // Update last login
            user.lastLogin = Date.now();
            this.users.set(userId, user);
            this.saveToStorage();

            // Return user without password
            const { password: _, ...userWithoutPassword } = user;
            return userWithoutPassword;

        } catch (error) {
            console.error('User validation error:', error);
            throw error;
        }
    }

    /**
     * Get user by ID
     * @param {string} userId - User ID
     * @returns {Object|null} - User object
     */
    getUser(userId) {
        const user = this.users.get(userId);
        if (user) {
            const { password: _, ...userWithoutPassword } = user;
            return userWithoutPassword;
        }
        return null;
    }

    /**
     * Create new user
     * @param {Object} userData - User data
     * @returns {Promise<Object>} - Created user
     */
    async createUser(userData) {
        try {
            // Validate required fields
            if (!userData.id || !userData.username || !userData.password) {
                throw new Error('Missing required fields');
            }

            // Check if user already exists
            if (this.users.has(userData.id)) {
                throw new Error('User already exists');
            }

            // Validate user data
            this.validateUserData(userData);

            // Create user object
            const user = {
                id: userData.id,
                username: userData.username,
                password: userData.password, // In real app, hash this
                role: userData.role || 'student',
                email: userData.email || '',
                created: Date.now(),
                lastLogin: null,
                isActive: true
            };

            // Store user
            this.users.set(user.id, user);
            this.saveToStorage();

            // Return user without password
            const { password: _, ...userWithoutPassword } = user;
            return userWithoutPassword;

        } catch (error) {
            console.error('User creation error:', error);
            throw error;
        }
    }

    /**
     * Update user data
     * @param {string} userId - User ID
     * @param {Object} updateData - Data to update
     * @returns {Promise<Object>} - Updated user
     */
    async updateUser(userId, updateData) {
        try {
            const user = this.users.get(userId);
            if (!user) {
                throw new Error('User not found');
            }

            // Validate update data
            this.validateUserData(updateData, true);

            // Update user
            const updatedUser = { ...user, ...updateData };
            this.users.set(userId, updatedUser);
            this.saveToStorage();

            // Return user without password
            const { password: _, ...userWithoutPassword } = updatedUser;
            return userWithoutPassword;

        } catch (error) {
            console.error('User update error:', error);
            throw error;
        }
    }

    /**
     * Delete user
     * @param {string} userId - User ID
     * @returns {Promise<boolean>} - Success status
     */
    async deleteUser(userId) {
        try {
            if (!this.users.has(userId)) {
                throw new Error('User not found');
            }

            this.users.delete(userId);
            this.saveToStorage();
            return true;

        } catch (error) {
            console.error('User deletion error:', error);
            throw error;
        }
    }

    /**
     * Get all users
     * @param {string} role - Optional role filter
     * @returns {Array} - Array of users
     */
    getUsers(role = null) {
        const users = Array.from(this.users.values());
        
        if (role) {
            return users.filter(user => user.role === role);
        }
        
        return users.map(user => {
            const { password: _, ...userWithoutPassword } = user;
            return userWithoutPassword;
        });
    }

    /**
     * Validate user data
     * @param {Object} userData - User data to validate
     * @param {boolean} isUpdate - Whether this is an update operation
     */
    validateUserData(userData, isUpdate = false) {
        // Validate user ID
        if (!isUpdate && (!userData.id || typeof userData.id !== 'string')) {
            throw new Error('Valid user ID is required');
        }

        if (userData.id && !/^[a-zA-Z0-9_-]{3,20}$/.test(userData.id)) {
            throw new Error('User ID must be 3-20 characters and contain only letters, numbers, underscores, and hyphens');
        }

        // Validate username
        if (userData.username && typeof userData.username !== 'string') {
            throw new Error('Username must be a string');
        }

        if (userData.username && userData.username.trim().length < 2) {
            throw new Error('Username must be at least 2 characters long');
        }

        // Validate password
        if (userData.password && typeof userData.password !== 'string') {
            throw new Error('Password must be a string');
        }

        if (userData.password && userData.password.length < 6) {
            throw new Error('Password must be at least 6 characters long');
        }

        // Validate email
        if (userData.email && !this.isValidEmail(userData.email)) {
            throw new Error('Invalid email format');
        }

        // Validate role
        if (userData.role && !['admin', 'teacher', 'parent', 'student'].includes(userData.role)) {
            throw new Error('Invalid role. Must be admin, teacher, parent, or student');
        }
    }

    /**
     * Validate email format
     * @param {string} email - Email to validate
     * @returns {boolean} - Validation result
     */
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /**
     * Search users
     * @param {string} query - Search query
     * @param {string} field - Field to search in
     * @returns {Array} - Matching users
     */
    searchUsers(query, field = 'username') {
        const users = Array.from(this.users.values());
        const lowercaseQuery = query.toLowerCase();
        
        return users
            .filter(user => {
                const fieldValue = user[field];
                return fieldValue && fieldValue.toLowerCase().includes(lowercaseQuery);
            })
            .map(user => {
                const { password: _, ...userWithoutPassword } = user;
                return userWithoutPassword;
            });
    }

    /**
     * Get user statistics
     * @returns {Object} - User statistics
     */
    getUserStats() {
        const users = Array.from(this.users.values());
        
        return {
            total: users.length,
            active: users.filter(user => user.isActive).length,
            inactive: users.filter(user => !user.isActive).length,
            byRole: {
                admin: users.filter(user => user.role === 'admin').length,
                teacher: users.filter(user => user.role === 'teacher').length,
                parent: users.filter(user => user.role === 'parent').length,
                student: users.filter(user => user.role === 'student').length
            }
        };
    }

    /**
     * Clear all data (for testing)
     */
    clearAllData() {
        this.users.clear();
        this.sessions.clear();
        localStorage.removeItem('slate_crm_users');
        localStorage.removeItem('slate_crm_session');
        localStorage.removeItem('failed_attempts');
    }
}

// Create global store instance
const store = new DataStore();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DataStore;
}
