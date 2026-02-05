import { Client } from '@elastic/elasticsearch'
import { log } from '../logging/logger.js'
import { cache } from '../cache/cacheManager.js'
import { AppError } from '../errors/errorHandler.js'

class SearchService {
  constructor() {
    this.client = null
    this.isElasticsearchAvailable = false
    this.indexName = 'subscriptions'
  }

  async initialize() {
    try {
      if (process.env.ELASTICSEARCH_URL) {
        this.client = new Client({
          node: process.env.ELASTICSEARCH_URL,
          auth: process.env.ELASTICSEARCH_AUTH ? {
            username: process.env.ELASTICSEARCH_USERNAME,
            password: process.env.ELASTICSEARCH_PASSWORD
          } : undefined
        })

        // Test connection
        await this.client.ping()
        this.isElasticsearchAvailable = true
        
        // Create index if it doesn't exist
        await this.createIndexIfNotExists()
        
        log.info('Elasticsearch connected and initialized')
      } else {
        log.info('Elasticsearch URL not provided, using fallback search')
      }
    } catch (error) {
      log.error('Failed to initialize Elasticsearch', error)
      this.isElasticsearchAvailable = false
    }
  }

  async createIndexIfNotExists() {
    try {
      const indexExists = await this.client.indices.exists({
        index: this.indexName
      })

      if (!indexExists) {
        await this.client.indices.create({
          index: this.indexName,
          body: {
            mappings: {
              properties: {
                userId: { type: 'keyword' },
                serviceName: { 
                  type: 'text',
                  analyzer: 'standard',
                  fields: {
                    keyword: { type: 'keyword' }
                  }
                },
                description: { 
                  type: 'text',
                  analyzer: 'standard'
                },
                category: { type: 'keyword' },
                tags: { type: 'keyword' },
                cost: {
                  type: 'object',
                  properties: {
                    amount: { type: 'float' },
                    currency: { type: 'keyword' }
                  }
                },
                billingCycle: { type: 'keyword' },
                nextBillingDate: { type: 'date' },
                createdAt: { type: 'date' },
                updatedAt: { type: 'date' },
                isActive: { type: 'boolean' },
                reminderEnabled: { type: 'boolean' }
              }
            },
            settings: {
              analysis: {
                analyzer: {
                  subscription_analyzer: {
                    type: 'custom',
                    tokenizer: 'standard',
                    filters: ['lowercase', 'stop', 'subscription_synonym']
                  }
                },
                filter: {
                  subscription_synonym: {
                    type: 'synonym',
                    synonyms: [
                      'netflix,streaming,video',
                      'spotify,music,audio',
                      'office,microsoft,word,excel',
                      'adobe,photoshop,creative',
                      'aws,amazon,cloud',
                      'gym,fitness,workout'
                    ]
                  }
                }
              }
            }
          }
        })
        log.info('Elasticsearch index created successfully')
      }
    } catch (error) {
      log.error('Failed to create Elasticsearch index', error)
    }
  }

  // Index a subscription document
  async indexSubscription(subscription) {
    if (!this.isElasticsearchAvailable) return

    try {
      await this.client.index({
        index: this.indexName,
        id: subscription._id.toString(),
        body: {
          userId: subscription.userId.toString(),
          serviceName: subscription.service.name,
          description: subscription.description || '',
          category: subscription.service.category,
          tags: subscription.tags || [],
          cost: subscription.cost,
          billingCycle: subscription.billingCycle,
          nextBillingDate: subscription.nextBillingDate,
          createdAt: subscription.createdAt,
          updatedAt: subscription.updatedAt,
          isActive: subscription.isActive,
          reminderEnabled: subscription.reminderEnabled
        }
      })
    } catch (error) {
      log.error('Failed to index subscription', error, { subscriptionId: subscription._id })
    }
  }

  // Remove a subscription from index
  async removeSubscription(subscriptionId) {
    if (!this.isElasticsearchAvailable) return

    try {
      await this.client.delete({
        index: this.indexName,
        id: subscriptionId.toString()
      })
    } catch (error) {
      log.error('Failed to remove subscription from index', error, { subscriptionId })
    }
  }

  // Bulk index multiple subscriptions
  async bulkIndexSubscriptions(subscriptions) {
    if (!this.isElasticsearchAvailable || !subscriptions.length) return

    try {
      const body = []
      
      subscriptions.forEach(subscription => {
        body.push({
          index: {
            _index: this.indexName,
            _id: subscription._id.toString()
          }
        })
        body.push({
          userId: subscription.userId.toString(),
          serviceName: subscription.service.name,
          description: subscription.description || '',
          category: subscription.service.category,
          tags: subscription.tags || [],
          cost: subscription.cost,
          billingCycle: subscription.billingCycle,
          nextBillingDate: subscription.nextBillingDate,
          createdAt: subscription.createdAt,
          updatedAt: subscription.updatedAt,
          isActive: subscription.isActive,
          reminderEnabled: subscription.reminderEnabled
        })
      })

      await this.client.bulk({ body })
      log.info('Bulk indexed subscriptions', { count: subscriptions.length })
    } catch (error) {
      log.error('Failed to bulk index subscriptions', error)
    }
  }

