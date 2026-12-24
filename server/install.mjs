// Run from the PlantPulse server directory. No argument means preview only.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'

const lesson = dirname(fileURLToPath(import.meta.url))
const server = realpathSync(process.cwd())
const files = [
    'src/middleware/workspace-access.js',
    'src/__tests__/workspace-access.test.js',
    'src/validators/equipment-input.js',
    'src/routes/equipment.routes.js',
    'src/controllers/equipment.controller.js',
    'src/services/equipment.service.js',
    'src/__tests__/equipment.api.test.js',
    'checks/equipment-postgres.js',
]

const required = [
    'package.json', 'src/app.js', 'src/config/prisma.js', 'src/config/workspace.js',
    'src/services/workspace.service.js', 'src/routes/sandbox.routes.js',
]
if (lesson === server || required.some(file => !existsSync(join(server, file)))) {
    throw new Error('Extract the lesson outside the project. Run this file from the existing PlantPulse server folder after the sandbox lesson.')
}
function checkDestination(path) {
    let existing = path
    while (!existsSync(existing)) existing = dirname(existing)
    const fromServer = relative(server, realpathSync(existing))
    if (fromServer.startsWith('..') || isAbsolute(fromServer)) throw new Error('Unexpected destination ' + path)
}

const changed = []
for (const file of files) {
    const source = join(lesson, file)
    const target = join(server, file)
    checkDestination(target)
    const content = readFileSync(source)
    const exists = existsSync(target)
    const same = exists && readFileSync(target).equals(content)
    console.log(same ? 'KEEP    ' : exists ? 'REPLACE ' : 'ADD     ', file)
    if (!same) changed.push({ file, source, target, exists })
}

if (!changed.length) {
    console.log('All lesson files already match.')
} else if (process.argv.length !== 3 || process.argv[2] !== '--apply') {
    console.log('Preview only. Compare REPLACE files. Use --apply only after review.')
} else {
    const root = join(homedir(), 'PlantPulse-backups')
    mkdirSync(root, { recursive: true })
    const backup = mkdtempSync(join(root, 'equipment-'))
    console.log('Backup folder:', backup)
    for (const {file, target, exists} of changed) {
        if (exists) {
            const saved = join(backup, file)
            mkdirSync(dirname(saved), { recursive: true })
            copyFileSync(target, saved)
        }
    }
    for (const {source, target} of changed) {
        mkdirSync(dirname(target), { recursive: true })
        copyFileSync(source, target)
    }
    console.log('Applied changes. Review git status, then run npm test.')
}
