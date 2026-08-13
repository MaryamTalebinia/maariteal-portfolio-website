# Security Guidelines

## Critical Security Requirements

### 1. Environment Variables

The following environment variables MUST be set before deploying to production:

\`\`\`bash
# Database connection (required)
DATABASE_URL=postgresql://user:password@host/database?sslmode=require

# JWT secret for session management (required)
# Generate using: openssl rand -base64 32
JWT_SECRET=your-secure-random-32-byte-string

# API key encryption (recommended)
# Generate using: openssl rand -hex 32
API_KEY_ENCRYPTION_KEY=your-64-character-hex-string

# Default admin password (optional, defaults to 'admin123')
DEFAULT_ADMIN_PASSWORD=your-secure-initial-password

# Site URL for absolute URLs
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
\`\`\`

### 2. First-Time Setup

After deploying the application:

1. **Change Default Admin Password Immediately**
   - Log in with default credentials (username: `admin`)
   - Navigate to `/admin/settings`
   - Change both username and password
   - Use a strong password (12+ characters, mixed case, numbers, special characters)

2. **Verify Security Headers**
   - Check that security headers are properly configured in `next.config.mjs`
   - Ensure HTTPS is enforced in production
   - Verify Content Security Policy (CSP) is active

3. **Configure API Keys Securely**
   - Only add API keys through the admin settings interface
   - Never commit API keys to version control
   - API keys are encrypted in the database (if encryption key is set)

### 3. Security Best Practices

#### Password Requirements
- Minimum 12 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

#### Rate Limiting
- Login attempts: 5 attempts per 15 minutes per username
- Failed attempts are logged for security monitoring

#### Session Management
- Sessions expire after 7 days
- HttpOnly cookies prevent XSS access
- SameSite=Lax provides CSRF protection
- Secure flag enforced in production

#### API Security
- All admin routes require authentication
- API endpoints verify session tokens
- Input validation on all user-supplied data
- SQL injection prevention through parameterized queries

### 4. Security Monitoring

Monitor the following:
- Failed login attempts in application logs
- Unusual API key usage patterns
- Database access logs
- Security header violations in browser console

### 5. Regular Maintenance

- Update dependencies regularly (`npm audit`)
- Review security logs weekly
- Rotate admin password every 90 days
- Rotate API keys every 180 days
- Review and update security headers as needed

### 6. Incident Response

If a security breach is suspected:

1. Immediately change admin password
2. Rotate all API keys
3. Check application logs for unauthorized access
4. Review database for unauthorized changes
5. Generate new JWT_SECRET and API_KEY_ENCRYPTION_KEY
6. Force logout of all sessions

### 7. Reporting Security Issues

To report security vulnerabilities:
- Do not file public GitHub issues for security vulnerabilities
- Contact the development team privately
- Provide detailed steps to reproduce the issue

## Security Checklist

Before going to production, verify:

- [ ] `JWT_SECRET` is set to a secure random value
- [ ] `API_KEY_ENCRYPTION_KEY` is set (recommended)
- [ ] Default admin password has been changed
- [ ] Security headers are configured in `next.config.mjs`
- [ ] HTTPS is enforced
- [ ] Database backups are configured
- [ ] Monitoring and alerting are set up
- [ ] `.env` files are in `.gitignore`
- [ ] No secrets are committed to version control
