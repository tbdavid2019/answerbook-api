
import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'
import { swaggerUI } from '@hono/swagger-ui'
import { cors } from 'hono/cors'
import { handleMCPRequest } from './mcp'

const app = new OpenAPIHono()

app.use('/*', cors())

// Define Schemas
const SuccessResponseSchema = z.object({
    success: z.boolean().default(true),
    data: z.object({}).passthrough().optional(),
    error: z.string().optional()
})

const AnswerSchema = z.object({
    answer: z.string()
})

const PasswordSchema = z.object({
    RandomPassword: z.string()
})

const MetaSchema = z.object({
    id: z.string(),
    answer: z.string(),
    answer_i18n: z.object({
        'zh-TW': z.string().optional(),
        en: z.string().optional()
    }).optional(),
    meta: z.object({
        tone: z.string().optional(),
        mood: z.string().optional(),
        style: z.string().optional(),
        length: z.string().optional(),
        themes: z.array(z.string()).optional()
    }).optional()
})

// --- Routes ---

// 1. Swagger UI at Root
app.get('/', swaggerUI({ url: '/doc' }))

// 2. OpenAPI Spec JSON
app.doc('/doc', {
    openapi: '3.0.0',
    info: {
        version: '1.2.0',
        title: 'AnswerBook API',
        description: 'API for Book of Answers, Random Passwords, Market Data (85 global equities, ETF, Futures & FX universes / 191 KV keys), and Vocabulary Learning'
    }
})

// 3. Book of Answers (Moved from / to /answers)
app.openapi(
    createRoute({
        method: 'get',
        path: '/answers',
        tags: ['Answer Book'],
        description: 'Get a random answer (Legacy Generation 1)',
        request: {
            query: z.object({
                lang: z.enum(['en', 'zh-TW', '']).optional()
            })
        },
        responses: {
            200: {
                content: {
                    'application/json': {
                        schema: AnswerSchema
                    }
                },
                description: 'Random answer response'
            }
        }
    }),
    async (c) => {
        const lang = c.req.query('lang')
        const answer = await getRandomAnswerFromKV(c.env, lang)
        return c.json({ answer })
    }
)

// 4. Random Password
app.openapi(
    createRoute({
        method: 'get',
        path: '/RandomPassword',
        tags: ['Utilities'],
        description: 'Generate a secure random password',
        responses: {
            200: {
                content: {
                    'application/json': {
                        schema: PasswordSchema
                    }
                },
                description: 'Random password'
            }
        }
    }),
    (c) => {
        const password = generateRandomPassword()
        return c.json({ RandomPassword: password })
    }
)

// 5. Tang Poetry
app.openapi(
    createRoute({
        method: 'get',
        path: '/TangPoetry',
        tags: ['Culture'],
        description: 'Get a random Tang poem',
        responses: {
            200: {
                description: 'Random poem',
                content: {
                    'application/json': {
                        schema: z.object({ poem: z.object({}).passthrough() })
                    }
                }
            }
        }
    }),
    async (c) => {
        const poem = await getRandomPoemFromKV(c.env)
        return c.json({ poem })
    }
)

// 5b. Stray Birds
app.openapi(
    createRoute({
        method: 'get',
        path: '/StrayBirds',
        tags: ['Culture'],
        description: 'Get a random poem from Rabindranath Tagore\'s Stray Birds',
        responses: {
            200: {
                description: 'Random Stray Birds poem',
                content: {
                    'application/json': {
                        schema: z.object({ poem: z.object({}).passthrough() })
                    }
                }
            }
        }
    }),
    async (c) => {
        const poem = await getRandomStrayBirdsFromKV(c.env)
        return c.json({ poem })
    }
)

// 6. Temple Oracle (JP)
app.openapi(
    createRoute({
        method: 'get',
        path: '/TempleOracleJP',
        tags: ['Culture'],
        description: 'Get a random Japanese Temple Oracle',
        responses: {
            200: {
                description: 'Random oracle',
                content: {
                    'application/json': {
                        schema: z.object({ oracle: z.object({}).passthrough() })
                    }
                }
            }
        }
    }),
    async (c) => {
        const oracle = await getRandomOracleFromKV(c.env)
        return c.json({ oracle })
    }
)