  // Advanced search with Elasticsearch
  async searchSubscriptions(userId, searchParams) {
    const {
      query = '',
      category,
      minCost,
      maxCost,
      billingCycle,
      tags = [],
      isActive,
      sortBy = 'relevance',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
      includeInactive = false
    } = searchParams

    // Generate cache key
    const cacheKey = cache.search.get(userId, query, searchParams)
    
    try {
      // Check cache first
      const cachedResults = await cache.search.get(userId, query, searchParams)
      if (cachedResults) {
        return cachedResults
      }

      let results
      
      if (this.isElasticsearchAvailable) {
        results = await this.elasticsearchSearch(userId, searchParams)
      } else {
        results = await this.fallbackSearch(userId, searchParams)
      }

      // Cache results for 5 minutes
      await cache.search.set(userId, query, searchParams, results, 300)
      
      return results
    } catch (error) {
      log.error('Search failed', error, { userId, searchParams })
      throw new AppError('Search operation failed', 500)
    }
  }

  async elasticsearchSearch(userId, searchParams) {
    const {
      query = '',
      category,
      minCost,
      maxCost,
      billingCycle,
      tags = [],
      isActive,
      sortBy = 'relevance',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
      includeInactive = false
    } = searchParams

    const must = [
      { term: { userId: userId.toString() } }
    ]

    const filter = []

    // Add active filter unless including inactive
    if (!includeInactive) {
      filter.push({ term: { isActive: true } })
    } else if (isActive !== undefined) {
      filter.push({ term: { isActive } })
    }

    // Add text search
    if (query.trim()) {
      must.push({
        multi_match: {
          query: query.trim(),
          fields: [
            'serviceName^3', // Boost service name matches
            'serviceName.keyword^2',
            'description',
            'tags^1.5'
          ],
          type: 'best_fields',
          fuzziness: 'AUTO',
          operator: 'and'
        }
      })
    }

    // Add category filter
    if (category) {
      filter.push({ term: { category } })
    }

    // Add cost range filter
    if (minCost !== undefined || maxCost !== undefined) {
      const costRange = {}
      if (minCost !== undefined) costRange.gte = minCost
      if (maxCost !== undefined) costRange.lte = maxCost
      
      filter.push({
        range: { 'cost.amount': costRange }
      })
    }

    // Add billing cycle filter
    if (billingCycle && billingCycle.length > 0) {
      filter.push({
        terms: { billingCycle: Array.isArray(billingCycle) ? billingCycle : [billingCycle] }
      })
    }

    // Add tags filter
    if (tags.length > 0) {
      filter.push({
        terms: { tags }
      })
    }

    // Build sort
    const sort = []
    if (sortBy === 'relevance' && query.trim()) {
      sort.push('_score')
    } else {
      const sortField = this.getSortField(sortBy)
      sort.push({
        [sortField]: {
          order: sortOrder,
          missing: '_last'
        }
      })
    }

    const searchBody = {
      query: {
        bool: {
          must,
          filter
        }
      },
      sort,
      from: (page - 1) * limit,
      size: limit,
      highlight: {
        fields: {
          serviceName: {},
          description: {}
        },
        pre_tags: ['<mark>'],
        post_tags: ['</mark>']
      }
    }

    const response = await this.client.search({
      index: this.indexName,
      body: searchBody
    })

    const hits = response.body.hits
    const subscriptions = hits.hits.map(hit => ({
      ...hit._source,
      _id: hit._id,
      _score: hit._score,
      highlights: hit.highlight
    }))

    return {
      subscriptions,
      pagination: {
        page,
        limit,
        total: hits.total.value,
        pages: Math.ceil(hits.total.value / limit)
      },
      searchMeta: {
        query: query.trim(),
        filters: {
          category,
          minCost,
          maxCost,
          billingCycle,
          tags,
          isActive
        },
        sortBy,
        sortOrder,
        executionTime: response.body.took
      }
    }
  }

