export function buildOpenApiSpec(serverBaseUrl: string) {
  return {
    openapi: '3.1.0',
    info: {
      title: 'Broc Financial Assistant API (Clara, Clive & Data Lab)',
      version: '1.3.6',
      description:
        'Self-contained API for Broc (broc.fi — "Where financial noise becomes peace") powering ChatGPT Actions, Claude integrations, zero-install LLM web fetchers, and REST clients: Multi-Bank CSV Statement Analyzer (with native ChatGPT `openaiFileIdRefs` file attachment support), Sankey Cash Flow Mapper, Broc Data Lab (Dublin, Cork & Galway Rent, Mortgage, Commuter, Emigration, Childcare & 33% DIRT Calculators), Irish Price Comparison ("Help Me Shop"), Broc Blog, and Official Broc Documentation.'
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
          summary: 'Query indicative Irish household utility, deposit DIRT, home/motor insurance, and streaming benchmarks via GET (non-medical only)',
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Tariff topic within the 8 non-medical Irish household categories (e.g. broadband, electricity, savings, home/motor insurance). Health/medical insurance is not supported.' },
            {
              name: 'category',
              in: 'query',
              description: 'Supported Irish household bill category ("insurance" covers non-medical home & motor property insurance only).',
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
          summary: 'Benchmark indicative Irish broadband, electricity, gas, dual-fuel, mobile, deposit DIRT savings, home/motor insurance, or streaming tariffs (non-medical only)',
          'x-openai-isConsequential': false,
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['category'],
                  properties: {
                    category: {
                      type: 'string',
                      description: 'Required Irish household category ("insurance" covers non-medical home & motor property insurance only; health/medical insurance is not supported).',
                      enum: ['broadband', 'electricity', 'gas', 'dual-fuel', 'mobile', 'savings', 'insurance', 'streaming']
                    },
                    query: { type: 'string', description: 'Optional tariff filter (e.g. 1Gb fibre broadband, EV electricity, savings). Health/medical insurance is refused.' },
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
          summary: 'Search or retrieve official Broc product, Data Lab, purpose, pricing, GDPR security, legal, and founder documentation',
          parameters: [
            {
              name: 'topic',
              in: 'query',
              schema: { type: 'string' },
              description: 'overview, datalab, ai-team, pricing, security-gdpr, terms-disclaimer, team-links, llms-full, all, or a search phrase.'
            }
          ],
          responses: {
            '200': { description: 'Matched Broc documentation sections.' }
          }
        }
      },
      '/api/v1/datalab/housing': {
        get: {
          operationId: 'analyzeDublinHousing',
          summary: 'Evaluate Dublin (28 zones), Cork (25 zones) & Galway (24 zones) rent and mortgage affordability (RTB Q1 2026, CSO RPPI, CBI 4x/3.5x LTI, HTB & 2026 PAYE/USC/PRSI)',
          parameters: [
            { name: 'city', in: 'query', schema: { type: 'string', enum: ['dublin', 'cork', 'galway'] } },
            { name: 'mode', in: 'query', schema: { type: 'string', enum: ['rent', 'mortgage', 'both'] } },
            { name: 'salary', in: 'query', schema: { type: 'number' } },
            { name: 'filingStatus', in: 'query', schema: { type: 'string', enum: ['single', 'couple_dual'] } },
            { name: 'area', in: 'query', schema: { type: 'string' } },
            { name: 'buyerType', in: 'query', schema: { type: 'string', enum: ['ftb', 'mover'] } },
            { name: 'propertyType', in: 'query', schema: { type: 'string', enum: ['median_all', 'house_3bed', 'apt_2bed'] } },
            { name: 'useCbiException', in: 'query', schema: { type: 'boolean' } },
            { name: 'useHelpToBuy', in: 'query', schema: { type: 'boolean' } },
            { name: 'year', in: 'query', schema: { type: 'integer', default: 2026 } }
          ],
          responses: { '200': { description: 'Dublin, Cork, or Galway Rent & Mortgage Reality Map metrics.' } }
        }
      },
      '/api/v1/datalab/commuter': {
        get: {
          operationId: 'compareDublinCommuterTowns',
          summary: 'Compare Dublin (16 Leinster towns), Cork (8 Munster towns) & Galway (8 Connacht towns) commuter belts including CSO house prices, motorway tolls, EV/petrol fuel, 52% TaxSaver & commute hours',
          parameters: [
            { name: 'city', in: 'query', schema: { type: 'string', enum: ['dublin', 'cork', 'galway'] } },
            { name: 'officeDays', in: 'query', schema: { type: 'integer', default: 3 } },
            { name: 'commuteMode', in: 'query', schema: { type: 'string', enum: ['petrol', 'ev', 'public_taxsaver'] } },
            { name: 'town', in: 'query', schema: { type: 'string' } }
          ],
          responses: { '200': { description: 'Commuter belt towns ranked by true all-in monthly cost.' } }
        }
      },
      '/api/v1/datalab/emigrate': {
        get: {
          operationId: 'simulateIrelandEmigration',
          summary: 'Compare Irish net pay, rent, employer super/pension & €50k deposit sprint across 8 cities (Dublin, Cork, Galway, Sydney, London, Dubai, Toronto, Amsterdam)',
          parameters: [
            { name: 'city', in: 'query', schema: { type: 'string', enum: ['dublin', 'cork', 'galway'] } },
            { name: 'career', in: 'query', schema: { type: 'string', enum: ['nurse', 'teacher', 'software', 'accountant', 'electrician'] } },
            { name: 'housingStyle', in: 'query', schema: { type: 'string', enum: ['roomshare', 'one_bed'] } }
          ],
          responses: { '200': { description: '8-city emigration savings and deposit timeline comparison.' } }
        }
      },
      '/api/v1/datalab/childcare': {
        get: {
          operationId: 'calculateIrelandChildcareAndTax',
          summary: 'Calculate Irish 2nd-earner net household surplus & effective hourly wage across Dublin, Cork, Galway & regional creche benchmarks',
          parameters: [
            { name: 'city', in: 'query', schema: { type: 'string', enum: ['dublin', 'cork', 'galway'] } },
            { name: 'partner1Gross', in: 'query', schema: { type: 'number' } },
            { name: 'partner2Gross', in: 'query', schema: { type: 'number' } },
            { name: 'region', in: 'query', schema: { type: 'string', enum: ['dublin_south', 'dublin_north_west', 'commuter', 'cork', 'galway', 'cork_galway', 'regional'] } }
          ],
          responses: { '200': { description: 'Childcare & 2nd earner household tax and NCS breakdown.' } }
        }
      },
      '/api/v1/datalab/everyday-leaks': {
        get: {
          operationId: 'calculateEverydayWealthLeaks',
          summary: 'Calculate Irish Bank Inertia Tax (33% DIRT vs 0% NTMA), Takeaway Coffee pre-tax cost & Office Lunch packed savings ladder for Dublin, Cork & Galway',
          parameters: [
            { name: 'city', in: 'query', schema: { type: 'string', enum: ['dublin', 'cork', 'galway'] } },
            { name: 'focus', in: 'query', schema: { type: 'string', enum: ['bank_inertia', 'coffee', 'lunch', 'all'] } },
            { name: 'savingsBalance', in: 'query', schema: { type: 'number' } },
            { name: 'salary', in: 'query', schema: { type: 'number' } }
          ],
          responses: { '200': { description: 'Everyday Irish wealth leak benchmarks and compounding projections.' } }
        }
      }
    }
  };
}