// 7. Market Data Routes
const marketRoutes = [
    // TW Markets
    { path: '/0050', key: '0050', desc: 'TW 0050 ETF Constituents' },
    { path: '/TW0050', key: 'TW0050', desc: 'TW 0050 ETF Constituents' },
    { path: '/0100', key: '0100', desc: 'TW 0100 ETF Constituents' },
    { path: '/TW0100', key: 'TW0100', desc: 'TW 0100 ETF Constituents' },
    { path: '/0051', key: '0051', desc: 'TW 0100 ETF Constituents' },
    { path: '/TW0051', key: 'TW0051', desc: 'TW 0100 ETF Constituents' },
    { path: '/0056', key: '0056', desc: 'TW 0056 ETF Constituents' },
    { path: '/TW0056', key: 'TW0056', desc: 'TW 0056 ETF Constituents' },
    { path: '/00878', key: '00878', desc: 'TW 00878 ETF Constituents' },
    { path: '/TW00878', key: 'TW00878', desc: 'TW 00878 ETF Constituents' },
    { path: '/00919', key: '00919', desc: 'TW 00919 ETF Constituents' },
    { path: '/TW00919', key: 'TW00919', desc: 'TW 00919 ETF Constituents' },
    { path: '/00929', key: '00929', desc: 'TW 00929 ETF Constituents' },
    { path: '/TW00929', key: 'TW00929', desc: 'TW 00929 ETF Constituents' },
    { path: '/00940', key: '00940', desc: 'TW 00940 ETF Constituents' },
    { path: '/TW00940', key: 'TW00940', desc: 'TW 00940 ETF Constituents' },
    { path: '/00713', key: '00713', desc: 'TW 00713 ETF Constituents' },
    { path: '/TW00713', key: 'TW00713', desc: 'TW 00713 ETF Constituents' },
    { path: '/00850', key: '00850', desc: 'TW 00850 ETF Constituents' },
    { path: '/TW00850', key: 'TW00850', desc: 'TW 00850 ETF Constituents' },
    { path: '/TPEX50', key: 'TPEX50', desc: 'TPEx 50 Index Data' },
    { path: '/006201', key: '006201', desc: 'TPEx 50 Index Data' },
    { path: '/0052', key: '0052', desc: 'TW 0052 ETF Constituents' },
    { path: '/TW0052', key: 'TW0052', desc: 'TW 0052 ETF Constituents' },
    { path: '/0053', key: '0053', desc: 'TW 0053 ETF Constituents' },
    { path: '/TW0053', key: 'TW0053', desc: 'TW 0053 ETF Constituents' },
    { path: '/0055', key: '0055', desc: 'TW 0055 ETF Constituents' },
    { path: '/TW0055', key: 'TW0055', desc: 'TW 0055 ETF Constituents' },
    { path: '/0057', key: '0057', desc: 'TW 0057 ETF Constituents' },
    { path: '/TW0057', key: 'TW0057', desc: 'TW 0057 ETF Constituents' },
    { path: '/006203', key: '006203', desc: 'TW 006203 ETF Constituents' },
    { path: '/TW006203', key: 'TW006203', desc: 'TW 006203 ETF Constituents' },
    { path: '/006204', key: '006204', desc: 'TW 006204 ETF Constituents' },
    { path: '/TW006204', key: 'TW006204', desc: 'TW 006204 ETF Constituents' },
    { path: '/006208', key: '006208', desc: 'TW 006208 ETF Constituents' },
    { path: '/TW006208', key: 'TW006208', desc: 'TW 006208 ETF Constituents' },
    { path: '/00690', key: '00690', desc: 'TW 00690 ETF Constituents' },
    { path: '/TW00690', key: 'TW00690', desc: 'TW 00690 ETF Constituents' },
    { path: '/00692', key: '00692', desc: 'TW 00692 ETF Constituents' },
    { path: '/TW00692', key: 'TW00692', desc: 'TW 00692 ETF Constituents' },
    { path: '/00701', key: '00701', desc: 'TW 00701 ETF Constituents' },
    { path: '/TW00701', key: 'TW00701', desc: 'TW 00701 ETF Constituents' },
    { path: '/00728', key: '00728', desc: 'TW 00728 ETF Constituents' },
    { path: '/TW00728', key: 'TW00728', desc: 'TW 00728 ETF Constituents' },
    { path: '/00730', key: '00730', desc: 'TW 00730 ETF Constituents' },
    { path: '/TW00730', key: 'TW00730', desc: 'TW 00730 ETF Constituents' },
    { path: '/00731', key: '00731', desc: 'TW 00731 ETF Constituents' },
    { path: '/TW00731', key: 'TW00731', desc: 'TW 00731 ETF Constituents' },
    { path: '/00733', key: '00733', desc: 'TW 00733 ETF Constituents' },
    { path: '/TW00733', key: 'TW00733', desc: 'TW 00733 ETF Constituents' },
    { path: '/00881', key: '00881', desc: 'TW 00881 ETF Constituents' },
    { path: '/TW00881', key: 'TW00881', desc: 'TW 00881 ETF Constituents' },
    { path: '/00891', key: '00891', desc: 'TW 00891 ETF Constituents' },
    { path: '/TW00891', key: 'TW00891', desc: 'TW 00891 ETF Constituents' },
    { path: '/00892', key: '00892', desc: 'TW 00892 ETF Constituents' },
    { path: '/TW00892', key: 'TW00892', desc: 'TW 00892 ETF Constituents' },
    { path: '/00894', key: '00894', desc: 'TW 00894 ETF Constituents' },
    { path: '/TW00894', key: 'TW00894', desc: 'TW 00894 ETF Constituents' },
    { path: '/00896', key: '00896', desc: 'TW 00896 ETF Constituents' },
    { path: '/TW00896', key: 'TW00896', desc: 'TW 00896 ETF Constituents' },
    { path: '/00900', key: '00900', desc: 'TW 00900 ETF Constituents' },
    { path: '/TW00900', key: 'TW00900', desc: 'TW 00900 ETF Constituents' },
    { path: '/00901', key: '00901', desc: 'TW 00901 ETF Constituents' },
    { path: '/TW00901', key: 'TW00901', desc: 'TW 00901 ETF Constituents' },
    { path: '/00904', key: '00904', desc: 'TW 00904 ETF Constituents' },
    { path: '/TW00904', key: 'TW00904', desc: 'TW 00904 ETF Constituents' },
    { path: '/00905', key: '00905', desc: 'TW 00905 ETF Constituents' },
    { path: '/TW00905', key: 'TW00905', desc: 'TW 00905 ETF Constituents' },
    { path: '/00907', key: '00907', desc: 'TW 00907 ETF Constituents' },
    { path: '/TW00907', key: 'TW00907', desc: 'TW 00907 ETF Constituents' },
    { path: '/00912', key: '00912', desc: 'TW 00912 ETF Constituents' },
    { path: '/TW00912', key: 'TW00912', desc: 'TW 00912 ETF Constituents' },
    { path: '/00913', key: '00913', desc: 'TW 00913 ETF Constituents' },
    { path: '/TW00913', key: 'TW00913', desc: 'TW 00913 ETF Constituents' },
    { path: '/00915', key: '00915', desc: 'TW 00915 ETF Constituents' },
    { path: '/TW00915', key: 'TW00915', desc: 'TW 00915 ETF Constituents' },
    { path: '/00918', key: '00918', desc: 'TW 00918 ETF Constituents' },
    { path: '/TW00918', key: 'TW00918', desc: 'TW 00918 ETF Constituents' },
    { path: '/00921', key: '00921', desc: 'TW 00921 ETF Constituents' },
    { path: '/TW00921', key: 'TW00921', desc: 'TW 00921 ETF Constituents' },
    { path: '/00922', key: '00922', desc: 'TW 00922 ETF Constituents' },
    { path: '/TW00922', key: 'TW00922', desc: 'TW 00922 ETF Constituents' },
    { path: '/00923', key: '00923', desc: 'TW 00923 ETF Constituents' },
    { path: '/TW00923', key: 'TW00923', desc: 'TW 00923 ETF Constituents' },
    { path: '/00927', key: '00927', desc: 'TW 00927 ETF Constituents' },
    { path: '/TW00927', key: 'TW00927', desc: 'TW 00927 ETF Constituents' },
    { path: '/00930', key: '00930', desc: 'TW 00930 ETF Constituents' },
    { path: '/TW00930', key: 'TW00930', desc: 'TW 00930 ETF Constituents' },
    { path: '/00932', key: '00932', desc: 'TW 00932 ETF Constituents' },
    { path: '/TW00932', key: 'TW00932', desc: 'TW 00932 ETF Constituents' },
    { path: '/00934', key: '00934', desc: 'TW 00934 ETF Constituents' },
    { path: '/TW00934', key: 'TW00934', desc: 'TW 00934 ETF Constituents' },
    { path: '/00935', key: '00935', desc: 'TW 00935 ETF Constituents' },
    { path: '/TW00935', key: 'TW00935', desc: 'TW 00935 ETF Constituents' },
    { path: '/00936', key: '00936', desc: 'TW 00936 ETF Constituents' },
    { path: '/TW00936', key: 'TW00936', desc: 'TW 00936 ETF Constituents' },
    { path: '/00938', key: '00938', desc: 'TW 00938 ETF Constituents' },
    { path: '/TW00938', key: 'TW00938', desc: 'TW 00938 ETF Constituents' },
    { path: '/00939', key: '00939', desc: 'TW 00939 ETF Constituents' },
    { path: '/TW00939', key: 'TW00939', desc: 'TW 00939 ETF Constituents' },
    { path: '/00943', key: '00943', desc: 'TW 00943 ETF Constituents' },
    { path: '/TW00943', key: 'TW00943', desc: 'TW 00943 ETF Constituents' },
    { path: '/00944', key: '00944', desc: 'TW 00944 ETF Constituents' },
    { path: '/TW00944', key: 'TW00944', desc: 'TW 00944 ETF Constituents' },
    { path: '/00946', key: '00946', desc: 'TW 00946 ETF Constituents' },
    { path: '/TW00946', key: 'TW00946', desc: 'TW 00946 ETF Constituents' },
    { path: '/00947', key: '00947', desc: 'TW 00947 ETF Constituents' },
    { path: '/TW00947', key: 'TW00947', desc: 'TW 00947 ETF Constituents' },
    { path: '/00952', key: '00952', desc: 'TW 00952 ETF Constituents' },
    { path: '/TW00952', key: 'TW00952', desc: 'TW 00952 ETF Constituents' },
    { path: '/00961', key: '00961', desc: 'TW 00961 ETF Constituents' },
    { path: '/TW00961', key: 'TW00961', desc: 'TW 00961 ETF Constituents' },
    { path: '/00962', key: '00962', desc: 'TW 00962 ETF Constituents' },
    { path: '/TW00962', key: 'TW00962', desc: 'TW 00962 ETF Constituents' },
    { path: '/009802', key: '009802', desc: 'TW 009802 ETF Constituents' },
    { path: '/TW009802', key: 'TW009802', desc: 'TW 009802 ETF Constituents' },
    { path: '/009803', key: '009803', desc: 'TW 009803 ETF Constituents' },
    { path: '/TW009803', key: 'TW009803', desc: 'TW 009803 ETF Constituents' },
    { path: '/009804', key: '009804', desc: 'TW 009804 ETF Constituents' },
    { path: '/TW009804', key: 'TW009804', desc: 'TW 009804 ETF Constituents' },
    { path: '/009808', key: '009808', desc: 'TW 009808 ETF Constituents' },
    { path: '/TW009808', key: 'TW009808', desc: 'TW 009808 ETF Constituents' },
    { path: '/009809', key: '009809', desc: 'TW 009809 ETF Constituents' },
    { path: '/TW009809', key: 'TW009809', desc: 'TW 009809 ETF Constituents' },
    { path: '/009816', key: '009816', desc: 'TW 009816 ETF Constituents' },
    { path: '/TW009816', key: 'TW009816', desc: 'TW 009816 ETF Constituents' },
    { path: '/TAIEX', key: 'TAIEX', desc: 'TAIEX TWSE Listed Data' },
    { path: '/TWSE', key: 'TWSE', desc: 'TAIEX TWSE Listed Data' },
    { path: '/TSE', key: 'TSE', desc: 'TAIEX TWSE Listed Data' },
    { path: '/TPEX', key: 'TPEX', desc: 'TPEx OTC Listed Data' },
    { path: '/OTC', key: 'OTC', desc: 'TPEx OTC Listed Data' },
    { path: '/TW_ALL', key: 'TW_ALL', desc: 'Taiwan All Markets Data' },
    { path: '/TWALL', key: 'TWALL', desc: 'Taiwan All Markets Data' },
    { path: '/ALL_TW', key: 'ALL_TW', desc: 'Taiwan All Markets Data' },

    // US Markets
    { path: '/SP500', key: 'SP500', desc: 'S&P 500 Data' },
    { path: '/S&P500', key: 'S&P500', desc: 'S&P 500 Data' },
    { path: '/NASDAQ100', key: 'NASDAQ100', desc: 'Nasdaq 100 Data' },
    { path: '/NDX', key: 'NDX', desc: 'Nasdaq 100 Data' },
    { path: '/nasdaq100', key: 'nasdaq100', desc: 'Nasdaq 100 Data' },
    { path: '/DOWJONES', key: 'DOWJONES', desc: 'Dow Jones Data' },
    { path: '/DJI', key: 'DJI', desc: 'Dow Jones Data' },
    { path: '/dowjones', key: 'dowjones', desc: 'Dow Jones Data' },
    { path: '/SOX', key: 'SOX', desc: 'PHLX Semiconductor Sector Data' },
    { path: '/PHLX', key: 'PHLX', desc: 'PHLX Semiconductor Sector Data' },
    { path: '/SOXX', key: 'SOXX', desc: 'PHLX Semiconductor Sector Data' },

    // JP Markets
    { path: '/NIKKEI225', key: 'NIKKEI225', desc: 'Nikkei 225 Data' },
    { path: '/N225', key: 'N225', desc: 'Nikkei 225 Data' },
    { path: '/JP225', key: 'JP225', desc: 'Nikkei 225 Data' },

    // HK Markets
    { path: '/HSI', key: 'HSI', desc: 'Hang Seng Index Data' },
    { path: '/HANGSENG', key: 'HANGSENG', desc: 'Hang Seng Index Data' },
    { path: '/HSTECH', key: 'HSTECH', desc: 'Hang Seng Tech Index Data' },

    // EU Markets
    { path: '/DAX40', key: 'DAX40', desc: 'DAX 40 Data' },
    { path: '/DAX', key: 'DAX', desc: 'DAX 40 Data' },
    { path: '/FTSE100', key: 'FTSE100', desc: 'FTSE 100 Data' },
    { path: '/FTSE', key: 'FTSE', desc: 'FTSE 100 Data' },
    { path: '/UK100', key: 'UK100', desc: 'FTSE 100 Data' },
    { path: '/EUROSTOXX50', key: 'EUROSTOXX50', desc: 'EURO STOXX 50 Data' },
    { path: '/SX5E', key: 'SX5E', desc: 'EURO STOXX 50 Data' },
    { path: '/STOXX50', key: 'STOXX50', desc: 'EURO STOXX 50 Data' },

    // Global & Taiwan Cross-Asset ETFs
    { path: '/US_SECTOR_ETF', key: 'US_SECTOR_ETF', desc: 'US Benchmark & S&P 11 Sector ETFs' },
    { path: '/SECTOR_ETF', key: 'SECTOR_ETF', desc: 'US Benchmark & S&P 11 Sector ETFs' },
    { path: '/US_ETF', key: 'US_ETF', desc: 'US Benchmark & S&P 11 Sector ETFs' },
    { path: '/BOND_ETF', key: 'BOND_ETF', desc: 'US Treasury & Credit Bond ETFs' },
    { path: '/BONDS_ETF', key: 'BONDS_ETF', desc: 'US Treasury & Credit Bond ETFs' },
    { path: '/TREASURY_ETF', key: 'TREASURY_ETF', desc: 'US Treasury & Credit Bond ETFs' },
    { path: '/COMMODITY_CRYPTO_ETF', key: 'COMMODITY_CRYPTO_ETF', desc: 'Commodity & Spot Crypto ETFs (GLD, USO, IBIT, ETHA)' },
    { path: '/CROSS_ASSET_ETF', key: 'CROSS_ASSET_ETF', desc: 'Commodity & Spot Crypto ETFs (GLD, USO, IBIT, ETHA)' },
    { path: '/COMMODITY_ETF', key: 'COMMODITY_ETF', desc: 'Commodity & Spot Crypto ETFs (GLD, USO, IBIT, ETHA)' },
    { path: '/CRYPTO_ETF', key: 'CRYPTO_ETF', desc: 'Commodity & Spot Crypto ETFs (GLD, USO, IBIT, ETHA)' },
    { path: '/TW_POPULAR_ETF', key: 'TW_POPULAR_ETF', desc: 'Taiwan Popular Listed ETFs (MOPS + Bond/US ETFs)' },
    { path: '/TW_ETF', key: 'TW_ETF', desc: 'Taiwan Popular Listed ETFs (MOPS + Bond/US ETFs)' },
    { path: '/TAIWAN_ETF', key: 'TAIWAN_ETF', desc: 'Taiwan Popular Listed ETFs (MOPS + Bond/US ETFs)' },

    // Futures Continuous Contracts (Energy, Metals, Agriculture, Index & Rates)
    { path: '/ENERGY_FUTURES', key: 'ENERGY_FUTURES', desc: 'Energy Futures (WTI, Brent, Natural Gas, Gasoline, Heating Oil)' },
    { path: '/ENERGY', key: 'ENERGY', desc: 'Energy Futures (WTI, Brent, Natural Gas, Gasoline, Heating Oil)' },
    { path: '/OIL_FUTURES', key: 'OIL_FUTURES', desc: 'Energy Futures (WTI, Brent, Natural Gas, Gasoline, Heating Oil)' },
    { path: '/METALS_FUTURES', key: 'METALS_FUTURES', desc: 'Precious & Industrial Metals Futures (Gold, Silver, Copper, Platinum, Palladium)' },
    { path: '/METALS', key: 'METALS', desc: 'Precious & Industrial Metals Futures (Gold, Silver, Copper, Platinum, Palladium)' },
    { path: '/GOLD_FUTURES', key: 'GOLD_FUTURES', desc: 'Precious & Industrial Metals Futures (Gold, Silver, Copper, Platinum, Palladium)' },
    { path: '/AGRI_FUTURES', key: 'AGRI_FUTURES', desc: 'Agriculture Futures (Corn, Wheat, Soybean, Coffee, Sugar, Cotton, Cocoa)' },
    { path: '/AGRI', key: 'AGRI', desc: 'Agriculture Futures (Corn, Wheat, Soybean, Coffee, Sugar, Cotton, Cocoa)' },
    { path: '/AGRICULTURE_FUTURES', key: 'AGRICULTURE_FUTURES', desc: 'Agriculture Futures (Corn, Wheat, Soybean, Coffee, Sugar, Cotton, Cocoa)' },
    { path: '/INDEX_RATES_FUTURES', key: 'INDEX_RATES_FUTURES', desc: 'Equity Index, US Treasury Futures & VIX' },
    { path: '/INDEX_FUTURES', key: 'INDEX_FUTURES', desc: 'Equity Index, US Treasury Futures & VIX' },
    { path: '/RATES_FUTURES', key: 'RATES_FUTURES', desc: 'Equity Index, US Treasury Futures & VIX' },
    { path: '/MACRO_FUTURES', key: 'MACRO_FUTURES', desc: 'Equity Index, US Treasury Futures & VIX' },

    // Global & Asia Foreign Exchange (FX)
    { path: '/MAJOR_FX', key: 'MAJOR_FX', desc: 'US Dollar Index (DXY) & G10 Major FX Pairs' },
    { path: '/G10_FX', key: 'G10_FX', desc: 'US Dollar Index (DXY) & G10 Major FX Pairs' },
    { path: '/FOREX_MAJOR', key: 'FOREX_MAJOR', desc: 'US Dollar Index (DXY) & G10 Major FX Pairs' },
    { path: '/ASIA_FX', key: 'ASIA_FX', desc: 'Asia FX Pairs (USD/TWD, CNY, CNH, HKD, KRW, SGD, JPY/TWD)' },
    { path: '/EM_ASIA_FX', key: 'EM_ASIA_FX', desc: 'Asia FX Pairs (USD/TWD, CNY, CNH, HKD, KRW, SGD, JPY/TWD)' },
    { path: '/TW_FX', key: 'TW_FX', desc: 'Asia FX Pairs (USD/TWD, CNY, CNH, HKD, KRW, SGD, JPY/TWD)' },

]

