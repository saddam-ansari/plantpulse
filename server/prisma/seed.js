
import 'dotenv/config'
import { prisma } from '../src/config/prisma.js'

// ======================================================
// PLANTPULSE - COMPLETE DATABASE SEED
// ======================================================

// Shared demo workspace and plant
const WORKSPACE_NAME = 'PlantPulse Shared Demo'
const PLANT_NAME = 'Water Treatment Plant'

const INITIAL_TIME = new Date(Math.floor(Date.now() / 300000) * 300000)

// Maps used to access records created during seeding.
const areas = new Map()
const equipmentRecords = new Map()
const instrumentRecords = new Map()
const controllerRecords = new Map()
const channelRecords = new Map()
const alarmRuleRecords = new Map()

// ======================================================
// 1. CREATE SHARED DEMO WORKSPACE
// ======================================================

const existingWorkspace = await prisma.workspace.findFirst({
  where: {
    name: WORKSPACE_NAME,
    type: 'SHARED_DEMO',
  },
})

const sharedWorkspace = existingWorkspace
  ? await prisma.workspace.update({
      where: { id: existingWorkspace.id },
      data: { name: WORKSPACE_NAME },
    })
  : await prisma.workspace.create({
      data: {
        name: WORKSPACE_NAME,
        type: 'SHARED_DEMO',
      },
    })

console.log('Shared workspace ready:', sharedWorkspace.name)

// ======================================================
// 2. CREATE WATER TREATMENT PLANT
// ======================================================

const plant = await prisma.plant.upsert({
  where: {
    workspaceId_name: {
      workspaceId: sharedWorkspace.id,
      name: PLANT_NAME,
    },
  },
  update: {
    description: 'Simulated industrial water treatment plant.',
    location: 'PlantPulse Shared Demo',
    isActive: true,
  },
  create: {
    name: PLANT_NAME,
    description: 'Simulated industrial water treatment plant.',
    location: 'PlantPulse Shared Demo',
    isActive: true,
    workspaceId: sharedWorkspace.id,
  },
})

console.log('Plant ready:', plant.name)

// ======================================================
// 3. CREATE PLANT AREAS
// ======================================================

const areaDefinitions = [
  {
    name: 'Raw Water Intake',
    description: 'Raw water collection and intake pumping.',
  },
  {
    name: 'Filtration',
    description: 'Water filtration and pressure monitoring.',
  },
  {
    name: 'Chemical Dosing',
    description: 'Chemical dosing and treatment monitoring.',
  },
  {
    name: 'Treated Water Storage',
    description: 'Treated water storage and distribution.',
  },
  {
    name: 'Utilities',
    description: 'Utility equipment and auxiliary systems.',
  },
]

for (const definition of areaDefinitions) {
  const area = await prisma.area.upsert({
    where: {
      plantId_name: {
        plantId: plant.id,
        name: definition.name,
      },
    },
    update: {
      description: definition.description,
    },
    create: {
      name: definition.name,
      description: definition.description,
      plantId: plant.id,
    },
  })

  areas.set(definition.name, area)
}

console.log('Plant areas created:', areas.size)

// ======================================================
// 4. CREATE EQUIPMENT
// ======================================================

const equipmentDefinitions = [
  // Raw Water Intake
  {
    areaName: 'Raw Water Intake',
    tag: 'P-101',
    name: 'Raw Water Transfer Pump 1',
    type: 'PUMP',
    status: 'RUNNING',
    description: 'Primary raw water transfer pump.',
  },
  {
    areaName: 'Raw Water Intake',
    tag: 'P-102',
    name: 'Raw Water Transfer Pump 2',
    type: 'PUMP',
    status: 'STOPPED',
    description: 'Standby raw water transfer pump.',
  },
  {
    areaName: 'Raw Water Intake',
    tag: 'TK-101',
    name: 'Raw Water Storage Tank',
    type: 'TANK',
    status: 'RUNNING',
    description: 'Raw water collection tank.',
  },

  // Filtration
  {
    areaName: 'Filtration',
    tag: 'FL-101',
    name: 'Sand Filtration Unit',
    type: 'OTHER',
    status: 'RUNNING',
    description: 'Primary water filtration unit.',
  },
  {
    areaName: 'Filtration',
    tag: 'P-103',
    name: 'Filter Feed Pump',
    type: 'PUMP',
    status: 'RUNNING',
    description: 'Feeds water into the filtration system.',
  },
  {
    areaName: 'Filtration',
    tag: 'XV-101',
    name: 'Filtration Outlet Control Valve',
    type: 'VALVE',
    status: 'RUNNING',
    description: 'Modulating outlet valve.',
  },

  // Chemical Dosing
  {
    areaName: 'Chemical Dosing',
    tag: 'DP-101',
    name: 'Chemical Dosing Pump 1',
    type: 'PUMP',
    status: 'RUNNING',
    description: 'Primary chemical dosing pump.',
  },
  {
    areaName: 'Chemical Dosing',
    tag: 'DP-102',
    name: 'Chemical Dosing Pump 2',
    type: 'PUMP',
    status: 'STOPPED',
    description: 'Standby chemical dosing pump.',
  },
  {
    areaName: 'Chemical Dosing',
    tag: 'TK-102',
    name: 'Chemical Storage Tank',
    type: 'TANK',
    status: 'RUNNING',
    description: 'Chemical storage and dosing tank.',
  },

  // Treated Water Storage
  {
    areaName: 'Treated Water Storage',
    tag: 'TK-103',
    name: 'Treated Water Storage Tank',
    type: 'TANK',
    status: 'RUNNING',
    description: 'Stores treated water.',
  },
  {
    areaName: 'Treated Water Storage',
    tag: 'P-104',
    name: 'Distribution Pump',
    type: 'PUMP',
    status: 'RUNNING',
    description: 'Transfers treated water for distribution.',
  },

  // Utilities
  {
    areaName: 'Utilities',
    tag: 'M-101',
    name: 'Utility Motor',
    type: 'MOTOR',
    status: 'RUNNING',
    description: 'Auxiliary utility motor.',
  },
  {
    areaName: 'Utilities',
    tag: 'P-105',
    name: 'Utility Service Pump',
    type: 'PUMP',
    status: 'STOPPED',
    description: 'Utility service water pump.',
  },
]

