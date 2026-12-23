import {
    getSharedDemoWorkspace,
    getSandboxWorkspace,
} from '../services/workspace.service.js'

import { SANDBOX_COOKIE_NAME } from '../config/workspace.js'

export const getDemoWorkspace = async (req, res, next) => {
    try {
        const workspace = await getSharedDemoWorkspace()

        if (!workspace) {
            return res.status(404).json({
                success: false,
                message: 'Shared demo workspace not found',
            })
        }

        return res.status(200).json({
            success: true,
            message: 'Shared demo workspace retrieved successfully',
            data: workspace,
        })
    } catch (error) {
        next(error)
    }
}

export const getCurrentWorkspace = async (req, res, next) => {
    try {
        res.set('Cache-Control', 'no-store')

        const token = req.cookies[SANDBOX_COOKIE_NAME]

        if (token === undefined) {
            return getDemoWorkspace(req, res, next)
        }

        const workspace = await getSandboxWorkspace(token)

        if (!workspace) {
            return res.status(401).json({
                success: false,
                message: 'Sandbox session is invalid or expired',
            })
        }

        return res.status(200).json({
            success: true,
            message: 'Current workspace retrieved successfully',
            data: workspace,
        })
    } catch (error) {
        next(error)
    }
}