marketRoutes.forEach(route => {
    app.openapi(
        createRoute({
            method: 'get',
            path: route.path,
            tags: ['Market Data'],
            description: route.desc,
            responses: {
                200: {
                    description: route.desc,
                    content: { 'application/json': { schema: z.object({}).passthrough() } }
                }
            }
        }),
        async (c) => {
            const data = await c.env.ANSWERS_BOOK.get(route.key, 'json')
            return c.json({ [route.key]: data })
        }
    )
})

// 8. Answers Original
app.openapi(
    createRoute({
        method: 'get',
        path: '/answersOriginal',
        tags: ['Answer Book'],
        description: 'Get a random answer from the original 350 entries',
        request: {
            query: z.object({
                lang: z.enum(['en', 'zh-TW', '']).optional()
            })
        },
        responses: {
            200: {
                description: 'Random original answer',
                content: { 'application/json': { schema: AnswerSchema } }
            }
        }
    }),
    async (c) => {
        const lang = c.req.query('lang')
        const answer = await getRandomAnswerOriginalFromKV(c.env, lang)
        return c.json({ answer })
    }
)

// 9. Answers With Meta
app.openapi(
    createRoute({
        method: 'get',
        path: '/answersWithMeta',
        tags: ['Answer Book'],
        description: 'Get answer with metadata and filtering',
        request: {
            query: z.object({
                lang: z.string().optional(),
                tone: z.string().optional(),
                mood: z.string().optional(),
                style: z.string().optional(),
                length: z.string().optional(),
                themes: z.string().optional()
            })
        },
        responses: {
            200: {
                description: 'Filtered answer',
                content: { 'application/json': { schema: MetaSchema } }
            }
        }
    }),
    async (c) => {
        const lang = c.req.query('lang') || 'zh-TW'
        const searchParams = new URL(c.req.url).searchParams
        const filters = extractMetaFilters(searchParams)
        try {
            const payload = await getRandomAnswerWithMeta(c.env, lang, filters)
            return c.json(payload)
        } catch (e) {
            return c.json({ success: false, error: e.message }, 500)
        }

    }
)