for (const definition of equipmentDefinitions) {
  const area = areas.get(definition.areaName)

  if (!area) {
    throw new Error(`Area not found: ${definition.areaName}`)
  }

  const equipment = await prisma.equipment.upsert({
    where: {
      areaId_tag: {
        areaId: area.id,
        tag: definition.tag,
      },
    },
    update: {
      name: definition.name,
      type: definition.type,
      status: definition.status,
      description: definition.description,
    },
    create: {
      tag: definition.tag,
      name: definition.name,
      type: definition.type,
      status: definition.status,
      description: definition.description,
      areaId: area.id,
    },
  })

  equipmentRecords.set(definition.tag, equipment)
}

console.log('Equipment created:', equipmentRecords.size)

// ======================================================
// 5. CREATE INSTRUMENTS
// ======================================================

const instrumentDefinitions = [
  // Raw Water Intake
  {
    areaName: 'Raw Water Intake',
    equipmentTag: 'P-101',
    tag: 'PT-101',
    name: 'Raw Water Pressure Transmitter',
    type: 'PRESSURE',
    signalType: 'AI',
    unit: 'bar',
    minRange: 0,
    maxRange: 10,
  },
  {
    areaName: 'Raw Water Intake',
    equipmentTag: 'TK-101',
    tag: 'LT-101',
    name: 'Raw Water Tank Level Transmitter',
    type: 'LEVEL',
    signalType: 'AI',
    unit: '%',
    minRange: 0,
    maxRange: 100,
  },
  {
    areaName: 'Raw Water Intake',
    equipmentTag: 'P-101',
    tag: 'FT-101',
    name: 'Raw Water Flow Transmitter',
    type: 'FLOW',
    signalType: 'AI',
    unit: 'm3/h',
    minRange: 0,
    maxRange: 200,
  },

  // Filtration
  {
    areaName: 'Filtration',
    equipmentTag: 'FL-101',
    tag: 'PT-102',
    name: 'Filter Inlet Pressure Transmitter',
    type: 'PRESSURE',
    signalType: 'AI',
    unit: 'bar',
    minRange: 0,
    maxRange: 16,
  },
  {
    areaName: 'Filtration',
    equipmentTag: 'FL-101',
    tag: 'PT-103',
    name: 'Filter Outlet Pressure Transmitter',
    type: 'PRESSURE',
    signalType: 'AI',
    unit: 'bar',
    minRange: 0,
    maxRange: 10,
  },
  {
    areaName: 'Filtration',
    equipmentTag: 'FL-101',
    tag: 'TT-101',
    name: 'Filter Temperature Transmitter',
    type: 'TEMPERATURE',
    signalType: 'AI',
    unit: '°C',
    minRange: 0,
    maxRange: 100,
  },
  {
    areaName: 'Filtration',
    equipmentTag: 'FL-101',
    tag: 'AIT-102',
    name: 'Water Turbidity Analyzer',
    type: 'TURBIDITY',
    signalType: 'AI',
    unit: 'NTU',
    minRange: 0,
    maxRange: 10,
  },

  // Chemical Dosing
  {
    areaName: 'Chemical Dosing',
    equipmentTag: 'DP-101',
    tag: 'PT-104',
    name: 'Chemical Dosing Pressure Transmitter',
    type: 'PRESSURE',
    signalType: 'AI',
    unit: 'bar',
    minRange: 0,
    maxRange: 16,
  },
  {
    areaName: 'Chemical Dosing',
    equipmentTag: 'DP-101',
    tag: 'FT-102',
    name: 'Chemical Dosing Flow Transmitter',
    type: 'FLOW',
    signalType: 'AI',
    unit: 'L/h',
    minRange: 0,
    maxRange: 20,
  },
  {
    areaName: 'Chemical Dosing',
    equipmentTag: 'TK-102',
    tag: 'AIT-101',
    name: 'Chemical Process pH Analyzer',
    type: 'PH',
    signalType: 'AI',
    unit: 'pH',
    minRange: 0,
    maxRange: 14,
  },
  {
    areaName: 'Chemical Dosing',
    equipmentTag: 'TK-102',
    tag: 'LT-102',
    name: 'Chemical Tank Level Transmitter',
    type: 'LEVEL',
    signalType: 'AI',
    unit: '%',
    minRange: 0,
    maxRange: 100,
  },

  // Treated Water Storage
  {
    areaName: 'Treated Water Storage',
    equipmentTag: 'TK-103',
    tag: 'LT-103',
    name: 'Treated Water Tank Level Transmitter',
    type: 'LEVEL',
    signalType: 'AI',
    unit: '%',
    minRange: 0,
    maxRange: 100,
  },
  {
    areaName: 'Treated Water Storage',
    equipmentTag: 'P-104',
    tag: 'FT-103',
    name: 'Treated Water Flow Transmitter',
    type: 'FLOW',
    signalType: 'AI',
    unit: 'm3/h',
    minRange: 0,
    maxRange: 250,
  },
  {
    areaName: 'Treated Water Storage',
    equipmentTag: 'TK-103',
    tag: 'AIT-103',
    name: 'Residual Chlorine Analyzer',
    type: 'CHLORINE',
    signalType: 'AI',
    unit: 'mg/L',
    minRange: 0,
    maxRange: 5,
  },

  // Utilities
  {
    areaName: 'Utilities',
    equipmentTag: 'M-101',
    tag: 'TT-102',
    name: 'Utility Motor Temperature Transmitter',
    type: 'TEMPERATURE',
    signalType: 'AI',
    unit: '°C',
    minRange: 0,
    maxRange: 150,
  },
]

