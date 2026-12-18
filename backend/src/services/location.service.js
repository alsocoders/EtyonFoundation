import { State, District, Block } from '../models/index.js'
import { generateStateId, generateDistrictId, generateBlockId } from './idGenerator.service.js'

function escapeName(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function idQuery(field, id) {
  if (!id) return null
  const ors = [{ [field]: id }]
  if (/^[0-9a-fA-F]{24}$/.test(String(id))) ors.push({ _id: id })
  return { $or: ors }
}

export function applyPlaceFilter(query, source = {}) {
  const keep = (value) => value && value !== 'ALL' && value !== 'all'
  if (keep(source.stateId)) query.stateId = source.stateId
  if (keep(source.districtId)) query.districtId = source.districtId
  if (keep(source.blockId)) query.blockId = source.blockId
  return query
}

export function combinedAddress(data) {
  return [data.addressLine1, data.addressLine2, data.blockName, data.districtName || data.district, data.stateName || data.state, data.pincode]
    .map((part) => String(part || '').trim())
    .filter(Boolean)
    .join(', ')
}

export async function resolveAddress(data, reply) {
  const state = await State.findOne(idQuery('stateId', data.stateId))
  if (!state) {
    reply.status(400).send({ error: 'ValidationError', message: 'Select a state from the location master.' })
    return null
  }

  const district = await District.findOne(idQuery('districtId', data.districtId))
  if (!district || district.stateId !== state.stateId) {
    reply.status(400).send({ error: 'ValidationError', message: 'Select a district from the chosen state.' })
    return null
  }

  const block = await Block.findOne(idQuery('blockId', data.blockId))
  if (!block || block.districtId !== district.districtId) {
    reply.status(400).send({ error: 'ValidationError', message: 'Select a block from the chosen district.' })
    return null
  }

  const line1 = String(data.addressLine1 || data.address || '').trim()
  if (line1.length < 3) {
    reply.status(400).send({ error: 'ValidationError', message: 'Address line 1 must have at least 3 characters.' })
    return null
  }

  const pincode = String(data.pincode || block.pincode || '').trim()
  if (!/^\d{6}$/.test(pincode)) {
    reply.status(400).send({ error: 'ValidationError', message: 'Pincode must be 6 digits.' })
    return null
  }

  data.stateId = state.stateId
  data.stateName = state.name
  data.state = state.name
  data.districtId = district.districtId
  data.districtName = district.name
  data.district = district.name
  data.blockId = block.blockId
  data.blockName = block.name
  data.addressLine1 = line1
  data.addressLine2 = String(data.addressLine2 || '').trim()
  data.pincode = pincode
  data.address = line1
  return data
}

async function findByName(Model, name, extra = {}) {
  return Model.findOne({
    ...extra,
    name: { $regex: `^${escapeName(name.trim())}$`, $options: 'i' },
  })
}

export async function ensureLocationMasters() {
  let state = await findByName(State, 'Bihar')
  if (!state) {
    state = await State.create({ stateId: await generateStateId(), name: 'Bihar' })
  }

  const districts = ['Patna', 'Muzaffarpur', 'Gaya', 'Bhagalpur']
  const savedDistricts = {}
  for (const name of districts) {
    let district = await findByName(District, name, { stateId: state.stateId })
    if (!district) {
      district = await District.create({
        districtId: await generateDistrictId(),
        name,
        stateId: state.stateId,
        stateName: state.name,
      })
    }
    savedDistricts[name] = district
  }

  const blockSeed = [
    { district: 'Patna', name: 'Danapur', pincode: '801503' },
    { district: 'Patna', name: 'Phulwari Sharif', pincode: '801505' },
    { district: 'Patna', name: 'Digha', pincode: '800011' },
    { district: 'Muzaffarpur', name: 'Sadar', pincode: '842001' },
    { district: 'Gaya', name: 'Sadar', pincode: '823001' },
    { district: 'Bhagalpur', name: 'Sadar', pincode: '812001' },
  ]

  const savedBlocks = {}
  for (const item of blockSeed) {
    const district = savedDistricts[item.district]
    let block = await findByName(Block, item.name, { districtId: district.districtId })
    if (!block) {
      block = await Block.create({
        blockId: await generateBlockId(),
        name: item.name,
        stateId: state.stateId,
        stateName: state.name,
        districtId: district.districtId,
        districtName: district.name,
        pincode: item.pincode,
      })
    } else if (!block.pincode && item.pincode) {
      block.pincode = item.pincode
      await block.save()
    }
    savedBlocks[`${item.district}:${item.name}`] = block
  }

  return { state, districts: savedDistricts, blocks: savedBlocks }
}
