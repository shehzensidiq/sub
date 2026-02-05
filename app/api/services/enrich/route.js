import { NextResponse } from 'next/server'
import connectDB from '@/lib/mongodb'
import ServiceCache from '@/lib/models/ServiceCache'
import { fetchServiceLogo, generateServiceColor, extractDomain } from '@/lib/services/logoService'
import { smartCategoryAssignment } from '@/lib/services/categoryService'
import { getServiceByName, searchServices as searchKnownServices } from '@/lib/data/serviceDatabase'

/**
 * POST /api/services/enrich
 * Enriches service data with logo, category, and color
 */
export async function POST(request) {
  try {
    const body = await request.json()
    const { serviceName, websiteUrl, description, forceRefresh = false } = body
    
    if (!serviceName || serviceName.trim().length < 2) {
      return NextResponse.json({
        success: false,
        message: 'Service name is required (minimum 2 characters)'
      }, { status: 400 })
    }
    
    const normalizedName = serviceName.toLowerCase().trim()
    
    await connectDB()
    
    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cached = await ServiceCache.findByName(normalizedName)
      if (cached && !cached.isExpired()) {
        await cached.incrementUsage()
        return NextResponse.json({
          success: true,
          source: 'cache',
          data: {
            name: cached.displayName,
            icon: cached.logo.iconName,
            logoUrl: cached.logo.url,
            logoProvider: cached.logo.provider,
            category: cached.category.name,
            categoryConfidence: cached.category.confidence,
            categoryMethod: cached.category.method,
            color: cached.color,
            domain: cached.domain,
            keywords: cached.keywords
          }
        })
      }
    }
    
    // Check known services database first
    const knownService = getServiceByName(serviceName)
    
    if (knownService) {
      // Cache the known service
      const { service: cachedService } = await ServiceCache.getOrCreate(normalizedName, {
        displayName: knownService.name,
        logo: {
          url: `https://cdn.simpleicons.org/${knownService.icon}`,
          provider: 'simpleicons',
          iconName: knownService.icon
        },
        category: {
          name: knownService.category,
          confidence: 1.0,
          method: 'exact_match'
        },
        color: knownService.color,
        domain: knownService.domain,
        keywords: knownService.keywords || [],
        isKnownService: true,
        source: 'database'
      })
      
      return NextResponse.json({
        success: true,
        source: 'database',
        data: {
          name: knownService.name,
          icon: knownService.icon,
          logoUrl: `https://cdn.simpleicons.org/${knownService.icon}`,
          logoProvider: 'simpleicons',
          category: knownService.category,
          categoryConfidence: 1.0,
          categoryMethod: 'exact_match',
          color: knownService.color,
          domain: knownService.domain,
          keywords: knownService.keywords || []
        }
      })
    }
    
    // For unknown services, try to enrich
    const domain = websiteUrl ? extractDomain(websiteUrl) : null
    
    // Fetch logo
    const logoResult = await fetchServiceLogo(serviceName, websiteUrl)
    
    // Determine category
    const categoryResult = await smartCategoryAssignment(serviceName, websiteUrl, description)
    
    // Generate color
    const color = generateServiceColor(serviceName)
    
    // Create enriched data
    const enrichedData = {
      displayName: serviceName,
      logo: {
        url: logoResult.url,
        provider: logoResult.provider,
        iconName: null
      },
      category: {
        name: categoryResult.category,
        confidence: categoryResult.confidence,
        method: categoryResult.method
      },
      color: color,
      domain: domain,
      keywords: [],
      isKnownService: false,
      source: 'api'
    }
    
    // Cache the result
    await ServiceCache.getOrCreate(normalizedName, enrichedData)
    
    return NextResponse.json({
      success: true,
      source: 'api',
      data: {
        name: serviceName,
        icon: null,
        logoUrl: logoResult.url,
        logoProvider: logoResult.provider,
        category: categoryResult.category,
        categoryConfidence: categoryResult.confidence,
        categoryMethod: categoryResult.method,
        color: color,
        domain: domain,
        keywords: []
      }
    })
    
  } catch (error) {
    console.error('Error enriching service:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      error: error.message
    }, { status: 500 })
  }
}

/**
 * GET /api/services/enrich?name=serviceName
 * Quick lookup for a service
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const serviceName = searchParams.get('name')
    
    if (!serviceName) {
      return NextResponse.json({
        success: false,
        message: 'Service name is required'
      }, { status: 400 })
    }
    
    // Check known services first
    const knownService = getServiceByName(serviceName)
    
    if (knownService) {
      return NextResponse.json({
        success: true,
        source: 'database',
        data: {
          name: knownService.name,
          icon: knownService.icon,
          logoUrl: `https://cdn.simpleicons.org/${knownService.icon}`,
          category: knownService.category,
          color: knownService.color,
          domain: knownService.domain
        }
      })
    }
    
    await connectDB()
    
    // Check cache
    const cached = await ServiceCache.findByName(serviceName)
    
    if (cached) {
      await cached.incrementUsage()
      return NextResponse.json({
        success: true,
        source: 'cache',
        data: {
          name: cached.displayName,
          icon: cached.logo.iconName,
          logoUrl: cached.logo.url,
          category: cached.category.name,
          color: cached.color,
          domain: cached.domain
        }
      })
    }
    
    // Not found
    return NextResponse.json({
      success: false,
      message: 'Service not found. Use POST to enrich.',
      suggestion: 'Try searching or use the POST endpoint to enrich this service'
    }, { status: 404 })
    
  } catch (error) {
    console.error('Error looking up service:', error)
    return NextResponse.json({
      success: false,
      message: 'Internal server error'
    }, { status: 500 })
  }
}
