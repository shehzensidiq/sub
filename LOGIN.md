# LOGIN & REGISTRATION SYSTEM

**Last Updated:** January 28, 2026  
**Project:** Subscription Manager  
**Authentication Method:** JWT + bcrypt

---

## TABLE OF CONTENTS

1. [Overview](#overview)
2. [Password Hashing Configuration](#password-hashing-configuration)
3. [Registration Flow](#registration-flow)
4. [Login Flow](#login-flow)
5. [Password Comparison Logic](#password-comparison-logic)
6. [JWT Token System](#jwt-token-system)
7. [Cookie Management](#cookie-management)
8. [Security Features](#security-features)
9. [Code Examples](#code-examples)

---

## OVERVIEW

The system uses **bcrypt** for password hashing and **JWT (JSON Web Tokens)** for authentication. All passwords are hashed before storage, and authentication is handled via HttpOnly cookies.

### Key Technologies

- **Password Hashing:** bcryptjs
- **Token Generation:** jsonwebtoken
- **Session Storage:** HttpOnly Cookies
- **Database:** MongoDB

---

## PASSWORD HASHING CONFIGURATION

### Environment Variables

From `.env.local`:

```bash
# JWT Configuration
JWT_SECRET=subscription_manager_jwt_secret_key_2025
JWT_EXPIRE=7d

# Security Configuration
BCRYPT_ROUNDS=12
```

### Hashing Parameters

| Parameter | Value | Description |
|-----------|-------|-------------|
| **Algorithm** | bcrypt | Industry-standard password hashing |
| **Salt Rounds** | 12 | 2^12 = 4,096 iterations |
| **Cost Factor** | 12 | Configurable via `BCRYPT_ROUNDS` |
| **Hash Length** | 60 characters | Standard bcrypt output |

### Why 12 Salt Rounds?

- **2^12 = 4,096 iterations** of the hashing function
- Balances security and performance
- Takes ~0.3-0.5 seconds to hash
- Makes brute-force attacks computationally expensive
- OWASP recommended minimum: 10 rounds

---

## REGISTRATION FLOW

### Step-by-Step Process

```
1. User submits registration form
   ↓
2. Validate input (email format, password strength, etc.)
   ↓
3. Check if email already exists in database
   ↓
4. Create new User document with plain text password
   ↓
5. Mongoose pre-save hook automatically hashes password
   ↓
6. Save user to MongoDB (password now hashed)
   ↓
7. Generate JWT token with user ID
   ↓
8. Create HttpOnly cookie with token
   ↓
9. Return success response with sanitized user data
   ↓
10. Client stores auth state and redirects to dashboard
```

### Password Hashing Implementation

**Location:** `lib/models/User.js`

The password is automatically hashed using a Mongoose pre-save middleware:

```javascript
userSchema.pre('save', async function(next) {
  // Only hash if password was modified
  if (!this.isModified('password')) return next()
  
  // Get salt rounds from environment (default: 12)
  const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12
  
  // Hash the password
  this.password = await bcrypt.hash(this.password, saltRounds)
  
  // Track password change timestamp (for token invalidation)
  if (!this.isNew) {
    this.passwordChangedAt = Date.now() - 1000
  }
  
  next()
})
```

### User Creation Code

**Location:** `app/api/auth/register/route.js`

```javascript
// Create new user with plain text password
const user = new User({
  firstName: firstName.trim(),
  lastName: lastName.trim(),
  email: email.toLowerCase().trim(),
  password,  // Plain text password - will be hashed automatically
  agreedToTerms: true,
  agreedToTermsAt: new Date(),
  providers: [{
    provider: 'local',
    providerId: email.toLowerCase().trim(),
    email: email.toLowerCase().trim()
  }],
  isEmailVerified: true
})

// Save to database (pre-save hook hashes password)
await user.save()
```

### What Gets Stored in Database

**Plain Text Password (User Input):**
```
SecurePass123!
```

**Hashed Password (Stored in MongoDB):**
```
$2a$12$EJQDPqIbwO9Hj9vF/9j/FeRXKZ7Ujv5IhPQvFDKMxL.KvY6G7E2Qu
│  │  │                        └─ Hash (31 chars)
│  │  └─ Salt (22 chars)
│  └─ Cost factor (12 rounds)
└─ Algorithm version (2a)
```

### Token Generation

```javascript
// Generate JWT token
const token = jwt.sign(
  { userId: user._id },                    // Payload
  JWT_SECRET,                              // Secret key
  { expiresIn: '7d' }                      // Expiration
)

// Create authentication cookie
const cookie = serialize('auth-token', token, {
  httpOnly: true,                          // Not accessible via JavaScript
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',                      // CSRF protection
  maxAge: 7 * 24 * 60 * 60,               // 7 days in seconds
  path: '/',
})
```

---

## LOGIN FLOW

### Step-by-Step Process

```
1. User submits login form (email + password)
   ↓
2. Validate email format
   ↓
3. Query database for user by email
   ↓
4. Check if user exists
   ↓
5. Check if account is locked (failed attempts)
   ↓
6. Check if account is active
   ↓
7. Compare plain text password with hashed password (bcrypt)
   ↓
8. If match fails:
   - Increment login attempts counter
   - Lock account after 5 failed attempts
   - Return error
   ↓
9. If match succeeds:
   - Reset login attempts counter
   - Generate JWT token
   - Create HttpOnly cookie
   - Update last login timestamp
   - Record login history
   - Return success response
   ↓
10. Client stores auth state and redirects to dashboard
```

### Database Query

**Location:** `app/api/auth/login/route.js`

```javascript
// Find user and explicitly select password field
// (password has select: false by default)
const user = await User.findOne({ 
  email: email.toLowerCase() 
}).select('+password +loginAttempts +lockUntil')
```

**What Gets Retrieved:**
- User document with all fields
- `password` field (normally excluded)
- `loginAttempts` counter
- `lockUntil` timestamp (if account locked)

### Account Security Checks

```javascript
// 1. Check if account is locked
if (user.isLocked) {
  return NextResponse.json({
    success: false,
    message: 'Account is temporarily locked due to too many failed login attempts'
  }, { status: 423 })
}

// 2. Check if account is active
if (!user.isActive) {
  return NextResponse.json({
    success: false,
    message: 'Account is disabled. Please contact support.'
  }, { status: 401 })
}
```

---

## PASSWORD COMPARISON LOGIC

### How bcrypt.compare() Works

**Location:** `lib/models/User.js`

```javascript
// Instance method for password verification
userSchema.methods.correctPassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password)
}
```

### Comparison Process

```
┌─────────────────────────────────────────────────────────────┐
│                    PASSWORD COMPARISON                       │
└─────────────────────────────────────────────────────────────┘

User Input (Plain Text):
  SecurePass123!

         ↓ bcrypt.compare()

Database Hash:
  $2a$12$EJQDPqIbwO9Hj9vF/9j/FeRXKZ7Ujv5IhPQvFDKMxL.KvY6G7E2Qu

         ↓

1. Extract salt from hash: EJQDPqIbwO9Hj9vF/9j/Fe
2. Hash plain text password with extracted salt
3. Compare generated hash with stored hash
4. Return boolean: true (match) or false (no match)
```

### Step-by-Step Breakdown

1. **Extract Salt:**
   - bcrypt extracts the salt from the stored hash
   - Salt: `EJQDPqIbwO9Hj9vF/9j/Fe`

2. **Hash Candidate Password:**
   - Takes plain text: `SecurePass123!`
   - Applies bcrypt with extracted salt and cost factor (12)
   - Generates new hash

3. **Compare Hashes:**
   - Compares newly generated hash with stored hash
   - Uses constant-time comparison (prevents timing attacks)

4. **Return Result:**
   - `true` if hashes match → password is correct
   - `false` if hashes don't match → password is wrong

### Login Implementation

```javascript
// Verify password
const isPasswordCorrect = await user.correctPassword(password)

if (!isPasswordCorrect) {
  // Increment failed login attempts
  await user.incLoginAttempts()
  
  return NextResponse.json({
    success: false,
    message: 'Invalid email or password'
  }, { status: 401 })
}

// Password is correct - reset login attempts
await user.resetLoginAttempts()

// Generate token and proceed with login...
```

### Failed Login Tracking

```javascript
// Increment login attempts method
userSchema.methods.incLoginAttempts = function() {
  // If previous lock expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 }
    })
  }
  
  const updates = { $inc: { loginAttempts: 1 } }
  
  // Lock account after 5 failed attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { 
      lockUntil: Date.now() + 2 * 60 * 60 * 1000  // 2 hours
    }
  }
  
  return this.updateOne(updates)
}

// Reset login attempts method
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 }
  })
}
```

---

## JWT TOKEN SYSTEM

### Token Structure

```javascript
// Generate JWT token
export function signToken(userId) {
  return jwt.sign(
    { userId },                              // Payload
    JWT_SECRET,                              // Secret key
    { expiresIn: JWT_EXPIRES_IN }           // Expiration (7d)
  )
}
```

### Token Components

**Header:**
```json
{
  "alg": "HS256",
  "typ": "JWT"
}
```

**Payload:**
```json
{
  "userId": "507f1f77bcf86cd799439011",
  "iat": 1706414400,   // Issued at (Unix timestamp)
  "exp": 1707019200    // Expires at (Unix timestamp)
}
```

**Signature:**
```
HMACSHA256(
  base64UrlEncode(header) + "." +
  base64UrlEncode(payload),
  JWT_SECRET
)
```

### Complete Token Example

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJpYXQiOjE3MDY0MTQ0MDAsImV4cCI6MTcwNzAxOTIwMH0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c
```

### Token Verification

```javascript
// Verify JWT token
export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch (error) {
    return null  // Invalid or expired token
  }
}
```

**Verification Checks:**
1. Signature validation (HMAC SHA-256)
2. Expiration check (exp claim)
3. Secret key match
4. Token format validation

---

## COOKIE MANAGEMENT

### Cookie Configuration

```javascript
export function createAuthCookie(token) {
  return serialize('auth-token', token, {
    httpOnly: true,           // Cannot be accessed by JavaScript
    secure: process.env.NODE_ENV === 'production',  // HTTPS only in production
    sameSite: 'strict',       // CSRF protection
    maxAge: 7 * 24 * 60 * 60, // 7 days in seconds
    path: '/',                // Available for all routes
  })
}
```

### Cookie Attributes

| Attribute | Value | Purpose |
|-----------|-------|---------|
| **Name** | `auth-token` | Cookie identifier |
| **httpOnly** | `true` | Prevents XSS attacks (no JavaScript access) |
| **secure** | `true` (prod) | Requires HTTPS transmission |
| **sameSite** | `strict` | CSRF protection (no cross-site requests) |
| **maxAge** | `604800` | Lifetime in seconds (7 days) |
| **path** | `/` | Cookie available for all routes |

### Cookie Lifecycle

**1. Creation (Login/Register):**
```javascript
const token = signToken(user._id)
const cookie = createAuthCookie(token)
response.headers.set('Set-Cookie', cookie)
```

**2. Transmission (Every Request):**
```
GET /api/subscriptions HTTP/1.1
Host: localhost:3000
Cookie: auth-token=eyJhbGci...
```

**3. Deletion (Logout):**
```javascript
export function createLogoutCookie() {
  return serialize('auth-token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    expires: new Date(0),  // Expires immediately
    path: '/',
  })
}
```

---

## SECURITY FEATURES

### ✅ Implemented Security Measures

#### 1. Password Hashing
- **bcrypt algorithm** with 12 salt rounds
- **4,096 iterations** (2^12)
- **Automatic salting** (unique salt per password)
- **Timing attack protection** (constant-time comparison)

#### 2. Account Lockout
- **5 failed attempts** triggers lockout
- **2-hour lockout** duration
- **Automatic unlock** after expiration
- **Counter reset** on successful login

#### 3. Rate Limiting
- **10 login attempts** per 15 minutes (per IP)
- **5 registration attempts** per 15 minutes (per IP)
- **IP-based tracking**
- **Automatic reset** after time window

#### 4. Token Security
- **JWT with HMAC SHA-256** signature
- **7-day expiration**
- **Secret key** from environment variables
- **Token invalidation** on password change

#### 5. Cookie Security
- **HttpOnly** flag (prevents XSS)
- **Secure** flag (HTTPS only in production)
- **SameSite=Strict** (prevents CSRF)
- **7-day expiration** matching token

#### 6. Input Validation
- **Email format** validation (regex)
- **Password strength** requirements
- **Required field** checks
- **SQL injection prevention** (Mongoose parameterization)

### Password Requirements

User passwords must meet these criteria:

✅ Minimum **8 characters** long  
✅ At least **one lowercase letter** (a-z)  
✅ At least **one uppercase letter** (A-Z)  
✅ At least **one number** (0-9)  
✅ At least **one special character** (@$!%*?&)

### Login Security Flow

```
┌─────────────────────────────────────────────────────┐
│         LOGIN SECURITY CHECKPOINT FLOW               │
└─────────────────────────────────────────────────────┘

1. Rate Limiting Check (10 attempts/15min)
   ↓ PASS
2. Input Validation (email format)
   ↓ PASS
3. User Existence Check
   ↓ EXISTS
4. Account Lock Check (5 failed attempts)
   ↓ NOT LOCKED
5. Account Active Check
   ↓ ACTIVE
6. Password Verification (bcrypt.compare)
   ↓ CORRECT
7. Login Attempts Reset
   ↓
8. Generate JWT Token
   ↓
9. Create HttpOnly Cookie
   ↓
10. SUCCESS - User Authenticated
```

---

## CODE EXAMPLES

### Complete Registration Example

```javascript
// POST /api/auth/register
export async function POST(request) {
  try {
    const body = await request.json()
    const { firstName, lastName, email, password, confirmPassword, agreedToTerms } = body

    // 1. Validate input
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      return NextResponse.json({
        success: false,
        message: 'All fields are required'
      }, { status: 400 })
    }

    // 2. Check password match
    if (password !== confirmPassword) {
      return NextResponse.json({
        success: false,
        message: 'Passwords do not match'
      }, { status: 400 })
    }

    // 3. Validate password strength
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.isValid) {
      return NextResponse.json({
        success: false,
        message: 'Password does not meet requirements',
        errors: passwordValidation.errors
      }, { status: 400 })
    }

    // 4. Check if user exists
    await connectDB()
    const existingUser = await User.findOne({ email: email.toLowerCase() })
    if (existingUser) {
      return NextResponse.json({
        success: false,
        message: 'An account with this email already exists'
      }, { status: 400 })
    }

    // 5. Create user (password will be hashed automatically)
    const user = new User({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      password,  // Plain text - pre-save hook hashes it
      agreedToTerms: true,
      agreedToTermsAt: new Date()
    })

    await user.save()  // Password hashed here

    // 6. Generate token
    const token = signToken(user._id)
    const cookie = createAuthCookie(token)

    // 7. Return response
    const response = NextResponse.json({
      success: true,
      message: 'Account created successfully',
      user: sanitizeUser(user)
    }, { status: 201 })

    response.headers.set('Set-Cookie', cookie)
    return response

  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({
      success: false,
      message: 'Registration failed. Please try again.'
    }, { status: 500 })
  }
}
```

### Complete Login Example

```javascript
// POST /api/auth/login
export async function POST(request) {
  try {
    const body = await request.json()
    const { email, password } = body

    // 1. Validate input
    if (!email || !password) {
      return NextResponse.json({
        success: false,
        message: 'Email and password are required'
      }, { status: 400 })
    }

    // 2. Find user with password field
    await connectDB()
    const user = await User.findOne({ 
      email: email.toLowerCase() 
    }).select('+password +loginAttempts +lockUntil')

    if (!user) {
      return NextResponse.json({
        success: false,
        message: 'Invalid email or password'
      }, { status: 401 })
    }

    // 3. Check account status
    if (user.isLocked) {
      return NextResponse.json({
        success: false,
        message: 'Account is temporarily locked'
      }, { status: 423 })
    }

    if (!user.isActive) {
      return NextResponse.json({
        success: false,
        message: 'Account is disabled'
      }, { status: 401 })
    }

    // 4. Verify password
    const isPasswordCorrect = await user.correctPassword(password)
    
    if (!isPasswordCorrect) {
      await user.incLoginAttempts()
      return NextResponse.json({
        success: false,
        message: 'Invalid email or password'
      }, { status: 401 })
    }

    // 5. Reset login attempts
    await user.resetLoginAttempts()

    // 6. Generate token
    const token = signToken(user._id)
    const cookie = createAuthCookie(token)

    // 7. Update last login
    await User.findByIdAndUpdate(user._id, {
      lastLogin: new Date(),
      lastActiveAt: new Date()
    })

    // 8. Return response
    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
      user: sanitizeUser(user)
    }, { status: 200 })

    response.headers.set('Set-Cookie', cookie)
    return response

  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({
      success: false,
      message: 'Login failed. Please try again.'
    }, { status: 500 })
  }
}
```

---

## SUMMARY

### Registration Process
1. User submits form → 2. Validate input → 3. Check duplicate email → 4. Create user → 5. **Password auto-hashed (bcrypt, 12 rounds)** → 6. Save to MongoDB → 7. Generate JWT → 8. Create cookie → 9. Return success

### Login Process
1. User submits credentials → 2. Find user → 3. Check account status → 4. **Compare password (bcrypt.compare)** → 5. Handle failed/success → 6. Generate JWT → 7. Create cookie → 8. Return success

### Key Security Points
- **Never store plain text passwords**
- **bcrypt with 12 salt rounds** (4,096 iterations)
- **JWT tokens** expire after 7 days
- **HttpOnly cookies** prevent XSS attacks
- **Account lockout** after 5 failed attempts
- **Rate limiting** prevents brute force
- **Constant-time comparison** prevents timing attacks

---

**Configuration File:** `.env.local`  
**Last Updated:** January 28, 2026
