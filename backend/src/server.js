import Fastify from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import multipart from '@fastify/multipart'
import fastifyStatic from '@fastify/static'
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { masterRoutes } from './routes/index.js'
import { globalErrorHandler } from './middlewares/errorHandler.middleware.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config({ path: path.join(__dirname, '../.env') })
const uploadsDir = path.join(__dirname, '../uploads')

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

const fastify = Fastify({
  logger: true,
})

// Global Error Handler
fastify.setErrorHandler(globalErrorHandler)

// CORS Plugin
await fastify.register(cors, {
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
})

// Multipart File Upload Support (15MB max file size)
await fastify.register(multipart, {
  limits: {
    fileSize: 15 * 1024 * 1024,
  },
})

// Static Files Serving (/uploads/*)
await fastify.register(fastifyStatic, {
  root: uploadsDir,
  prefix: '/uploads/',
})

// JWT Plugin
await fastify.register(jwt, {
  secret: process.env.JWT_SECRET || 'etyon_foundation_microfinance_jwt_secret_key_2026',
})

// Auth hook decorator for backwards compatibility
fastify.decorate('authenticate', async function (request, reply) {
  try {
    await request.jwtVerify()
  } catch (err) {
    reply.status(401).send({ error: 'Unauthorized', message: 'Invalid or expired session token' })
  }
})

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/etyon_foundation'

try {
  await mongoose.connect(MONGODB_URI)
  fastify.log.info('Connected to Local MongoDB database: etyon_foundation')

  // Auto initialize default product categories & loan products if empty
  const { ProductCategory, LoanProduct } = await import('./models/index.js')
  const catCount = await ProductCategory.countDocuments()
  if (catCount === 0) {
    await ProductCategory.insertMany([
      {
        categoryId: 'CAT-001',
        name: 'Micro Enterprise Loans',
        code: 'MEL',
        description: 'Working capital and asset purchase loans for micro-entrepreneurs',
        status: 'ACTIVE',
      },
      {
        categoryId: 'CAT-002',
        name: 'Joint Liability Group (JLG) Loans',
        code: 'JLG',
        description: 'Peer-guaranteed group credit for women empowerment and small livelihoods',
        status: 'ACTIVE',
      },
      {
        categoryId: 'CAT-003',
        name: 'Agriculture & Dairy Loans',
        code: 'AGRI',
        description: 'Farm allied credit for dairy cattle, livestock and seasonal operations',
        status: 'ACTIVE',
      },
    ])
  }

  const prodCount = await LoanProduct.countDocuments()
  if (prodCount === 0) {
    await LoanProduct.insertMany([
      {
        productId: 'PRD-001',
        name: 'Micro Enterprise Loan (MEL)',
        code: 'MEL-1',
        categoryId: 'CAT-001',
        categoryName: 'Micro Enterprise Loans',
        minAmount: 10000,
        maxAmount: 80000,
        interestRate: 24,
        interestMethod: 'FLAT',
        defaultTenure: 50,
        supportedFrequencies: ['WEEKLY', 'HALF_MONTHLY', 'MONTHLY'],
        supportedPaymentModes: ['CASH', 'UPI', 'BANK', 'CHEQUE'],
        processingFeePercent: 1.5,
        description: 'Flexible working capital loan for verified micro enterprises.',
        status: 'ACTIVE',
      },
      {
        productId: 'PRD-002',
        name: 'Women Empowerment JLG Loan',
        code: 'WE-JLG',
        categoryId: 'CAT-002',
        categoryName: 'Joint Liability Group (JLG) Loans',
        minAmount: 15000,
        maxAmount: 50000,
        interestRate: 22,
        interestMethod: 'FLAT',
        defaultTenure: 50,
        supportedFrequencies: ['WEEKLY', 'HALF_MONTHLY'],
        supportedPaymentModes: ['CASH', 'UPI', 'BANK'],
        processingFeePercent: 1.0,
        description: 'Peer-guaranteed microfinance loan for rural and peri-urban women entrepreneurs.',
        status: 'ACTIVE',
      },
      {
        productId: 'PRD-003',
        name: 'Kisan Allied & Dairy Loan (KADL)',
        code: 'KADL',
        categoryId: 'CAT-003',
        categoryName: 'Agriculture & Dairy Loans',
        minAmount: 20000,
        maxAmount: 100000,
        interestRate: 20,
        interestMethod: 'FLAT',
        defaultTenure: 52,
        supportedFrequencies: ['WEEKLY', 'MONTHLY'],
        supportedPaymentModes: ['CASH', 'UPI', 'BANK'],
        processingFeePercent: 2.0,
        description: 'Dedicated dairy and livestock loan with weekly or monthly collection cycles.',
        status: 'ACTIVE',
      },
    ])
  }

  const { ensureLocationMasters } = await import('./services/location.service.js')
  await ensureLocationMasters()

  // Auto synchronize and fortify Users, Centres, Groups, and Customer records
  const { syncUsersAndPasswords, syncCentresAndGroupsData } = await import('./services/dataSync.service.js')
  await syncUsersAndPasswords()
  await syncCentresAndGroupsData()
} catch (err) {
  fastify.log.error('MongoDB connection error:', err)
}

// Register API Routes under /api prefix
await fastify.register(masterRoutes, { prefix: '/api' })

// Root Info
fastify.get('/', async () => {
  return {
    organization: 'Etyon Foundation',
    system: 'Loan & Microfinance Management API',
    architecture: 'Enterprise Modular MVC with Zod Validations',
    status: 'ACTIVE',
    version: '1.0.0',
    documentation: '/api/health',
  }
})

const PORT = Number(process.env.PORT) || 5001

const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' })
    console.log(`Etyon Foundation Fastify Server running at http://localhost:${PORT}`)
  } catch (err) {
    fastify.log.error(err)
    process.exit(1)
  }
}

start()
