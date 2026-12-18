import fs from 'fs'
import path from 'path'
import { pipeline } from 'stream/promises'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const uploadsDir = path.join(__dirname, '../../uploads')

// Ensure uploads directory exists
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

export async function uploadRoutes(fastify, options) {
  /**
   * POST /api/upload
   * Accepts multipart/form-data with file field
   */
  fastify.post('/', async (request, reply) => {
    try {
      const data = await request.file()
      if (!data) {
        return reply.status(400).send({
          success: false,
          error: 'No file uploaded',
          message: 'Please provide a file in the multipart request',
        })
      }

      const originalName = data.filename || 'upload.bin'
      const sanitizedName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_')
      const ext = path.extname(sanitizedName) || '.jpg'
      const baseName = path.basename(sanitizedName, ext)
      const uniqueFileName = `${baseName}_${Date.now()}${ext}`
      const targetFilePath = path.join(uploadsDir, uniqueFileName)

      // Stream file to disk
      await pipeline(data.file, fs.createWriteStream(targetFilePath))

      const stats = fs.statSync(targetFilePath)
      const sizeBytes = stats.size
      const sizeKB = Math.round(sizeBytes / 1024)

      const host = request.headers.host || 'localhost:5001'
      const protocol = request.protocol || 'http'
      const fileUrl = `/uploads/${uniqueFileName}`
      const fullUrl = `${protocol}://${host}${fileUrl}`

      return reply.status(201).send({
        success: true,
        fileUrl,
        fullUrl,
        fileName: originalName,
        storedFileName: uniqueFileName,
        size: `${sizeKB} KB`,
        sizeBytes,
        mimetype: data.mimetype,
        uploadedAt: new Date().toISOString(),
      })
    } catch (err) {
      request.log.error('File upload failed:', err)
      return reply.status(500).send({
        success: false,
        error: 'Upload Failed',
        message: err.message || 'An error occurred while uploading the file',
      })
    }
  })

  /**
   * GET /api/upload
   * List all uploaded files in the uploads repository
   */
  fastify.get('/', async (request, reply) => {
    try {
      if (!fs.existsSync(uploadsDir)) {
        return { success: true, count: 0, files: [] }
      }

      const host = request.headers.host || 'localhost:5001'
      const protocol = request.protocol || 'http'

      const fileNames = fs.readdirSync(uploadsDir)
      const files = fileNames
        .filter((name) => !name.startsWith('.'))
        .map((name) => {
          const filePath = path.join(uploadsDir, name)
          const stats = fs.statSync(filePath)
          const ext = path.extname(name).toLowerCase()
          const isImg = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)

          return {
            id: `up-${name}`,
            name,
            url: `${protocol}://${host}/uploads/${name}`,
            fileUrl: `/uploads/${name}`,
            size: `${Math.round(stats.size / 1024)} KB`,
            category: isImg ? 'photo' : 'document',
            type: isImg ? 'image/jpeg' : 'application/pdf',
            uploadedAt: stats.mtime.toLocaleDateString('en-GB'),
          }
        })

      return {
        success: true,
        count: files.length,
        files,
      }
    } catch (err) {
      return reply.status(500).send({
        success: false,
        error: 'Fetch Failed',
        message: err.message,
      })
    }
  })

  /**
   * DELETE /api/upload/:name
   * Delete an uploaded file from disk repository
   */
  fastify.delete('/:name', async (request, reply) => {
    try {
      const fileName = path.basename(request.params.name)
      const filePath = path.join(uploadsDir, fileName)

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath)
        return {
          success: true,
          message: `File ${fileName} deleted successfully`,
        }
      }

      return reply.status(404).send({
        success: false,
        error: 'Not Found',
        message: 'File not found on server',
      })
    } catch (err) {
      return reply.status(500).send({
        success: false,
        error: 'Delete Failed',
        message: err.message,
      })
    }
  })
}

export default uploadRoutes