// 10. Words API
app.openapi(
    createRoute({
        method: 'get',
        path: '/words/categories',
        tags: ['Words Learning'],
        description: 'Get all word categories',
        responses: {
            200: { description: 'Categories list', content: { 'application/json': { schema: SuccessResponseSchema } } }
        }
    }),
    async (c) => {
        return await handleGetCategories(c.env)
    }
)

app.openapi(
    createRoute({
        method: 'get',
        path: '/words/random',
        tags: ['Words Learning'],
        description: 'Get random word from multiple categories',
        request: {
            query: z.object({ categories: z.string().optional() })
        },
        responses: {
            200: { description: 'Random word', content: { 'application/json': { schema: SuccessResponseSchema } } }
        }
    }),
    async (c) => {
        const categories = c.req.query('categories')
        return await handleGetRandomWord(c.env, categories)
    }
)

app.openapi(
    createRoute({
        method: 'get',
        path: '/words/{category}',
        tags: ['Words Learning'],
        description: 'Get random word from category',
        request: {
            params: z.object({ category: z.string() })
        },
        responses: {
            200: { description: 'Random word', content: { 'application/json': { schema: SuccessResponseSchema } } }
        }
    }),
    async (c) => {
        const { category } = c.req.param()
        return await handleGetCategoryRandomWord(c.env, category)
    }
)