for (const definition of instrumentDefinitions) {
  const area = areas.get(definition.areaName)
  const equipment = equipmentRecords.get(definition.equipmentTag)

  if (!area || !equipment) {
    throw new Error(`Invalid instrument mapping: ${definition.tag}`)
  }

  const instrument = await prisma.instrument.upsert({
    where: {
      areaId_tag: {
        areaId: area.id,
        tag: definition.tag,
      },
    },
    update: {
      name: definition.name,
      type: definition.type,
      signalType: definition.signalType,
      unit: definition.unit,
      minRange: definition.minRange,
      maxRange: definition.maxRange,
      isActive: true,
      equipmentId: equipment.id,
    },
    create: {
      tag: definition.tag,
      name: definition.name,
      type: definition.type,
      signalType: definition.signalType,
      unit: definition.unit,
      minRange: definition.minRange,
      maxRange: definition.maxRange,
      isActive: true,
      areaId: area.id,
      equipmentId: equipment.id,
    },
  })

  instrumentRecords.set(definition.tag, instrument)
}

console.log('Instruments created:', instrumentRecords.size)

// ======================================================
// 6. CREATE VIRTUAL CONTROLLERS
// ======================================================

const controllerDefinitions = [
  {
    areaName: 'Raw Water Intake',
    tag: 'PLC-101',
    name: 'Raw Water Intake Controller',
  },
  {
    areaName: 'Filtration',
    tag: 'PLC-102',
    name: 'Filtration Controller',
  },
  {
    areaName: 'Chemical Dosing',
    tag: 'PLC-103',
    name: 'Chemical Dosing Controller',
  },
  {
    areaName: 'Treated Water Storage',
    tag: 'PLC-104',
    name: 'Treated Water Storage Controller',
  },
  {
    areaName: 'Utilities',
    tag: 'PLC-105',
    name: 'Utilities Controller',
  },
]

for (const definition of controllerDefinitions) {
  const area = areas.get(definition.areaName)

  if (!area) {
    throw new Error(`Controller area not found: ${definition.areaName}`)
  }

  const controller = await prisma.iOController.upsert({
    where: {
      areaId_tag: {
        areaId: area.id,
        tag: definition.tag,
      },
    },
    update: {
      name: definition.name,
      status: 'ONLINE',
      isSimulated: true,
    },
    create: {
      tag: definition.tag,
      name: definition.name,
      status: 'ONLINE',
      isSimulated: true,
      areaId: area.id,
    },
  })

  controllerRecords.set(definition.areaName, controller)
}

console.log('Virtual controllers created:', controllerRecords.size)

// ======================================================
// 7. CREATE I/O CHANNELS
// ======================================================

const channelDefinitions = []
const channelCounters = new Map()

function nextChannelNumber(areaName) {
  const next = (channelCounters.get(areaName) || 0) + 1
  channelCounters.set(areaName, next)
  return next
}

function addChannel({
  areaName,
  signalType,
  name,
  instrumentTag = null,
  equipmentTag = null,
  rawMin = 0,
  rawMax = 1,
  engineeringMin = 0,
  engineeringMax = 1,
  unit = null,
}) {
  const channelNumber = nextChannelNumber(areaName)

  const prefix = signalType

  channelDefinitions.push({
    areaName,
    tag: `${prefix}-${String(channelNumber).padStart(3, '0')}`,
    name,
    signalType,
    channelNumber,
    address: `${prefix}.${channelNumber}`,
    instrumentTag,
    equipmentTag,
    rawMin,
    rawMax,
    engineeringMin,
    engineeringMax,
    unit,
  })
}

// 7.1 Analog input channels for instruments

