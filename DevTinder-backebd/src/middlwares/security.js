const express = require("express");

// ✅ INPUT SANITIZATION & VALIDATION
const validateInput = (data, fieldsConfig = {}) => {
  const sanitized = {};

  for (const [key, value] of Object.entries(data || {})) {
    if (typeof value !== "string") {
      sanitized[key] = value;
      continue;
    }

    // Remove dangerous characters
    let cleaned = value
      .trim()
      .replace(/[<>]/g, "") // Remove < and >
      .substring(0, 1000); // Limit length

    // Apply field-specific validation if provided
    if (fieldsConfig[key]) {
      const config = fieldsConfig[key];
      if (config.maxLength) {
        cleaned = cleaned.substring(0, config.maxLength);
      }
    }

    sanitized[key] = cleaned;
  }

  return sanitized;
};

// ✅ SECURITY HEADERS (without Helmet)
const securityHeaders = (req, res, next) => {
  // Prevent clickjacking
  res.setHeader("X-Frame-Options", "DENY");
  
  // Prevent MIME type sniffing
  res.setHeader("X-Content-Type-Options", "nosniff");
  
  // Enable XSS protection (for older browsers)
  res.setHeader("X-XSS-Protection", "1; mode=block");
  
  // Content Security Policy
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' https:; font-src 'self'"
  );
  
  // Referrer Policy
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  
  // Don't expose server info
  res.removeHeader("X-Powered-By");
  
  next();
};

// ✅ SIMPLE RATE LIMITING (without express-rate-limit package)
const simpleRateLimiter = () => {
  const requestCounts = new Map();
  const REQUEST_LIMIT = 100;
  const TIME_WINDOW = 15 * 60 * 1000; // 15 minutes

  return (req, res, next) => {
    const ip = req.ip;
    const now = Date.now();

    if (!requestCounts.has(ip)) {
      requestCounts.set(ip, []);
    }

    const timestamps = requestCounts.get(ip);
    
    // Remove old requests outside the time window
    const recentRequests = timestamps.filter((t) => now - t < TIME_WINDOW);
    requestCounts.set(ip, recentRequests);

    if (recentRequests.length >= REQUEST_LIMIT) {
      return res.status(429).json({
        error: "Too many requests, please try again later",
      });
    }

    recentRequests.push(now);
    next();
  };
};

// ✅ REQUEST SIZE LIMIT
const requestSizeLimit = express.json({ limit: "10mb" });
const urlencodedSizeLimit = express.urlencoded({ limit: "10mb", extended: true });

module.exports = {
  validateInput,
  securityHeaders,
  simpleRateLimiter,
  requestSizeLimit,
  urlencodedSizeLimit,
};
