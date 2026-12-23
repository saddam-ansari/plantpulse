import { randomBytes, createHash } from 'node:crypto'

export const generateSandboxToken = () => {
    return randomBytes(32).toString('hex')
}

export const hashSandboxToken = (token) => {
    return createHash('sha256')
        .update(token)
        .digest('hex')
}