for (const definition of instrumentDefinitions) {
  const instrument = instrumentRecords.get(definition.tag)

  if (!instrument) {
    throw new Error(`Instrument not found: ${definition.tag}`)
  }

  addChannel({
    areaName: definition.areaName,
    signalType: 'AI',
    name: `${definition.tag} Analog Input`,
    instrumentTag: definition.tag,
    rawMin: 4,
    rawMax: 20,
    engineeringMin: definition.minRange,
    engineeringMax: definition.maxRange,
    unit: definition.unit,
  })
}

// 7.2 Digital input and output channels for equipment

const controlledEquipment = [
  { areaName: 'Raw Water Intake', equipmentTag: 'P-101' },
  { areaName: 'Raw Water Intake', equipmentTag: 'P-102' },
  { areaName: 'Filtration', equipmentTag: 'P-103' },
  { areaName: 'Chemical Dosing', equipmentTag: 'DP-101' },
  { areaName: 'Chemical Dosing', equipmentTag: 'DP-102' },
  { areaName: 'Treated Water Storage', equipmentTag: 'P-104' },
  { areaName: 'Utilities', equipmentTag: 'M-101' },
  { areaName: 'Utilities', equipmentTag: 'P-105' },
]

for (const mapping of controlledEquipment) {
  const equipment = equipmentRecords.get(mapping.equipmentTag)

  if (!equipment) {
    throw new Error(`Equipment not found: ${mapping.equipmentTag}`)
  }

  addChannel({
    areaName: mapping.areaName,
    signalType: 'DI',
    name: `${equipment.tag} Running Feedback`,
    equipmentTag: equipment.tag,
  })

  addChannel({
    areaName: mapping.areaName,
    signalType: 'DO',
    name: `${equipment.tag} Start Stop Command`,
    equipmentTag: equipment.tag,
  })
}

// 7.3 Valve digital feedback and analog position command

addChannel({
  areaName: 'Filtration',
  signalType: 'DI',
  name: 'XV-101 Open Closed Feedback',
  equipmentTag: 'XV-101',
})

addChannel({
  areaName: 'Filtration',
  signalType: 'AO',
  name: 'XV-101 Valve Position Command',
  equipmentTag: 'XV-101',
  rawMin: 4,
  rawMax: 20,
  engineeringMin: 0,
  engineeringMax: 100,
  unit: '%',
})

// 7.4 Pump analog speed command

addChannel({
  areaName: 'Raw Water Intake',
  signalType: 'AO',
  name: 'P-101 VFD Speed Reference',
  equipmentTag: 'P-101',
  rawMin: 4,
  rawMax: 20,
  engineeringMin: 0,
  engineeringMax: 100,
  unit: '%',
})

// 7.5 Create or update I/O channels

for (const definition of channelDefinitions) {
  const controller = controllerRecords.get(definition.areaName)

  const instrument = definition.instrumentTag
    ? instrumentRecords.get(definition.instrumentTag)
    : null

  const equipment = definition.equipmentTag
    ? equipmentRecords.get(definition.equipmentTag)
    : null

  if (!controller) {
    throw new Error(`Controller not found for ${definition.areaName}`)
  }

  if (Boolean(instrument) === Boolean(equipment)) {
    throw new Error(
      `Channel ${definition.tag} must map to exactly one instrument or equipment item`,
    )
  }

  const channel = await prisma.iOChannel.upsert({
    where: {
      controllerId_tag: {
        controllerId: controller.id,
        tag: definition.tag,
      },
    },
    update: {
      name: definition.name,
      signalType: definition.signalType,
      channelNumber: definition.channelNumber,
      address: definition.address,
      rawMin: definition.rawMin,
      rawMax: definition.rawMax,
      engineeringMin: definition.engineeringMin,
      engineeringMax: definition.engineeringMax,
      unit: definition.unit,
      isEnabled: true,
      isSimulated: true,
      instrumentId: instrument?.id ?? null,
      equipmentId: equipment?.id ?? null,
    },
    create: {
      tag: definition.tag,
      name: definition.name,
      signalType: definition.signalType,
      channelNumber: definition.channelNumber,
      address: definition.address,
      rawMin: definition.rawMin,
      rawMax: definition.rawMax,
      engineeringMin: definition.engineeringMin,
      engineeringMax: definition.engineeringMax,
      unit: definition.unit,
      isEnabled: true,
      isSimulated: true,
      controllerId: controller.id,
      instrumentId: instrument?.id ?? null,
      equipmentId: equipment?.id ?? null,
    },
  })

  channelRecords.set(
    `${definition.areaName}:${definition.tag}`,
    channel,
  )
}

console.log('I/O channels created:', channelRecords.size)

// ======================================================
// 8. CREATE INITIAL MEASUREMENTS
// ======================================================

const measurementDefinitions = [
  { tag: 'PT-101', value: 4.8 },
  { tag: 'LT-101', value: 68 },
  { tag: 'FT-101', value: 125 },

  { tag: 'PT-102', value: 9.2 },
  { tag: 'PT-103', value: 3.6 },
  { tag: 'TT-101', value: 32 },
  { tag: 'AIT-102', value: 6.4 },

  { tag: 'PT-104', value: 7.5 },
  { tag: 'FT-102', value: 8.5 },
  { tag: 'AIT-101', value: 7.2 },
  { tag: 'LT-102', value: 72 },

  { tag: 'LT-103', value: 78 },
  { tag: 'FT-103', value: 145 },
  { tag: 'AIT-103', value: 0.8 },

  { tag: 'TT-102', value: 42 },
]