app.openapi(
    createRoute({
        method: 'get',
        path: '/words/{category}/{word}',
        tags: ['Words Learning'],
        description: 'Get specific word',
        request: {
            params: z.object({ category: z.string(), word: z.string() })
        },
        responses: {
            200: { description: 'Specific word', content: { 'application/json': { schema: SuccessResponseSchema } } }
        }
    }),
    async (c) => {
        const { category, word } = c.req.param()
        return await handleGetSpecificWord(c.env, category, decodeURIComponent(word))
    }
)

// Legacy /greWord
app.openapi(
    createRoute({
        method: 'get',
        path: '/greWord',
        tags: ['Words Learning'],
        description: 'Legacy GRE word endpoint',
        responses: {
            200: { description: 'GRE word', content: { 'application/json': { schema: z.object({ greWord: z.object({}).passthrough() }) } } }
        }
    }),
    async (c) => {
        const greWord = await getRandomGreWordFromKV(c.env)
        return c.json({ greWord })
    }
)


// --- MCP Route ---
app.post('/mcp', async (c) => {
    const dependencies = {
        getRandomAnswerFromKV,
        getRandomAnswerOriginalFromKV,
        getRandomAnswerWithMeta,
        generateRandomPassword,
        getRandomPoemFromKV,
        getRandomOracleFromKV,
        getRandomStrayBirdsFromKV,
        handleGetCategories,
        handleGetRandomWord,
        handleGetCategoryRandomWord,
        handleGetSpecificWord
    };
    const response = await handleMCPRequest(c.req.raw, c.env, dependencies);
    return c.json(response);
});

