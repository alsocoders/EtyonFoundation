/**
 * Standard Server-Side Pagination Utility for Etyon Foundation API
 * Provides uniform aggregation-based pagination with total records, total pages,
 * search querying, and sorting.
 */

/**
 * Extracts and sanitizes pagination query parameters from Fastify request
 * @param {object} request - Fastify request object
 * @param {number} defaultLimit - Fallback page size
 */
export function getPaginationParams(request, defaultLimit = 10) {
  const query = request.query || {}

  const page = Math.max(1, parseInt(query.page, 10) || 1)
  const limit = Math.min(500, Math.max(1, parseInt(query.limit, 10) || defaultLimit))
  const skip = (page - 1) * limit

  // If caller explicitly passes paginate=false or all=true, disable facet slicing
  const isPaginated = query.paginate !== 'false' && query.all !== 'true'

  return {
    page,
    limit,
    skip,
    isPaginated,
    sortBy: query.sortBy || 'createdAt',
    sortOrder: query.sortOrder === 'asc' || query.sortOrder === '1' ? 1 : -1,
  }
}

/**
 * Executes a MongoDB aggregation pipeline with faceted pagination
 *
 * @param {import('mongoose').Model} Model - Mongoose model to query
 * @param {Array<object>} baseStages - Aggregation stages before pagination ($match, $lookup, $addFields, etc.)
 * @param {object} options - Configuration options
 * @param {number} options.page - Current page number
 * @param {number} options.limit - Page size
 * @param {number} options.skip - Records to skip
 * @param {boolean} options.isPaginated - Whether to return paginated payload
 * @param {object} options.sort - Sort object, e.g. { createdAt: -1 }
 * @param {object} options.project - Optional $project stage for items
 * @param {Function} options.transform - Optional mapping function for each doc
 */
export async function paginateAggregation(Model, baseStages = [], options = {}) {
  const {
    page = 1,
    limit = 10,
    skip = 0,
    isPaginated = true,
    project = null,
    transform = null,
  } = options

  // Dynamic sort resolution from options.sort or options.sortBy & options.sortOrder
  const sort =
    options.sort ||
    (options.sortBy
      ? { [options.sortBy]: options.sortOrder !== undefined ? options.sortOrder : -1 }
      : { createdAt: -1 })

  // 1. If pagination is disabled, return flat array in backwards-compatible structure
  if (!isPaginated) {
    const unpaginatedStages = [...baseStages]
    if (sort) unpaginatedStages.push({ $sort: sort })
    if (project) unpaginatedStages.push({ $project: project })

    const rawDocs = await Model.aggregate(unpaginatedStages)
    const items = typeof transform === 'function' ? rawDocs.map(transform) : rawDocs

    return {
      items,
      pagination: {
        total: items.length,
        page: 1,
        limit: items.length || limit,
        totalPages: 1,
        hasPrevPage: false,
        hasNextPage: false,
        prevPage: null,
        nextPage: null,
      },
    }
  }

  // 2. Build faceted aggregation pipeline
  const itemPipeline = []
  if (sort) itemPipeline.push({ $sort: sort })
  if (skip > 0) itemPipeline.push({ $skip: skip })
  itemPipeline.push({ $limit: limit })
  if (project) itemPipeline.push({ $project: project })

  const facetPipeline = [
    ...baseStages,
    {
      $facet: {
        items: itemPipeline,
        totalCount: [{ $count: 'count' }],
      },
    },
  ]

  const aggregateResult = await Model.aggregate(facetPipeline)
  const facetData = aggregateResult[0] || { items: [], totalCount: [] }

  const total = facetData.totalCount?.[0]?.count || 0
  const rawItems = facetData.items || []
  const items = typeof transform === 'function' ? rawItems.map(transform) : rawItems

  const totalPages = Math.ceil(total / limit) || 1
  const hasPrevPage = page > 1
  const hasNextPage = page < totalPages

  return {
    items,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasPrevPage,
      hasNextPage,
      prevPage: hasPrevPage ? page - 1 : null,
      nextPage: hasNextPage ? page + 1 : null,
    },
  }
}

/**
 * Standard helper to send paginated response or raw array if paginate=false was requested
 */
export function sendPaginatedResponse(reply, result, request) {
  const query = request.query || {}
  // If caller explicitly requested paginate=false, send raw array items directly
  if (query.paginate === 'false' || query.all === 'true') {
    return reply.send(result.items)
  }
  return reply.send(result)
}