function convertEngineeringToRaw(value, min, max) {
  if (
    min === null ||
    max === null ||
    min === undefined ||
    max === undefined ||
    max <= min
  ) {
    throw new Error('Invalid engineering range')
  }

  if (value < min || value > max) {
    throw new Error(`Measurement ${value} is outside ${min}-${max}`)
  }

  return 4 + ((value - min) / (max - min)) * 16
}

for (const definition of measurementDefinitions) {
  const instrument = instrumentRecords.get(definition.tag)

  if (!instrument) {
    throw new Error(`Instrument not found: ${definition.tag}`)
  }

  const span = instrument.maxRange - instrument.minRange
  const saved = await prisma.measurement.findMany({
    where: { instrumentId:instrument.id, recordedAt:{ gte:new Date(INITIAL_TIME.getTime() - 287 * 300000) } },
    select: { recordedAt:true },
  })
  const occupied = new Set(saved.map(row => Math.floor(row.recordedAt.getTime() / 300000)))
  const data = Array.from({ length: 288 }, (_, index) => {
    const time = INITIAL_TIME.getTime() - index * 300000
    const variation = index ? 0.018 * Math.sin(time / 1800000) + 0.009 * Math.cos(time / 370000) : 0
    const value = Number((definition.value + span * variation).toFixed(3))
    return {
      rawValue: convertEngineeringToRaw(value, instrument.minRange, instrument.maxRange),
      engineeringValue: value,
      unit: instrument.unit,
      quality: 'GOOD',
      recordedAt: new Date(time),
      instrumentId: instrument.id,
    }
  })
  const missing = data.filter(row => !occupied.has(Math.floor(row.recordedAt.getTime() / 300000)))
  if (missing.length) await prisma.measurement.createMany({ data:missing, skipDuplicates:true })
}

console.log('Prepared 24 hours of simulated readings')

// ======================================================
// 9. CREATE ALARM RULES
// ======================================================

const alarmRuleDefinitions = [
  {
    id: 'demo-alarm-lt103-high', name:'High treated storage level', instrumentTag:'LT-103',
    condition:'HIGH', threshold:90, severity:'HIGH', delaySeconds:0, deadband:2,
  },
  {
    id: 'demo-alarm-ait102-quality', name:'Turbidity sensor unavailable', instrumentTag:'AIT-102',
    condition:'BAD_QUALITY', threshold:null, severity:'HIGH', delaySeconds:0, deadband:0,
  },
  {
    id: 'demo-alarm-tt101-stale', name:'Filter temperature signal unreliable', instrumentTag:'TT-101',
    condition:'BAD_QUALITY', threshold:null, severity:'MEDIUM', delaySeconds:0, deadband:0,
  },
  {
    id: 'demo-alarm-ft103-low', name:'Low distribution flow', instrumentTag:'FT-103',
    condition:'LOW', threshold:40, severity:'MEDIUM', delaySeconds:5, deadband:5,
  },
  {
    id: 'demo-alarm-pt101-high',
    name: 'Raw Water High Pressure',
    instrumentTag: 'PT-101',
    condition: 'HIGH',
    threshold: 8,
    severity: 'HIGH',
    delaySeconds: 5,
    deadband: 0.2,
  },
  {
    id: 'demo-alarm-lt101-low',
    name: 'Raw Water Tank Low Level',
    instrumentTag: 'LT-101',
    condition: 'LOW',
    threshold: 25,
    severity: 'HIGH',
    delaySeconds: 5,
    deadband: 2,
  },
  {
    id: 'demo-alarm-pt102-high',
    name: 'Filter Inlet High Pressure',
    instrumentTag: 'PT-102',
    condition: 'HIGH',
    threshold: 8,
    severity: 'HIGH',
    delaySeconds: 5,
    deadband: 0.2,
  },
  {
    id: 'demo-alarm-pt102-highhigh',
    name: 'Filter Inlet Critical Pressure',
    instrumentTag: 'PT-102',
    condition: 'HIGH_HIGH',
    threshold: 9,
    severity: 'CRITICAL',
    delaySeconds: 2,
    deadband: 0.2,
  },
  {
    id: 'demo-alarm-ait102-high',
    name: 'High Water Turbidity',
    instrumentTag: 'AIT-102',
    condition: 'HIGH',
    threshold: 5,
    severity: 'CRITICAL',
    delaySeconds: 2,
    deadband: 0.5,
  },
  {
    id: 'demo-alarm-tt101-high',
    name: 'Filter High Temperature',
    instrumentTag: 'TT-101',
    condition: 'HIGH',
    threshold: 75,
    severity: 'MEDIUM',
    delaySeconds: 10,
    deadband: 2,
  },
  {
    id: 'demo-alarm-ait101-low',
    name: 'Chemical Process Low pH',
    instrumentTag: 'AIT-101',
    condition: 'LOW',
    threshold: 6.5,
    severity: 'HIGH',
    delaySeconds: 5,
    deadband: 0.2,
  },
  {
    id: 'demo-alarm-lt103-low',
    name: 'Treated Water Tank Low Level',
    instrumentTag: 'LT-103',
    condition: 'LOW',
    threshold: 20,
    severity: 'HIGH',
    delaySeconds: 5,
    deadband: 2,
  },
  {
    id: 'demo-alarm-ait103-low',
    name: 'Low Residual Chlorine',
    instrumentTag: 'AIT-103',
    condition: 'LOW',
    threshold: 0.3,
    severity: 'CRITICAL',
    delaySeconds: 5,
    deadband: 0.05,
  },
  {
    id: 'demo-alarm-tt102-high',
    name: 'Utility High Temperature',
    instrumentTag: 'TT-102',
    condition: 'HIGH',
    threshold: 100,
    severity: 'HIGH',
    delaySeconds: 10,
    deadband: 2,
  },
  {
    id: 'demo-alarm-p101-fault',
    name: 'Raw Water Pump Fault',
    equipmentTag: 'P-101',
    condition: 'BAD_QUALITY',
    threshold: null,
    severity: 'CRITICAL',
    delaySeconds: 0,
    deadband: 0,
  },
]

