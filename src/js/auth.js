/**
 * Authentication Middleware for Slate CRM
 * Handles user authentication, validation, and session management
 */

class AuthMiddleware {
    constructor() {
        this.currentUser = null;
        this.sessionTimeout = 30 * 60 * 1000; // 30 minutes
        this.init();
    }

    /**
     * Initialize authentication system
     */
    init() {
        // Check for existing session
        this.checkExistingSession();
        
        // Set up session timeout
        this.setupSessionTimeout();
        
        // Listen for storage changes (for multi-tab logout)
        window.addEventListener('storage', (e) => {
            if (e.key === 'slate_crm_session' && !e.newValue) {
                this.logout();
            }
        });
    }

    /**
     * Validate user login credentials
     * @param {string} userId - User ID
     * @param {string} password - Password
     * @returns {Promise<Object>} - Validation result
     */
    async validateLogin(userId, password) {
        try {
            // Input validation
            if (!userId || !password) {
                return {
                    success: false,
                    message: 'User ID and password are required'
                };
            }

            // Sanitize inputs
            const sanitizedUserId = this.sanitizeInput(userId);
            const sanitizedPassword = this.sanitizeInput(password);

            // Validate input format
            if (!this.isValidUserId(sanitizedUserId)) {
                return {
                    success: false,
                    message: 'Invalid User ID format'
                };
            }

            if (!this.isValidPassword(sanitizedPassword)) {
                return {
                    success: false,
                    message: 'Password must be at least 6 characters long'
                };
            }

            // Check credentials against store
            const user = await store.validateUser(sanitizedUserId, sanitizedPassword);
            
            if (user) {
                // Create session
                this.createSession(user);
                
                // Get role-based redirect URL
                const redirectUrl = this.getRoleBasedRedirectUrl(user.role);
                
                return {
                    success: true,
                    message: 'Login successful',
                    user: user,
                    redirectUrl: redirectUrl
                };
            } else {
                // Log failed attempt
                this.logFailedAttempt(sanitizedUserId);
                
                return {
                    success: false,
                    message: 'Invalid credentials'
                };
            }
        } catch (error) {
            console.error('Login validation error:', error);
            return {
                success: false,
                message: 'An error occurred during login'
            };
        }
    }

    /**
     * Create user session
     * @param {Object} user - User object
     */
    createSession(user) {
        const sessionData = {
            userId: user.id,
            username: user.username,
            role: user.role,
            loginTime: Date.now(),
            lastActivity: Date.now()
        };

        // Store session in localStorage
        localStorage.setItem('slate_crm_session', JSON.stringify(sessionData));
        
        // Store in memory
        this.currentUser = user;
        
        // Update last activity timestamp
        this.updateLastActivity();
    }

    /**
     * Check for existing valid session
     */
    checkExistingSession() {
        const sessionData = localStorage.getItem('slate_crm_session');
        
        if (sessionData) {
            try {
                const session = JSON.parse(sessionData);
                const now = Date.now();
                
                // Check if session is still valid
                if (now - session.lastActivity < this.sessionTimeout) {
                    this.currentUser = {
                        id: session.userId,
                        username: session.username,
                        role: session.role
                    };
                    this.updateLastActivity();
                } else {
                    // Session expired
                    this.logout();
                }
            } catch (error) {
                console.error('Session validation error:', error);
                this.logout();
            }
        }
    }

    /**
     * Update last activity timestamp
     */
    updateLastActivity() {
        const sessionData = localStorage.getItem('slate_crm_session');
        if (sessionData) {
            try {
                const session = JSON.parse(sessionData);
                session.lastActivity = Date.now();
                localStorage.setItem('slate_crm_session', JSON.stringify(session));
            } catch (error) {
                console.error('Error updating last activity:', error);
            }
        }
    }

