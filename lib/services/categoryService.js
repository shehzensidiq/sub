/**
 * Category Detection Service
 * Smart category assignment using local database and AI fallback
 */

import { knownServices, getServiceByName, detectCategoryByKeywords, searchServices } from '../data/serviceDatabase'

// Default categories available in the system
export const defaultCategories = [
  'Entertainment',
  'Music',
  'Productivity',
  'Development',
  'Design',
  'Communication',
  'Storage',
  'Health & Fitness',
  'Gaming',
  'News & Media',
  'Education',
  'Business',
  'Security',
  'Other'
]

/**
 * Smart category assignment using multiple detection methods
 * @param {string} serviceName - Service name
 * @param {string} websiteUrl - Website URL (optional)
 * @param {string} description - Service description (optional)
 * @param {boolean} useAI - Whether to use AI fallback (default: false)
 * @returns {Promise<Object>} Category result with confidence
 */
export async function smartCategoryAssignment(serviceName, websiteUrl = null, description = '', useAI = false) {
  if (!serviceName) {
    return {
      category: 'Other',
      confidence: 0,
      method: 'default'
    }
  }
  
  // Method 1: Exact match in known services database
  const knownService = getServiceByName(serviceName)
  if (knownService) {
    return {
      category: knownService.category,
      confidence: 1.0,
      method: 'exact_match',
      service: knownService
    }
  }
  
  // Method 2: Fuzzy search in known services
  const fuzzyResults = searchServices(serviceName, 1)
  if (fuzzyResults.length > 0 && fuzzyResults[0].score > 0.7) {
    return {
      category: fuzzyResults[0].category,
      confidence: fuzzyResults[0].score,
      method: 'fuzzy_match',
      matchedService: fuzzyResults[0].name
    }
  }
  
  // Method 3: Keyword-based detection
  const keywordCategory = detectCategoryByKeywords(serviceName, description)
  if (keywordCategory) {
    return {
      category: keywordCategory,
      confidence: 0.6,
      method: 'keyword_detection'
    }
  }
  
  // Method 4: Domain-based hints (extract category from common domain patterns)
  if (websiteUrl) {
    const domainCategory = detectCategoryFromDomain(websiteUrl)
    if (domainCategory) {
      return {
        category: domainCategory,
        confidence: 0.5,
        method: 'domain_analysis'
      }
    }
  }
  
  // Method 5: AI Classification (optional, for unknown services)
  if (useAI && process.env.OPENAI_API_KEY) {
    try {
      const aiResult = await classifyWithAI(serviceName, websiteUrl, description)
      if (aiResult.category) {
        return {
          category: aiResult.category,
          confidence: aiResult.confidence || 0.8,
          method: 'ai_classification'
        }
      }
    } catch (error) {
      console.error('AI classification failed:', error)
    }
  }
  
  // Fallback: Return 'Other' category
  return {
    category: 'Other',
    confidence: 0,
    method: 'fallback'
  }
}

/**
 * Detect category from domain patterns
 * @param {string} url - Website URL
 * @returns {string|null} Detected category or null
 */
function detectCategoryFromDomain(url) {
  if (!url) return null
  
  const domain = url.toLowerCase()
  
  // Domain pattern to category mapping
  const domainPatterns = [
    { patterns: ['.edu', 'learn', 'course', 'academy', 'training'], category: 'Education' },
    { patterns: ['music', 'audio', 'podcast', 'radio'], category: 'Music' },
    { patterns: ['video', 'stream', 'watch', 'tv', 'movie'], category: 'Entertainment' },
    { patterns: ['cloud', 'drive', 'storage', 'backup', 'sync'], category: 'Storage' },
    { patterns: ['vpn', 'security', 'antivirus', 'protect'], category: 'Security' },
    { patterns: ['game', 'gaming', 'play', 'esport'], category: 'Gaming' },
    { patterns: ['news', 'media', 'journal', 'times', 'post'], category: 'News & Media' },
    { patterns: ['health', 'fitness', 'workout', 'wellness', 'gym'], category: 'Health & Fitness' },
    { patterns: ['design', 'creative', 'art', 'photo', 'graphic'], category: 'Design' },
    { patterns: ['dev', 'code', 'git', 'api', 'hosting'], category: 'Development' },
    { patterns: ['chat', 'message', 'meet', 'call', 'video'], category: 'Communication' },
    { patterns: ['crm', 'sales', 'marketing', 'business', 'invoice'], category: 'Business' },
    { patterns: ['task', 'project', 'note', 'todo', 'productivity'], category: 'Productivity' }
  ]
  
  for (const { patterns, category } of domainPatterns) {
    if (patterns.some(pattern => domain.includes(pattern))) {
      return category
    }
  }
  
  return null
}

