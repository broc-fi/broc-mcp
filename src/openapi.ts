export function buildOpenApiSpec(serverBaseUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Broc Financial Assistant API (Clara & Clive)',
      version: '1.0.0',
      description:
        'Self-contained API for Broc (broc.fi) powering ChatGPT Actions, Claude integrations, and REST clients: Multi-Bank CSV Statement Analyzer, Sankey Cash Flow Mapper, Irish Price Comparison ("Help Me Shop"), Broc Blog, and Broc Official Documentation.'
    },
    servers: [{ url: serverBaseUrl, description: 'Broc MCP & Plugin Server' }],
    paths: {
      '/api/v1/csv/analyze': {
        post: {
          operationId: 'analyzeBankCsv',
          summary: 'Analyze one or more bank CSV statements locally (Revolut, AIB, BOI, PTSB, N26, Bunq, Monzo, generic)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    csvText: { type: 'string', description: 'Raw CSV text of the bank statement.' },
                    fileName: { type: 'string', description: 'Optional filename hint (e.g. revolut.csv).' },
                    sessionId: { type: 'string', description: 'Optional session ID for follow-up queries.' },
                    appendToExistingSession: { type: 'boolean' },
                    csvFiles: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          fileName: { type: 'string' },
                          csvText: { type: 'string' }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          responses: {
            '200': { description: 'Normalized monthly spending & savings audit report.' }
          }
        }
      },
      '/api/v1/csv/sample': {
        get: {
          operationId: 'getSampleSpendingAnalysis',
          summary: 'Get Clara’s sample Irish household bank statement analysis',
          responses: {
            '200': { description: 'Sample spending & savings audit report.' }
          }
        }
      },
      '/api/v1/csv/sankey': {
        post: {
          operationId: 'getCashFlowSankey',
          summary: 'Build a normalized monthly Sankey Cash Flow diagram (Inflows -> Account -> Categories)',
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    sessionId: { type: 'string' },
                    csvText: { type: 'string' },
                    fileName: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            '200': { description: 'Sankey nodes, links, and cash flow summary.' }
          }
        }
      },
      '/api/v1/csv/transactions': {
        get: {
          operationId: 'queryImportedTransactions',
          summary: 'Filter and search transactions in a locally imported CSV session',
          parameters: [
            { name: 'sessionId', in: 'query', schema: { type: 'string' } },
            { name: 'type', in: 'query', schema: { type: 'string', enum: ['expense', 'income', 'all'] } },
            { name: 'category', in: 'query', schema: { type: 'string' } },
            { name: 'merchant', in: 'query', schema: { type: 'string' } },
            { name: 'search', in: 'query', schema: { type: 'string' } },
            { name: 'minAmount', in: 'query', schema: { type: 'number' } },
            { name: 'maxAmount', in: 'query', schema: { type: 'number' } },
            { name: 'startDate', in: 'query', schema: { type: 'string' } },
            { name: 'endDate', in: 'query', schema: { type: 'string' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } }
          ],
          responses: {
            '200': { description: 'Matched normalized ledger rows.' }
          }
        }
      },
      '/api/v1/price-compare': {
        post: {
          operationId: 'comparePrices',
          summary: 'Compare Irish broadband, electricity, gas, dual-fuel, mobile, savings, insurance, or streaming deals (Clive)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['query'],
                  properties: {
                    query: { type: 'string', description: 'What to compare (e.g. 1Gb fibre broadband, EV electricity, savings).' },
                    category: {
                      type: 'string',
                      enum: ['broadband', 'electricity', 'gas', 'dual-fuel', 'mobile', 'savings', 'insurance', 'streaming']
                    },
                    currentProvider: { type: 'string' },
                    currentMonthlySpend: { type: 'number' },
                    depositBalanceEur: { type: 'number' },
                    currentAerPct: { type: 'number' },
                    preferences: { type: 'string' }
                  }
                }
              }
            }
          },
          responses: {
            '200': { description: 'Ranked Irish provider offers, savings math, Top Pick rationale, and switching tips.' }
          }
        }
      },
      '/api/v1/price-compare/categories': {
        get: {
          operationId: 'listPriceCompareCategories',
          summary: 'List supported Irish price comparison categories and benchmarks',
          responses: {
            '200': { description: 'Supported categories list.' }
          }
        }
      },
      '/api/v1/blog/posts': {
        get: {
          operationId: 'listBlogPosts',
          summary: 'List or search Broc Blog articles',
          parameters: [
            { name: 'query', in: 'query', schema: { type: 'string' } },
            { name: 'tag', in: 'query', schema: { type: 'string' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } }
          ],
          responses: {
            '200': { description: 'List of Broc Blog post summaries.' }
          }
        }
      },
      '/api/v1/blog/posts/{slug}': {
        get: {
          operationId: 'getBlogPost',
          summary: 'Get full Markdown content of a Broc Blog article by slug or title',
          parameters: [{ name: 'slug', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            '200': { description: 'Full Broc Blog article.' },
            '404': { description: 'Article not found.' }
          }
        }
      },
      '/api/v1/docs': {
        get: {
          operationId: 'getBrocDocs',
          summary: 'Search or retrieve official Broc product, pricing, GDPR security, legal, and founder documentation',
          parameters: [
            {
              name: 'topic',
              in: 'query',
              schema: { type: 'string' },
              description: 'overview, ai-team, pricing, security-gdpr, terms-disclaimer, team-links, llms-full, all, or a search phrase.'
            }
          ],
          responses: {
            '200': { description: 'Matched Broc documentation sections.' }
          }
        }
      }
    }
  };
}