for (const definition of alarmRuleDefinitions) {
  const instrument = definition.instrumentTag
    ? instrumentRecords.get(definition.instrumentTag)
    : null

  const equipment = definition.equipmentTag
    ? equipmentRecords.get(definition.equipmentTag)
    : null

  if (Boolean(instrument) === Boolean(equipment)) {
    throw new Error(
      `Alarm rule ${definition.name} must have exactly one target`,
    )
  }

  const alarmRule = await prisma.alarmRule.upsert({
    where: {
      id: definition.id,
    },
    update: {
      name: definition.name,
      condition: definition.condition,
      threshold: definition.threshold,
      severity: definition.severity,
      delaySeconds: definition.delaySeconds,
      deadband: definition.deadband,
      isEnabled: true,
      instrumentId: instrument?.id ?? null,
      equipmentId: equipment?.id ?? null,
    },
    create: {
      id: definition.id,
      name: definition.name,
      condition: definition.condition,
      threshold: definition.threshold,
      severity: definition.severity,
      delaySeconds: definition.delaySeconds,
      deadband: definition.deadband,
      isEnabled: true,
      instrumentId: instrument?.id ?? null,
      equipmentId: equipment?.id ?? null,
    },
  })

  alarmRuleRecords.set(definition.id, alarmRule)
}

console.log('Alarm rules created:', alarmRuleRecords.size)

// ======================================================
// 10. CREATE SAMPLE ALARM EVENTS
// ======================================================

const alarmEventDefinitions = [
  {
    id: 'demo-event-pt102-highhigh',
    ruleId: 'demo-alarm-pt102-highhigh',
    state: 'ACTIVE',
    message: 'Filter inlet pressure is 9.2 bar. High-high limit exceeded.',
    triggerValue: 9.2,
    triggeredAt: new Date(INITIAL_TIME.getTime() - 120000),
    acknowledgedAt: null,
    clearedAt: null,
    acknowledgedBy: null,
  },
  {
    id: 'demo-event-ait102-high',
    ruleId: 'demo-alarm-ait102-high',
    state: 'ACKNOWLEDGED',
    message: 'Water turbidity is 6.4 NTU. High limit exceeded.',
    triggerValue: 6.4,
    triggeredAt: new Date(INITIAL_TIME.getTime() - 120000),
    acknowledgedAt: new Date(INITIAL_TIME.getTime() - 60000),
    clearedAt: null,
    acknowledgedBy: 'Demo Operator',
  },
]

for (const definition of alarmEventDefinitions) {
  const rule = alarmRuleRecords.get(definition.ruleId)

  if (!rule) {
    throw new Error(`Alarm rule not found: ${definition.ruleId}`)
  }

  await prisma.alarmEvent.upsert({
    where: { id: definition.id },
    update: {
      state: definition.state,
      message: definition.message,
      triggerValue: definition.triggerValue,
      triggeredAt: definition.triggeredAt,
      acknowledgedAt: definition.acknowledgedAt,
      clearedAt: definition.clearedAt,
      acknowledgedBy: definition.acknowledgedBy,
      alarmRuleId: rule.id,
    },
    create: {
      id: definition.id,
      state: definition.state,
      message: definition.message,
      triggerValue: definition.triggerValue,
      triggeredAt: definition.triggeredAt,
      acknowledgedAt: definition.acknowledgedAt,
      clearedAt: definition.clearedAt,
      acknowledgedBy: definition.acknowledgedBy,
      alarmRuleId: rule.id,
    },
  })
}

console.log('Sample alarm events created:', alarmEventDefinitions.length)

// ======================================================
// 11. CREATE MAINTENANCE WORK ORDERS
// ======================================================