    /**
     * Setup session timeout monitoring
     */
    setupSessionTimeout() {
        // Update activity on user interaction
        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'];
        
        events.forEach(event => {
            document.addEventListener(event, () => {
                this.updateLastActivity();
            }, true);
        });

        // Check session validity every minute
        setInterval(() => {
            this.checkExistingSession();
        }, 60000);
    }

    /**
     * Logout user and clear session
     */
    logout() {
        // Clear session data
        localStorage.removeItem('slate_crm_session');
        this.currentUser = null;

        // Redirect to root only (works when served from a domain root)
        try {
            const rootUrl = (window.location.origin ? window.location.origin + '/public' : '/');
            if (window.location.href !== rootUrl) {
                window.location.href = rootUrl;
            }
        } catch (e) {
            // Fallback
            window.location.href = '/public';
        }
    }

    /**
     * Check if user is authenticated
     * @returns {boolean} - Authentication status
     */
    isAuthenticated() {
        return this.currentUser !== null;
    }

    /**
     * Get current user
     * @returns {Object|null} - Current user object
     */
    getCurrentUser() {
        return this.currentUser;
    }

    /**
     * Sanitize input to prevent XSS
     * @param {string} input - Input string
     * @returns {string} - Sanitized string
     */
    sanitizeInput(input) {
        return input.trim().replace(/[<>]/g, '');
    }

    /**
     * Validate User ID format
     * @param {string} userId - User ID
     * @returns {boolean} - Validation result
     */
    isValidUserId(userId) {
        // Allow alphanumeric characters, underscores, and hyphens
        const userIdRegex = /^[a-zA-Z0-9_-]{3,20}$/;
        return userIdRegex.test(userId);
    }

    /**
     * Validate password strength
     * @param {string} password - Password
     * @returns {boolean} - Validation result
     */
    isValidPassword(password) {
        // Minimum 6 characters
        return password.length >= 6;
    }

    /**
     * Log failed login attempt
     * @param {string} userId - User ID that failed
     */
    logFailedAttempt(userId) {
        const attempts = JSON.parse(localStorage.getItem('failed_attempts') || '{}');
        const now = Date.now();
        
        if (!attempts[userId]) {
            attempts[userId] = [];
        }
        
        // Keep only attempts from last hour
        attempts[userId] = attempts[userId].filter(time => now - time < 3600000);
        attempts[userId].push(now);
        
        localStorage.setItem('failed_attempts', JSON.stringify(attempts));
        
        // Check for too many attempts
        if (attempts[userId].length >= 5) {
            console.warn(`Too many failed attempts for user: ${userId}`);
        }
    }

    /**
     * Check if user is locked due to too many failed attempts
     * @param {string} userId - User ID
     * @returns {boolean} - Lock status
     */
    isUserLocked(userId) {
        const attempts = JSON.parse(localStorage.getItem('failed_attempts') || '{}');
        const now = Date.now();
        
        if (attempts[userId]) {
            // Keep only attempts from last hour
            attempts[userId] = attempts[userId].filter(time => now - time < 3600000);
            
            if (attempts[userId].length >= 5) {
                return true;
            }
        }
        
        return false;
    }

    /**
     * Get role-based redirect URL
     * @param {string} role - User role
     * @returns {string} - Redirect URL
     */
    getRoleBasedRedirectUrl(role) {
        const roleRedirects = {
            'student': '../src/templates/student-portal.html',
            'teacher': '../src/templates/teacher-dashboard.html',
            'parent': '../src/templates/parent-dashboard.html',
            'admin': '../public/portal.html' // Default admin portal
        };

        return roleRedirects[role] || 'portal.html';
    }

    /**
     * Redirect user based on their role
     * @param {string} role - User role
     */
    redirectBasedOnRole(role) {
        const redirectUrl = this.getRoleBasedRedirectUrl(role);
        window.location.href = redirectUrl;
    }
}

// Create global auth instance
const auth = new AuthMiddleware();

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthMiddleware;
}