/**
 * Classify service using OpenAI API
 * @param {string} serviceName - Service name
 * @param {string} websiteUrl - Website URL
 * @param {string} description - Service description
 * @returns {Promise<Object>} AI classification result
 */
async function classifyWithAI(serviceName, websiteUrl, description) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OpenAI API key not configured')
  }
  
  const prompt = `Classify this subscription service into ONE category.

Service: ${serviceName}
${websiteUrl ? `Website: ${websiteUrl}` : ''}
${description ? `Description: ${description}` : ''}

Available categories (choose exactly one):
- Entertainment
- Music
- Productivity
- Development
- Design
- Communication
- Storage
- Health & Fitness
- Gaming
- News & Media
- Education
- Business
- Security
- Other

Respond with ONLY the category name, nothing else.`

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 20,
        temperature: 0.3
      })
    })
    
    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`)
    }
    
    const data = await response.json()
    const category = data.choices[0]?.message?.content?.trim()
    
    // Validate the response is a valid category
    if (defaultCategories.includes(category)) {
      return { category, confidence: 0.85 }
    }
    
    // Try to match partial response
    const matchedCategory = defaultCategories.find(c => 
      c.toLowerCase() === category?.toLowerCase() ||
      category?.toLowerCase().includes(c.toLowerCase())
    )
    
    if (matchedCategory) {
      return { category: matchedCategory, confidence: 0.75 }
    }
    
    return { category: 'Other', confidence: 0.3 }
    
  } catch (error) {
    console.error('AI classification error:', error)
    throw error
  }
}

/**
 * Batch classify multiple services
 * @param {Array<Object>} services - Array of { name, url, description }
 * @returns {Promise<Array<Object>>} Classification results
 */
export async function batchClassify(services) {
  const results = await Promise.all(
    services.map(async (service) => {
      const result = await smartCategoryAssignment(
        service.name,
        service.url,
        service.description
      )
      return {
        ...service,
        ...result
      }
    })
  )
  
  return results
}

/**
 * Get category suggestions based on partial input
 * @param {string} partialName - Partial service name
 * @returns {Array<Object>} Suggested services with categories
 */
export function getCategorySuggestions(partialName) {
  const matches = searchServices(partialName, 5)
  
  return matches.map(match => ({
    name: match.name,
    category: match.category,
    icon: match.icon,
    color: match.color,
    confidence: match.score
  }))
}

/**
 * Validate if a category is valid
 * @param {string} category - Category to validate
 * @returns {boolean} Whether the category is valid
 */
export function isValidCategory(category) {
  return defaultCategories.includes(category)
}

/**
 * Get category icon (Lucide icon name)
 * @param {string} category - Category name
 * @returns {string} Icon name
 */
export function getCategoryIcon(category) {
  const icons = {
    'Entertainment': 'tv',
    'Music': 'music',
    'Productivity': 'briefcase',
    'Development': 'code',
    'Design': 'palette',
    'Communication': 'message-circle',
    'Storage': 'hard-drive',
    'Health & Fitness': 'heart',
    'Gaming': 'gamepad-2',
    'News & Media': 'newspaper',
    'Education': 'graduation-cap',
    'Business': 'building',
    'Security': 'shield',
    'Other': 'box'
  }
  
  return icons[category] || 'box'
}

/**
 * Get category color
 * @param {string} category - Category name
 * @returns {string} Hex color
 */
export function getCategoryColor(category) {
  const colors = {
    'Entertainment': '#E50914',
    'Music': '#1DB954',
    'Productivity': '#0078D4',
    'Development': '#181717',
    'Design': '#F24E1E',
    'Communication': '#4A154B',
    'Storage': '#0061FF',
    'Health & Fitness': '#F59E0B',
    'Gaming': '#107C10',
    'News & Media': '#000000',
    'Education': '#0056D2',
    'Business': '#FF7A59',
    'Security': '#4687FF',
    'Other': '#6B7280'
  }
  
  return colors[category] || '#6B7280'
}

export default {
  smartCategoryAssignment,
  batchClassify,
  getCategorySuggestions,
  defaultCategories,
  isValidCategory,
  getCategoryIcon,
  getCategoryColor
}
