// Each input row has a new parent ID before we write it. Prisma generates fresh CUIDs.
function copyFields(row) {
    const fields = { ...row }
    delete fields.id
    delete fields.createdAt
    delete fields.updatedAt
    return fields
}

function newId(ids, oldId) {
    if (oldId === null) return null
    if (!ids.has(oldId)) throw new Error('Invalid link in the demo template')
    return ids.get(oldId)
}

// Match using the destination's unique fields. A bulk insert can return rows in any order.
async function copyParents(model, source, transform, uniqueFields) {
    if (!source.length) return new Map()

    const key = row => JSON.stringify(uniqueFields.map(field => row[field]))
    const data = source.map(row => transform(copyFields(row)))
    const inserted = await model.createManyAndReturn({ data })
    const byKey = new Map(inserted.map(row => [key(row), row.id]))

    const ids = new Map()
    source.forEach((row, index) => {
        ids.set(row.id, newId(byKey, key(data[index])))
    })
    return ids
}

// This is a small simulated template. Fail visibly if it grows beyond the copy budget.
async function readRows(model, where) {
    const limit = 5000
    const rows = await model.findMany({ where, take: limit + 1 })
    if (rows.length > limit) throw new Error('Demo exceeds the per-table copy limit')
    return rows
}

async function copyChildren(model, where, transform) {
    const rows = await readRows(model, where)
    if (!rows.length) return
    const data = rows.map(row => transform(copyFields(row)))
    await model.createMany({ data })
}

export async function cloneDemo(tx, sourceId, sandboxId) {
    const plants = await readRows(tx.plant, { workspaceId: sourceId })
    if (!plants.length) throw new Error('Demo plant is missing')

    const plantIds = await copyParents(tx.plant, plants, row => ({
        ...row,
        workspaceId: sandboxId,
    }), ['workspaceId', 'name'])

    const areas = await readRows(tx.area, { plantId: { in: [...plantIds.keys()] } })
    const areaIds = await copyParents(tx.area, areas, row => ({
        ...row,
        plantId: newId(plantIds, row.plantId),
    }), ['plantId', 'name'])

    const inAreas = { areaId: { in: [...areaIds.keys()] } }
    const equipment = await readRows(tx.equipment, inAreas)
    const equipmentIds = await copyParents(tx.equipment, equipment, row => ({
        ...row,
        areaId: newId(areaIds, row.areaId),
    }), ['areaId', 'tag'])

    const instruments = await readRows(tx.instrument, inAreas)
    const instrumentIds = await copyParents(tx.instrument, instruments, row => ({
        ...row,
        areaId: newId(areaIds, row.areaId),
        equipmentId: newId(equipmentIds, row.equipmentId),
    }), ['areaId', 'tag'])

    const controllers = await readRows(tx.iOController, inAreas)
    const controllerIds = await copyParents(tx.iOController, controllers, row => ({
        ...row,
        areaId: newId(areaIds, row.areaId),
        isSimulated: true,
    }), ['areaId', 'tag'])

    const inControllers = { controllerId: { in: [...controllerIds.keys()] } }
    await copyChildren(tx.iOChannel, inControllers, row => ({
        ...row,
        controllerId: newId(controllerIds, row.controllerId),
        instrumentId: newId(instrumentIds, row.instrumentId),
        equipmentId: newId(equipmentIds, row.equipmentId),
        isSimulated: true,
    }))

    const forInstruments = { instrumentId: { in: [...instrumentIds.keys()] } }
    const forEquipment = { equipmentId: { in: [...equipmentIds.keys()] } }

    const remapInstrument = row => ({
        ...row,
        instrumentId: newId(instrumentIds, row.instrumentId),
    })
    // Copy at most twelve recent samples per instrument into a private workspace.
    const history = await tx.instrument.findMany({
        where: { id: { in: [...instrumentIds.keys()] } },
        select: { measurements: { take: 12, orderBy: { recordedAt: 'desc' } } },
    })
    const samples = history.flatMap(row => row.measurements.map(m => remapInstrument(copyFields(m))))
    if (samples.length) await tx.measurement.createMany({ data: samples })
    await copyChildren(tx.calibrationRecord, forInstruments, remapInstrument)

    await copyChildren(tx.maintenanceWorkOrder, forEquipment, row => ({
        ...row,
        equipmentId: newId(equipmentIds, row.equipmentId),
        workOrderNo: 'SB-' + sandboxId + '-' + row.workOrderNo,
    }))

    // One OR query also covers a rule attached to both an instrument and equipment.
    const rules = await readRows(tx.alarmRule, { OR: [forInstruments, forEquipment] })
    const ruleIds = new Map()
    for (const rule of rules) {
        // Names can repeat. Use the ID returned by each create.
        const copy = await tx.alarmRule.create({
            data: {
                ...copyFields(rule),
                instrumentId: newId(instrumentIds, rule.instrumentId),
                equipmentId: newId(equipmentIds, rule.equipmentId),
            },
            select: { id: true },
        })
        ruleIds.set(rule.id, copy.id)
    }

    const forRules = { alarmRuleId: { in: [...ruleIds.keys()] } }
    await copyChildren(tx.alarmEvent, forRules, row => ({
        ...row,
        alarmRuleId: newId(ruleIds, row.alarmRuleId),
    }))
}
