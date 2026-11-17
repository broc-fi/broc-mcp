export function buildOpenApiSpec(serverBaseUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Broc Financial Assistant API (Clara & Clive)',
      version: '1.1.0',
      description:
        'Self-contained API for Broc (broc.fi — "Where financial noise becomes peace") powering ChatGPT Actions, Claude integrations, zero-install LLM web fetchers, and REST clients: Multi-Bank CSV Statement Analyzer (with native ChatGPT `openaiFileIdRefs` file attachment support), Sankey Cash Flow Mapper, Irish Price Comparison ("Help Me Shop"), Broc Blog, and Official Broc Documentation.'
    },
    servers: [{ url: serverBaseUrl, description: 'Broc MCP & AI Plugin Server' }],
    paths: {
      '/api/v1/csv/analyze': {
        post: {
          operationId: 'analyzeBankCsv',
          summary:
            'Analyze one or more bank CSV statements attached or pasted in chat (Revolut, AIB, BOI, PTSB, N26, Bunq, Monzo, Nationwide, generic)',
          'x-openai-isConsequential': false,
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    openaiFileIdRefs: {
                      type: 'array',
                      items: { type: 'string' },
                      description:
                        'Automatically populated by ChatGPT when the user attaches CSV statement files in the chat window.'
                    },
                    csvText: {
                      type: 'string',
                      description: 'Raw CSV text of the bank statement (if pasted or read directly).'
                    },
                    csvBase64: {
                      type: 'string',
                      description: 'Optional base64-encoded CSV file bytes.'
                    },
                    csvUrl: {
                      type: 'string',
                      description: 'Optional public HTTPS URL to a CSV statement.'
                    },
                    fileName: {
                      type: 'string',
                      description: 'Optional filename hint (e.g. revolut_oct2026.csv).'
                    },
                    sessionId: {
                      type: 'string',
                      description:
                        'Optional opaque session token (`broc_sess_...`) from a prior call when setting `appendToExistingSession: true`.'
                    },
                    appendToExistingSession: {
                      type: 'boolean',
                      description: 'Set true to merge into an existing `broc_sess_...` session.'
                    },
                    csvFiles: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          fileName: { type: 'string' },
                          csvText: { type: 'string' },
                          csvBase64: { type: 'string' },
                          csvUrl: { type: 'string' }
                        }
                      }
                    }
                  }
                }
              },
              'text/csv': {
                schema: {
                  type: 'string',
                  description: 'Raw CSV statement uploaded directly as request body.'
                }
              }
            }
          },
          responses: {
            '200': {
              description:
                'Normalized monthly spending & savings audit report plus an isolated ephemeral `sessionId` (`broc_sess_...`).'
            }
          }
        }
      },
      '/api/v1/csv/sample': {
        get: {
          operationId: 'getSampleSpendingAnalysis',
          summary: 'Get Clara’s sample Irish household bank statement analysis and Broc overview',
          responses: {
            '200': { description: 'Sample spending & savings audit report.' }
          }
        }
      },
      '/api/v1/csv/sankey': {
        post: {
          operationId: 'getCashFlowSankey',
          summary: 'Build a normalized monthly Sankey Cash Flow diagram (Inflows -> Account -> Categories)',
          'x-openai-isConsequential': false,
          requestBody: {
            required: false,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    sessionId: {
                      type: 'string',
                      description: 'Opaque `broc_sess_...` token returned by analyzeBankCsv.'
                    },
                    openaiFileIdRefs: {
                      type: 'array',
                      items: { type: 'string' },
                      description: 'Automatically populated by ChatGPT when CSV files are attached in chat.'
                    },
                    csvText: { type: 'string' },
                    csvBase64: { type: 'string' },
                    csvUrl: { type: 'string' },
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
          summary: 'Filter and search transactions in an isolated CSV session',
          parameters: [
            {
              name: 'sessionId',
              in: 'query',
              required: true,
              description: 'Opaque `broc_sess_...` session token returned by analyzeBankCsv.',
              schema: { type: 'string' }
            },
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
      '/api/v1/csv/session': {
        delete: {
          operationId: 'clearStatementSession',
          summary: 'Immediately delete an ephemeral CSV statement session from memory',
          parameters: [
            {
              name: 'sessionId',
              in: 'query',
              required: true,
              description: 'Opaque `broc_sess_...` session token to wipe.',
              schema: { type: 'string' }
            }
          ],
          responses: {
            '200': { description: 'Session cleared confirmation.' }
          }
        }
      },
      '/api/v1/price-compare': {
        get: {
          operationId: 'comparePricesGet',
          summary: 'Query Clive Irish price comparisons via GET (friendly for web-browsing LLMs)',
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'What to compare (e.g. broadband, electricity, savings).' },
            {
              name: 'category',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['broadband', 'electricity', 'gas', 'dual-fuel', 'mobile', 'savings', 'insurance', 'streaming']
              }
            },
            { name: 'currentProvider', in: 'query', schema: { type: 'string' } },
            { name: 'currentMonthlySpend', in: 'query', schema: { type: 'number' } },
            { name: 'depositBalanceEur', in: 'query', schema: { type: 'number' } },
            { name: 'currentAerPct', in: 'query', schema: { type: 'number' } },
            { name: 'preferences', in: 'query', schema: { type: 'string' } }
          ],
          responses: {
            '200': { description: 'Ranked Irish provider offers, savings math, and switching checklist.' }
          }
        },
        post: {
          operationId: 'comparePrices',
          summary: 'Compare Irish broadband, electricity, gas, dual-fuel, mobile, savings, insurance, or streaming deals (Clive)',
          'x-openai-isConsequential': false,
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
          summary: 'Search or retrieve official Broc product, purpose, pricing, GDPR security, legal, and founder documentation',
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
