import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import ServiceCache from '@/lib/models/ServiceCache'
import { searchServices as searchKnownServices, getServiceByName } from '@/lib/data/serviceDatabase'

/**
 * GET /api/services/search?q=query
 * Search for services with autocomplete support
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q')
    const limit = Math.min(parseInt(searchParams.get('limit') || '10'), 20)
    
    if (!query || query.length < 2) {
      return NextResponse.json({
        success: true,
        data: [],
        message: 'Query must be at least 2 characters'
      })
    }
    
    // Search known services database first (local, fast)
    const knownResults = searchKnownServices(query, limit)
    
    // Map to consistent format
    const formattedKnownResults = knownResults.map(service => ({
      name: service.name,
      icon: service.icon,
      logoUrl: `https://cdn.simpleicons.org/${service.icon}`,
      category: service.category,
      color: service.color,
      domain: service.domain,
      score: service.score,
      source: 'database',
      isKnownService: true
    }))
    
    // If we have enough results from known services, return them
    if (formattedKnownResults.length >= limit) {
      return NextResponse.json({
        success: true,
        data: formattedKnownResults.slice(0, limit),
        total: formattedKnownResults.length,
        source: 'database'
      })
    }
    
    // Search cache for additional results
    await connectDB()
    
    const cachedResults = await ServiceCache.searchServices(query, limit - formattedKnownResults.length)
    
    const formattedCachedResults = cachedResults
      .filter(cached => !formattedKnownResults.some(known => 
        known.name.toLowerCase() === cached.displayName.toLowerCase()
      ))
      .map(cached => ({
        name: cached.displayName,
        icon: cached.logo.iconName,
        logoUrl: cached.logo.url,
        category: cached.category.name,
        color: cached.color,
        domain: cached.domain,
        score: 0.5,
        source: 'cache',
        isKnownService: false
      }))
    
    // Combine and return
    const allResults = [...formattedKnownResults, ...formattedCachedResults]
      .slice(0, limit)
    
    return NextResponse.json({
      success: true,
      data: allResults,
      total: allResults.length,
      sources: {
        database: formattedKnownResults.length,
        cache: formattedCachedResults.length
      }
    })
    
  } catch (error) {
    console.error('Error searching services:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 })
  }
}

/**
 * GET /api/services/search/popular
 * Get popular/commonly used services
 */
export async function POST(request) {
  try {
    const body = await request.json()
    const { action } = body
    
    if (action === 'popular') {
      await connectDB()
      
      // Get popular services from cache
      const popular = await ServiceCache.getPopularServices(20)
      
      // Get some known services as defaults
      const defaultServices = [
        'netflix', 'spotify', 'github', 'adobe creative cloud', 
        'notion', 'slack', 'dropbox', 'zoom', 'figma', 'canva'
      ].map(name => getServiceByName(name)).filter(Boolean)
      
      const formattedPopular = popular.map(service => ({
        name: service.displayName,
        icon: service.logo.iconName,
        logoUrl: service.logo.url,
        category: service.category.name,
        color: service.color,
        usageCount: service.usageCount
      }))
      
      const formattedDefaults = defaultServices.map(service => ({
        name: service.name,
        icon: service.icon,
        logoUrl: `https://cdn.simpleicons.org/${service.icon}`,
        category: service.category,
        color: service.color,
        usageCount: 0
      }))
      
      // Merge and deduplicate
      const combined = [...formattedPopular]
      formattedDefaults.forEach(def => {
        if (!combined.some(p => p.name.toLowerCase() === def.name.toLowerCase())) {
          combined.push(def)
        }
      })
      
      return NextResponse.json({
        success: true,
        data: combined.slice(0, 20)
      })
    }
    
    if (action === 'categories') {
      // Return available categories with icons and colors
      const { defaultCategories, getCategoryIcon, getCategoryColor } = await import('@/lib/services/categoryService')
      
      const categories = defaultCategories.map(cat => ({
        name: cat,
        icon: getCategoryIcon(cat),
        color: getCategoryColor(cat)
      }))
      
      return NextResponse.json({
        success: true,
        data: categories
      })
    }
    
    return NextResponse.json({
      success: false,
      message: 'Invalid action'
    }, { status: 400 })
    
  } catch (error) {
    console.error('Error in services search:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
