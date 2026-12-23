import { describe, expect, it } from 'vitest'

import {
    generateSandboxToken,
    hashSandboxToken,
} from '../utils/session-token.js'

describe('Sandbox session token', () => {
    it('should generate a valid token', () => {
        const token = generateSandboxToken()

        expect(token).toMatch(/^[a-f0-9]{64}$/)
    })

    it('should generate different tokens', () => {
        const firstToken = generateSandboxToken()
        const secondToken = generateSandboxToken()

        expect(firstToken).not.toBe(secondToken)
    })

    it('should generate the same hash for the same token', () => {
        const token = generateSandboxToken()

        const firstHash = hashSandboxToken(token)
        const secondHash = hashSandboxToken(token)

        expect(firstHash).toBe(secondHash)
    })

    it('should generate different hashes for different tokens', () => {
        const firstHash = hashSandboxToken('first-token')
        const secondHash = hashSandboxToken('second-token')

        expect(firstHash).not.toBe(secondHash)
    })

    it('should generate a valid SHA-256 hash', () => {
        const token = generateSandboxToken()
        const hash = hashSandboxToken(token)

        expect(hash).toMatch(/^[a-f0-9]{64}$/)
        expect(hash).not.toBe(token)
    })
})