// --- Helper Functions (Ported & Updated for Module Syntax) ---

export async function getRandomAnswerFromKV(env, lang) {
    try {
        if (!env.ANSWERS_BOOK) throw new Error('KV binding ANSWERS_BOOK missing')
        const data = await env.ANSWERS_BOOK.get('answersbook', 'json');
        if (!data) throw new Error('KV data is null or undefined');

        const keys = Object.keys(data);
        if (keys.length === 0) throw new Error('No keys found in KV data');

        const randomKey = keys[Math.floor(Math.random() * keys.length)];
        const answerData = data[randomKey].answer;

        if (!answerData) throw new Error(`No answer found for key: ${randomKey}`);

        if (!lang) {
            const zhTW = answerData['zh-TW'] || '';
            const en = answerData['en'] || '';
            return `${zhTW}\n${en}`;
        }

        return answerData[lang] || answerData['zh-TW'] || answerData['en'];
    } catch (error) {
        console.error('Error fetching random answer:', error);
        return `Error: ${error.message}`;
    }
}

export async function getRandomAnswerOriginalFromKV(env, lang) {
    try {
        if (!env.ANSWERS_BOOK) throw new Error('KV binding ANSWERS_BOOK missing')
        const data = await env.ANSWERS_BOOK.get('answersbook_original', 'json');
        if (!data) throw new Error('KV data is null or undefined');

        const keys = Object.keys(data);
        if (keys.length === 0) throw new Error('No keys found in KV data');

        const randomKey = keys[Math.floor(Math.random() * keys.length)];
        const answerData = data[randomKey].answer;

        if (!answerData) throw new Error(`No answer found for key: ${randomKey}`);

        if (!lang) {
            const zhTW = answerData['zh-TW'] || '';
            const en = answerData['en'] || '';
            return `${zhTW}\n${en}`;
        }

        return answerData[lang] || answerData['zh-TW'] || answerData['en'];
    } catch (error) {
        console.error('Error fetching random answer original:', error);
        return `Error: ${error.message}`;
    }
}