const workOrderDefinitions = [
  {
    workOrderNo: 'WO-2026-001',
    equipmentTag: 'P-101',
    title: 'Raw Water Pump Inspection',
    description: 'Inspect pump vibration, bearings and motor condition.',
    type: 'PREVENTIVE',
    priority: 'HIGH',
    status: 'OPEN',
    assignedTo: 'Maintenance Team A',
  },
  {
    workOrderNo: 'WO-2026-002',
    equipmentTag: 'P-102',
    title: 'Standby Pump Inspection',
    description: 'Check standby pump readiness.',
    type: 'INSPECTION',
    priority: 'MEDIUM',
    status: 'OPEN',
    assignedTo: 'Maintenance Team A',
  },
  {
    workOrderNo: 'WO-2026-003',
    equipmentTag: 'FL-101',
    title: 'Filter Media Inspection',
    description: 'Inspect filter media and filtration condition.',
    type: 'PREVENTIVE',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    assignedTo: 'Maintenance Team B',
  },
  {
    workOrderNo: 'WO-2026-004',
    equipmentTag: 'XV-101',
    title: 'Outlet Valve Calibration',
    description: 'Check valve position feedback and actuator response.',
    type: 'INSPECTION',
    priority: 'MEDIUM',
    status: 'OPEN',
    assignedTo: 'Instrumentation Team',
  },
  {
    workOrderNo: 'WO-2026-005',
    equipmentTag: 'DP-101',
    title: 'Dosing Pump Preventive Maintenance',
    description: 'Inspect dosing pump and chemical delivery.',
    type: 'PREVENTIVE',
    priority: 'HIGH',
    status: 'OPEN',
    assignedTo: 'Maintenance Team B',
  },
  {
    workOrderNo: 'WO-2026-006',
    equipmentTag: 'TK-103',
    title: 'Treated Tank Inspection',
    description: 'Inspect tank level instrumentation and condition.',
    type: 'INSPECTION',
    priority: 'LOW',
    status: 'COMPLETED',
    assignedTo: 'Maintenance Team C',
  },
  {
    workOrderNo: 'WO-2026-007',
    equipmentTag: 'M-101',
    title: 'Utility Motor Temperature Check',
    description: 'Inspect motor temperature and cooling.',
    type: 'CORRECTIVE',
    priority: 'MEDIUM',
    status: 'OPEN',
    assignedTo: 'Electrical Team',
  },
  {
    workOrderNo: 'WO-2026-008',
    equipmentTag: 'P-104',
    title: 'Distribution Pump Inspection',
    description: 'Check distribution pump operation.',
    type: 'PREVENTIVE',
    priority: 'MEDIUM',
    status: 'OPEN',
    assignedTo: 'Maintenance Team C',
  },
]

for (const definition of workOrderDefinitions) {
  const equipment = equipmentRecords.get(definition.equipmentTag)

  if (!equipment) {
    throw new Error(`Work order equipment not found: ${definition.equipmentTag}`)
  }

  await prisma.maintenanceWorkOrder.upsert({
    where: {
      workOrderNo: definition.workOrderNo,
    },
    update: {
      title: definition.title,
      description: definition.description,
      type: definition.type,
      priority: definition.priority,
      status: definition.status,
      assignedTo: definition.assignedTo,
      equipmentId: equipment.id,
    },
    create: {
      workOrderNo: definition.workOrderNo,
      title: definition.title,
      description: definition.description,
      type: definition.type,
      priority: definition.priority,
      status: definition.status,
      assignedTo: definition.assignedTo,
      equipmentId: equipment.id,
    },
  })
}

console.log('Maintenance work orders created:', workOrderDefinitions.length)

// ======================================================
// 12. CREATE CALIBRATION RECORDS
// ======================================================

const calibrationDefinitions = [
  { tag: 'PT-101', result: 'PASSED', value: 4.8 },
  { tag: 'LT-101', result: 'PASSED', value: 68 },
  { tag: 'FT-101', result: 'PASSED', value: 125 },
  { tag: 'PT-102', result: 'CONDITIONAL', value: 9.2 },
  { tag: 'PT-103', result: 'PASSED', value: 3.6 },
  { tag: 'TT-101', result: 'PASSED', value: 32 },
  { tag: 'AIT-102', result: 'PASSED', value: 6.4 },
  { tag: 'PT-104', result: 'PASSED', value: 7.5 },
  { tag: 'FT-102', result: 'PASSED', value: 8.5 },
  { tag: 'AIT-101', result: 'PASSED', value: 7.2 },
  { tag: 'LT-102', result: 'PASSED', value: 72 },
  { tag: 'LT-103', result: 'PASSED', value: 78 },
  { tag: 'FT-103', result: 'PASSED', value: 145 },
  { tag: 'AIT-103', result: 'PASSED', value: 0.8 },
  { tag: 'TT-102', result: 'PASSED', value: 42 },
]

