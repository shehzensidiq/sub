/**
 * Logo Fetching Service
 * Fetches service logos using multiple providers with fallback chain
 */

/**
 * Extract domain from URL
 * @param {string} url - Full URL or domain
 * @returns {string} Clean domain
 */
export function extractDomain(url) {
  if (!url) return ''
  
  try {
    // If it's already a domain without protocol
    if (!url.includes('://')) {
      url = 'https://' + url
    }
    
    const urlObj = new URL(url)
    return urlObj.hostname.replace('www.', '')
  } catch {
    // Fallback: try to extract domain-like pattern
    return url.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0]
  }
}

/**
 * Check if a URL returns a valid image
 * @param {string} url - Image URL to check
 * @returns {Promise<boolean>} Whether the URL returns a valid image
 */
async function isValidImageUrl(url) {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 3000) // 3 second timeout
    
    const response = await fetch(url, { 
      method: 'HEAD',
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    if (!response.ok) return false
    
    const contentType = response.headers.get('content-type')
    return contentType && contentType.startsWith('image/')
  } catch {
    return false
  }
}

/**
 * Logo provider configurations
 */
const logoProviders = {
  // Clearbit Logo API - Best quality, free tier available
  clearbit: (domain) => `https://logo.clearbit.com/${domain}`,
  
  // Google Favicon Service - Reliable fallback
  google: (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
  
  // DuckDuckGo Icon API - Privacy-focused alternative
  duckduckgo: (domain) => `https://icons.duckduckgo.com/ip3/${domain}.ico`,
  
  // Favicon.io - Another fallback
  faviconio: (domain) => `https://favicon.io/favicon/16x16/${domain}`,
  
  // Simple Icons CDN - For known brand icons
  simpleicons: (iconName) => `https://cdn.simpleicons.org/${iconName}`
}

/**
 * Fetch logo for a service using waterfall approach
 * @param {string} serviceName - Name of the service
 * @param {string} websiteUrl - Website URL (optional)
 * @param {string} iconName - SimpleIcons name (optional)
 * @returns {Promise<Object>} Logo result with URL and provider
 */
export async function fetchServiceLogo(serviceName, websiteUrl = null, iconName = null) {
  const domain = websiteUrl ? extractDomain(websiteUrl) : null
  const normalizedIconName = iconName || serviceName?.toLowerCase().replace(/[^a-z0-9]/g, '')
  
  // Results to try in order of preference
  const attempts = []
  
  // 1. Try SimpleIcons first if we have an icon name
  if (normalizedIconName) {
    attempts.push({
      provider: 'simpleicons',
      url: logoProviders.simpleicons(normalizedIconName)
    })
  }
  
  // 2. Try Clearbit if we have a domain
  if (domain) {
    attempts.push({
      provider: 'clearbit',
      url: logoProviders.clearbit(domain)
    })
  }
  
  // 3. Try Google Favicon
  if (domain) {
    attempts.push({
      provider: 'google',
      url: logoProviders.google(domain)
    })
  }
  
  // 4. Try DuckDuckGo
  if (domain) {
    attempts.push({
      provider: 'duckduckgo',
      url: logoProviders.duckduckgo(domain)
    })
  }
  
  // Try each provider in order
  for (const attempt of attempts) {
    try {
      const isValid = await isValidImageUrl(attempt.url)
      if (isValid) {
        return {
          success: true,
          url: attempt.url,
          provider: attempt.provider
        }
      }
    } catch (error) {
      console.log(`Logo provider ${attempt.provider} failed:`, error.message)
    }
  }
  
  // No valid logo found
  return {
    success: false,
    url: null,
    provider: null,
    error: 'No valid logo found from any provider'
  }
}

/**
 * Fetch logo with caching support (for client-side use)
 * @param {string} serviceName - Service name
 * @param {string} websiteUrl - Website URL
 * @returns {Promise<string|null>} Logo URL or null
 */
export async function fetchLogoWithCache(serviceName, websiteUrl) {
  // Check localStorage cache first
  const cacheKey = `logo_${serviceName.toLowerCase().replace(/\s+/g, '_')}`
  
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(cacheKey)
    if (cached) {
      const { url, timestamp } = JSON.parse(cached)
      // Cache valid for 30 days
      if (Date.now() - timestamp < 30 * 24 * 60 * 60 * 1000) {
        return url
      }
    }
  }
  
  const result = await fetchServiceLogo(serviceName, websiteUrl)
  
  if (result.success && typeof window !== 'undefined') {
    localStorage.setItem(cacheKey, JSON.stringify({
      url: result.url,
      timestamp: Date.now()
    }))
  }
  
  return result.success ? result.url : null
}

/**
 * Generate a fallback color based on service name
 * @param {string} serviceName - Service name
 * @returns {string} Hex color code
 */
export function generateServiceColor(serviceName) {
  if (!serviceName) return '#6B7280'
  
  const colors = [
    '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
    '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
    '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
    '#EC4899', '#F43F5E'
  ]
  
  let hash = 0
  for (let i = 0; i < serviceName.length; i++) {
    hash = serviceName.charCodeAt(i) + ((hash << 5) - hash)
  }
  
  return colors[Math.abs(hash) % colors.length]
}

/**
 * Build complete logo URL from various inputs
 * @param {Object} options - Options object
 * @param {string} options.serviceLogo - Direct logo URL
 * @param {string} options.icon - SimpleIcons name
 * @param {string} options.domain - Website domain
 * @returns {string|null} Best available logo URL
 */
export function buildLogoUrl({ serviceLogo, icon, domain }) {
  // Priority 1: Direct logo URL
  if (serviceLogo) {
    if (serviceLogo.startsWith('data:') || 
        serviceLogo.startsWith('http://') || 
        serviceLogo.startsWith('https://')) {
      return serviceLogo
    }
  }
  
  // Priority 2: SimpleIcons
  if (icon) {
    return logoProviders.simpleicons(icon)
  }
  
  // Priority 3: Clearbit from domain
  if (domain) {
    return logoProviders.clearbit(extractDomain(domain))
  }
  
  return null
}

export default {
  fetchServiceLogo,
  fetchLogoWithCache,
  extractDomain,
  generateServiceColor,
  buildLogoUrl
}