export async function getRandomAnswerWithMeta(env, lang, filters) {
    if (!env.ANSWERS_BOOK) throw new Error('KV binding ANSWERS_BOOK missing')
    const data = await env.ANSWERS_BOOK.get('answersbook', 'json');
    if (!data) throw new Error('KV data is null or undefined');

    const entries = Object.entries(data).filter(([, value]) => matchesFilters(value.meta, filters));

    if (entries.length === 0) throw new Error('No answers match the provided filters');

    const [id, value] = entries[Math.floor(Math.random() * entries.length)];
    const localized = value.answer[lang] || value.answer['zh-TW'] || value.answer['en'];

    return {
        id,
        answer: localized,
        answer_i18n: value.answer,
        meta: value.meta
    };
}

function matchesFilters(meta = {}, filters) {
    if (!meta) return false;
    if (filters.tone && meta.tone !== filters.tone) return false;
    if (filters.mood && meta.mood !== filters.mood) return false;
    if (filters.style && meta.style !== filters.style) return false;
    if (filters.length && meta.length !== filters.length) return false;
    if (filters.themes.length > 0) {
        const themes = Array.isArray(meta.themes) ? meta.themes : [];
        if (!filters.themes.some(theme => themes.includes(theme))) return false;
    }
    return true;
}

function extractMetaFilters(searchParams) {
    const parseList = (key) => {
        const raw = searchParams.get(key);
        if (!raw) return [];
        return raw.split(',').map(v => v.trim()).filter(Boolean);
    };

    return {
        tone: searchParams.get('tone') || '',
        mood: searchParams.get('mood') || '',
        style: searchParams.get('style') || '',
        length: searchParams.get('length') || '',
        themes: parseList('themes')
    };
}

// Words API Helpers
export async function handleGetCategories(env) {
    try {
        if (!env.ANSWERS_BOOK) return createErrorResponse('KV binding missing', 500)
        const indexData = await env.ANSWERS_BOOK.get('words_index', 'json');

        if (!indexData || !indexData.categories) {
            return createErrorResponse('Words index not found', 404);
        }

        return createWordsSuccessResponse({
            categories: indexData.categories,
            total: indexData.categories.length,
            totalWords: indexData.totalWords
        });
    } catch (error) {
        return createErrorResponse(error.message, 500);
    }
}

export async function handleGetCategoryRandomWord(env, category) {
    try {
        if (!env.ANSWERS_BOOK) return createErrorResponse('KV binding missing', 500)
        const ndjsonData = await env.ANSWERS_BOOK.get(`words_${category}`, 'text');

        if (!ndjsonData) {
            return createErrorResponse(`Category '${category}' not found`, 404);
        }

        const lines = ndjsonData.trim().split('\n');
        const randomIndex = Math.floor(Math.random() * lines.length);
        const randomWord = JSON.parse(lines[randomIndex]);

        return createWordsSuccessResponse(randomWord);
    } catch (error) {
        return createErrorResponse(error.message, 500);
    }
}

export async function handleGetSpecificWord(env, category, word) {
    try {
        if (!env.ANSWERS_BOOK) return createErrorResponse('KV binding missing', 500)
        const ndjsonData = await env.ANSWERS_BOOK.get(`words_${category}`, 'text');

        if (!ndjsonData) {
            return createErrorResponse(`Category '${category}' not found`, 404);
        }

        const lines = ndjsonData.trim().split('\n');
        const searchWord = word.toLowerCase();

        for (const line of lines) {
            const wordObj = JSON.parse(line);
            if (wordObj.word && wordObj.word.toLowerCase() === searchWord) {
                return createWordsSuccessResponse(wordObj);
            }
        }

        return createErrorResponse(`Word '${word}' not found in category '${category}'`, 404);
    } catch (error) {
        return createErrorResponse(error.message, 500);
    }
}