for (const definition of calibrationDefinitions) {
  const instrument = instrumentRecords.get(definition.tag)

  if (!instrument) {
    throw new Error(`Calibration instrument not found: ${definition.tag}`)
  }

  await prisma.calibrationRecord.upsert({
    where: {
      id: `demo-calibration-${definition.tag.toLowerCase()}`,
    },
    update: {
      calibratedAt: INITIAL_TIME,
      nextDueAt: new Date(INITIAL_TIME.getTime() + 180 * 86400000),
      result: definition.result,
      performedBy: 'PlantPulse Instrumentation Team',
      referenceStandard: 'Demo Reference Standard',
      asFoundValue: definition.value,
      asLeftValue: definition.value,
      notes: 'Simulated calibration record for demonstration.',
      instrumentId: instrument.id,
    },
    create: {
      id: `demo-calibration-${definition.tag.toLowerCase()}`,
      calibratedAt: INITIAL_TIME,
      nextDueAt: new Date(INITIAL_TIME.getTime() + 180 * 86400000),
      result: definition.result,
      performedBy: 'PlantPulse Instrumentation Team',
      referenceStandard: 'Demo Reference Standard',
      asFoundValue: definition.value,
      asLeftValue: definition.value,
      notes: 'Simulated calibration record for demonstration.',
      instrumentId: instrument.id,
    },
  })
}

console.log('Calibration records created:', calibrationDefinitions.length)

// ======================================================
// 13. CREATE AUDIT LOGS
// ======================================================

const auditDefinitions = [
  {
    id: 'demo-audit-workspace',
    action: 'WORKSPACE_CREATED',
    entityType: 'Workspace',
    entityId: sharedWorkspace.id,
    details: {
      message: 'Shared demo workspace initialized.',
    },
  },
  {
    id: 'demo-audit-plant',
    action: 'PLANT_CREATED',
    entityType: 'Plant',
    entityId: plant.id,
    details: {
      message: 'Water treatment demo plant initialized.',
    },
  },
  {
    id: 'demo-audit-equipment',
    action: 'EQUIPMENT_SEEDED',
    entityType: 'Equipment',
    entityId: null,
    details: {
      count: equipmentRecords.size,
      message: 'Demo equipment records initialized.',
    },
  },
  {
    id: 'demo-audit-instruments',
    action: 'INSTRUMENTS_SEEDED',
    entityType: 'Instrument',
    entityId: null,
    details: {
      count: instrumentRecords.size,
      message: 'Demo instruments initialized.',
    },
  },
  {
    id: 'demo-audit-alarms',
    action: 'ALARM_RULES_SEEDED',
    entityType: 'AlarmRule',
    entityId: null,
    details: {
      count: alarmRuleRecords.size,
      message: 'Demo alarm rules initialized.',
    },
  },
]

for (const definition of auditDefinitions) {
  await prisma.auditLog.upsert({
    where: {
      id: definition.id,
    },
    update: {
      actorType: 'SYSTEM',
      action: definition.action,
      entityType: definition.entityType,
      entityId: definition.entityId,
      details: definition.details,
      workspaceId: sharedWorkspace.id,
    },
    create: {
      id: definition.id,
      actorType: 'SYSTEM',
      action: definition.action,
      entityType: definition.entityType,
      entityId: definition.entityId,
      details: definition.details,
      workspaceId: sharedWorkspace.id,
    },
  })
}

console.log('Audit logs created:', auditDefinitions.length)

// ======================================================
// 14. PRINT FINAL DATABASE SUMMARY
// ======================================================

const summary = {
  workspaces: await prisma.workspace.count(),
  plants: await prisma.plant.count({
    where: { workspaceId: sharedWorkspace.id },
  }),
  areas: await prisma.area.count({
    where: { plantId: plant.id },
  }),
  equipment: await prisma.equipment.count({
    where: {
      area: {
        plantId: plant.id,
      },
    },
  }),
  instruments: await prisma.instrument.count({
    where: {
      area: {
        plantId: plant.id,
      },
    },
  }),
  controllers: await prisma.iOController.count({
    where: {
      area: {
        plantId: plant.id,
      },
    },
  }),
  ioChannels: await prisma.iOChannel.count({
    where: {
      controller: {
        area: {
          plantId: plant.id,
        },
      },
    },
  }),
  measurements: await prisma.measurement.count({
    where: {
      instrument: {
        area: {
          plantId: plant.id,
        },
      },
    },
  }),
  alarmRules: await prisma.alarmRule.count({
    where: {
      OR: [
        {
          instrument: {
            area: {
              plantId: plant.id,
            },
          },
        },
        {
          equipment: {
            area: {
              plantId: plant.id,
            },
          },
        },
      ],
    },
  }),
  alarmEvents: await prisma.alarmEvent.count({
    where: {
      alarmRule: {
        OR: [
          {
            instrument: {
              area: {
                plantId: plant.id,
              },
            },
          },
          {
            equipment: {
              area: {
                plantId: plant.id,
              },
            },
          },
        ],
      },
    },
  }),
  workOrders: await prisma.maintenanceWorkOrder.count({
    where: {
      equipment: {
        area: {
          plantId: plant.id,
        },
      },
    },
  }),
  calibrationRecords: await prisma.calibrationRecord.count({
    where: {
      instrument: {
        area: {
          plantId: plant.id,
        },
      },
    },
  }),
  auditLogs: await prisma.auditLog.count({
    where: {
      workspaceId: sharedWorkspace.id,
    },
  }),
}

console.log('\n======================================')
console.log('PLANTPULSE DATABASE SEED COMPLETED')
console.log('======================================')
console.table(summary)

// ======================================================
// 15. DISCONNECT PRISMA
// ======================================================

await prisma.$disconnect()
