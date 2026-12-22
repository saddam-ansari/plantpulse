import { prisma } from '../config/prisma.js';

export const getHealthStatus = (req, res) => {
  res.status(200).json({
    success: true,
    status: 'OK',
    service: 'PlantPulse API',
    method: req.method,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  })
}

export const getDatabaseHealth = async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.status(200).json({
      success: true,
      status: 'CONNECTED',
      database: 'PostgreSQL',
      message: 'Database connection is healthy',
    })
  } catch (error) {
    next(error)
  }
}