export async function handleGetRandomWord(env, categoriesParam) {
    try {
        if (!env.ANSWERS_BOOK) return createErrorResponse('KV binding missing', 500)
        const indexData = await env.ANSWERS_BOOK.get('words_index', 'json');

        if (!indexData || !indexData.categories) {
            return createErrorResponse('Words index not found', 404);
        }

        let availableCategories = indexData.categories.map(cat => cat.id);

        if (categoriesParam) {
            const requestedCategories = categoriesParam.split(',').map(c => c.trim().toLowerCase());
            availableCategories = availableCategories.filter(cat =>
                requestedCategories.includes(cat.toLowerCase())
            );

            if (availableCategories.length === 0) {
                return createErrorResponse('No valid categories found', 400);
            }
        }

        const randomCategory = availableCategories[Math.floor(Math.random() * availableCategories.length)];
        const ndjsonData = await env.ANSWERS_BOOK.get(`words_${randomCategory}`, 'text');

        if (!ndjsonData) {
            return createErrorResponse('Category data not found', 500);
        }

        const lines = ndjsonData.trim().split('\n');
        const randomIndex = Math.floor(Math.random() * lines.length);
        const randomWord = JSON.parse(lines[randomIndex]);

        return createWordsSuccessResponse(randomWord);
    } catch (error) {
        return createErrorResponse(error.message, 500);
    }
}

function createWordsSuccessResponse(data) {
    return new Response(JSON.stringify({
        success: true,
        data: data
    }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}

function createLegacyResponse(data) {
    return new Response(JSON.stringify(data), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
    });
}

function createErrorResponse(message, status = 500) {
    return new Response(JSON.stringify({
        success: false,
        error: message
    }), {
        status: status,
        headers: { 'Content-Type': 'application/json' }
    });
}

async function getRandomGreWordFromKV(env) {
    try {
        if (!env.ANSWERS_BOOK) return { error: 'KV missing' } // Handle gracefully or throw
        const data = await env.ANSWERS_BOOK.get('greWords', 'json');
        if (!data || !data.words) throw new Error('No GRE words found in KV data');
        const randomIndex = Math.floor(Math.random() * data.words.length);
        return data.words[randomIndex];
    } catch (error) {
        console.error('Error fetching random GRE word:', error);
        return `Error: ${error.message}`;
    }
}

export async function getRandomPoemFromKV(env) {
    try {
        if (!env.ANSWERS_BOOK) throw new Error('KV missing')
        const data = await env.ANSWERS_BOOK.get('TangPoetry', 'json');
        if (!data) throw new Error('KV data is null or undefined');
        const randomIndex = Math.floor(Math.random() * data.length);
        return data[randomIndex];
    } catch (error) {
        console.error('Error fetching random poem:', error);
        return `Error: ${error.message}`;
    }
}

export async function getRandomStrayBirdsFromKV(env) {
    try {
        if (!env.ANSWERS_BOOK) throw new Error('KV missing')
        const data = await env.ANSWERS_BOOK.get('StrayBirds', 'json');
        if (!data) throw new Error('KV data is null or undefined');
        const randomIndex = Math.floor(Math.random() * data.length);
        const poem = data[randomIndex];
        return {
            num: poem.num,
            author: "Rabindranath Tagore (泰戈爾)",
            title: `Stray Birds《飛鳥集》 - 第 ${poem.num} 首`,
            english: poem.english,
            chinese: poem.chinese,
            text: `${poem.english}\n\n${poem.chinese}`
        };
    } catch (error) {
        console.error('Error fetching random Stray Birds poem:', error);
        return `Error: ${error.message}`;
    }
}

export async function getRandomOracleFromKV(env) {
    try {
        if (!env.ANSWERS_BOOK) throw new Error('KV missing')
        const data = await env.ANSWERS_BOOK.get('TempleOracleJP', 'json');
        if (!data) throw new Error('KV data is null or undefined');
        const randomIndex = Math.floor(Math.random() * data.length);
        return data[randomIndex];
    } catch (error) {
        console.error('Error fetching random oracle:', error);
        return `Error: ${error.message}`;
    }
}

export function generateRandomPassword() {
    const length = 16;
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    const symbols = '-';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    let formattedPassword = '';
    for (let i = 0; i < 4; i++) {
        formattedPassword += password.slice(i * 4, (i + 1) * 4) + (i < 3 ? symbols : '');
    }
    return formattedPassword;
}

// 16. Dynamic KV Fallback Route for Market Data & Custom Keys
app.get('/:key', async (c) => {
    const key = c.req.param('key')
    if (!key || key.startsWith('.') || key === 'doc' || key === 'favicon.ico') {
        return c.json({ success: false, error: 'Not Found' }, 404)
    }
    try {
        if (c.env?.ANSWERS_BOOK) {
            const data = await c.env.ANSWERS_BOOK.get(key, 'json')
            if (data !== null && data !== undefined) {
                return c.json({ [key]: data })
            }
        }
    } catch (e) {
        console.error(`Error fetching key ${key} from KV:`, e)
    }
    return c.json({ success: false, error: 'Not Found' }, 404)
})

app.notFound((c) => {
    return c.json({ success: false, error: 'Not Found' }, 404)
})

export default app