  // Fallback search using MongoDB aggregation
  async fallbackSearch(userId, searchParams) {
    // This would typically use your MongoDB models
    // For now, return a placeholder implementation
    log.info('Using fallback search (MongoDB)', { userId })
    
    // In a real implementation, you would:
    // 1. Import your Subscription model
    // 2. Build MongoDB aggregation pipeline
    // 3. Execute the search with proper filters
    
    return {
      subscriptions: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        pages: 0
      },
      searchMeta: {
        query: searchParams.query || '',
        filters: {},
        sortBy: 'createdAt',
        sortOrder: 'desc',
        fallback: true
      }
    }
  }

  getSortField(sortBy) {
    const sortFieldMap = {
      serviceName: 'serviceName.keyword',
      cost: 'cost.amount',
      nextBillingDate: 'nextBillingDate',
      createdAt: 'createdAt',
      updatedAt: 'updatedAt'
    }
    
    return sortFieldMap[sortBy] || 'createdAt'
  }

  // Search suggestions/autocomplete
  async getSearchSuggestions(userId, query, limit = 10) {
    if (!this.isElasticsearchAvailable || !query.trim()) {
      return []
    }

    try {
      const response = await this.client.search({
        index: this.indexName,
        body: {
          query: {
            bool: {
              must: [
                { term: { userId: userId.toString() } },
                {
                  multi_match: {
                    query: query.trim(),
                    fields: ['serviceName', 'serviceName.keyword^2'],
                    type: 'bool_prefix'
                  }
                }
              ]
            }
          },
          size: limit,
          _source: ['serviceName', 'category']
        }
      })

      const suggestions = response.body.hits.hits.map(hit => ({
        serviceName: hit._source.serviceName,
        category: hit._source.category
      }))

      // Remove duplicates
      const uniqueSuggestions = suggestions.filter((suggestion, index, array) => 
        array.findIndex(s => s.serviceName === suggestion.serviceName) === index
      )

      return uniqueSuggestions
    } catch (error) {
      log.error('Failed to get search suggestions', error)
      return []
    }
  }

  // Get popular search terms
  async getPopularSearches(userId, limit = 10) {
    // This would typically track search queries in a separate index
    // For now, return common subscription categories/services
    return [
      { term: 'netflix', category: 'Entertainment', count: 245 },
      { term: 'spotify', category: 'Entertainment', count: 189 },
      { term: 'office', category: 'Productivity', count: 156 },
      { term: 'adobe', category: 'Design', count: 134 },
      { term: 'gym', category: 'Health & Fitness', count: 98 }
    ]
  }

  // Analytics for search
  async getSearchAnalytics(userId, timeframe = '30d') {
    // This would provide insights into user search patterns
    return {
      totalSearches: 0,
      topQueries: [],
      searchSuccessRate: 0,
      avgResultsPerSearch: 0,
      noResultsQueries: []
    }
  }

  // Reindex all subscriptions for a user
  async reindexUserSubscriptions(userId, subscriptions) {
    if (!this.isElasticsearchAvailable) return

    try {
      // First, delete all existing documents for this user
      await this.client.deleteByQuery({
        index: this.indexName,
        body: {
          query: {
            term: { userId: userId.toString() }
          }
        }
      })

      // Then bulk index the new data
      if (subscriptions.length > 0) {
        await this.bulkIndexSubscriptions(subscriptions)
      }

      log.info('Reindexed user subscriptions', { userId, count: subscriptions.length })
    } catch (error) {
      log.error('Failed to reindex user subscriptions', error, { userId })
    }
  }
}

// Create singleton instance
const searchService = new SearchService()

// Advanced search interface
export const search = {
  // Initialize the search service
  initialize: () => searchService.initialize(),

  // Main search function
  search: (userId, searchParams) => searchService.searchSubscriptions(userId, searchParams),

  // Search suggestions
  suggestions: (userId, query, limit) => searchService.getSearchSuggestions(userId, query, limit),

  // Popular searches
  popular: (userId, limit) => searchService.getPopularSearches(userId, limit),

  // Analytics
  analytics: (userId, timeframe) => searchService.getSearchAnalytics(userId, timeframe),

  // Index management
  indexSubscription: (subscription) => searchService.indexSubscription(subscription),
  removeSubscription: (subscriptionId) => searchService.removeSubscription(subscriptionId),
  bulkIndex: (subscriptions) => searchService.bulkIndexSubscriptions(subscriptions),
  reindexUser: (userId, subscriptions) => searchService.reindexUserSubscriptions(userId, subscriptions),

  // Health check
  isAvailable: () => searchService.isElasticsearchAvailable
}

// Search query builder helper
export const buildSearchQuery = (params) => {
  const {
    q,
    category,
    min_cost,
    max_cost,
    billing_cycle,
    tags,
    is_active = true,
    sort = 'relevance',
    order = 'desc',
    page = 1,
    limit = 20
  } = params

  return {
    query: q || '',
    category: category || undefined,
    minCost: min_cost ? parseFloat(min_cost) : undefined,
    maxCost: max_cost ? parseFloat(max_cost) : undefined,
    billingCycle: billing_cycle ? (Array.isArray(billing_cycle) ? billing_cycle : [billing_cycle]) : undefined,
    tags: tags ? (Array.isArray(tags) ? tags : [tags]) : [],
    isActive: is_active === 'true' || is_active === true,
    sortBy: sort,
    sortOrder: order,
    page: parseInt(page),
    limit: Math.min(parseInt(limit), 100) // Cap at 100 results per page
  }
}

export default {
  SearchService,
  searchService,
  search,
  buildSearchQuery
}
