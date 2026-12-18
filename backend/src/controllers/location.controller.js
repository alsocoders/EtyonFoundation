import { State, District, Block, Customer, Branch, Centre, SystemSettings } from '../models/index.js'
import { generateStateId, generateDistrictId, generateBlockId } from '../services/idGenerator.service.js'
import { idQuery, combinedAddress } from '../services/location.service.js'
import { recordAudit } from '../services/audit.service.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'

function nameRegex(name) {
  const escaped = String(name || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return { $regex: `^${escaped}$`, $options: 'i' }
}

function emptyPage(request) {
  const { page, limit } = getPaginationParams(request)
  return {
    items: [],
    pagination: {
      total: 0,
      page,
      limit,
      totalPages: 0,
      hasPrevPage: false,
      hasNextPage: false,
    },
  }
}

async function audit(request, action, recordId, remarks) {
  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Location Master',
    action,
    recordId,
    remarks,
  })
}

export async function getStates(request, reply) {
  const { search } = request.query || {}
  const match = {}
  if (search) match.name = { $regex: search.trim(), $options: 'i' }
  const result = await paginateAggregation(State, [{ $match: match }], {
    ...getPaginationParams(request),
    sort: { name: 1 },
  })
  return sendPaginatedResponse(reply, result, request)
}

export async function createState(request, reply) {
  const name = String(request.body?.name || '').trim()
  if (name.length < 2) {
    return reply.status(400).send({ error: 'ValidationError', message: 'State name is required.' })
  }
  const existing = await State.findOne({ name: nameRegex(name) })
  if (existing) {
    return reply.status(409).send({ error: 'Conflict', message: 'This state already exists.' })
  }
  const state = await State.create({ stateId: await generateStateId(), name })
  await audit(request, 'Create State', state.stateId, `Created state ${name}`)
  return reply.status(201).send(state)
}

export async function updateState(request, reply) {
  const name = String(request.body?.name || '').trim()
  if (name.length < 2) {
    return reply.status(400).send({ error: 'ValidationError', message: 'State name is required.' })
  }
  const state = await State.findOne(idQuery('stateId', request.params.id))
  if (!state) return reply.status(404).send({ error: 'NotFound', message: 'State not found' })

  const clash = await State.findOne({ name: nameRegex(name), stateId: { $ne: state.stateId } })
  if (clash) return reply.status(409).send({ error: 'Conflict', message: 'This state already exists.' })

  state.name = name
  await state.save()
  await District.updateMany({ stateId: state.stateId }, { stateName: name })
  await Block.updateMany({ stateId: state.stateId }, { stateName: name })
  await Customer.updateMany({ stateId: state.stateId }, { stateName: name })
  await Branch.updateMany({ stateId: state.stateId }, { stateName: name, state: name })
  await Centre.updateMany({ stateId: state.stateId }, { stateName: name })
  const settings = await SystemSettings.findOne({ stateId: state.stateId })
  if (settings) {
    settings.stateName = name
    settings.address = combinedAddress(settings)
    await settings.save()
  }
  await audit(request, 'Update State', state.stateId, `Renamed state to ${name}`)
  return reply.send(state)
}

export async function deleteState(request, reply) {
  const state = await State.findOne(idQuery('stateId', request.params.id))
  if (!state) return reply.status(404).send({ error: 'NotFound', message: 'State not found' })
  const children = await District.countDocuments({ stateId: state.stateId })
  if (children > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete ${state.name} because it still has ${children} district(s).`,
    })
  }
  await State.deleteOne({ _id: state._id })
  await audit(request, 'Delete State', state.stateId, `Deleted state ${state.name}`)
  return reply.send({ success: true })
}

export async function getDistricts(request, reply) {
  const { stateId, search } = request.query || {}
  const match = {}
  if (stateId && stateId !== 'ALL' && stateId !== 'all') {
    const state = await State.findOne(idQuery('stateId', stateId))
    if (!state) return sendPaginatedResponse(reply, emptyPage(request), request)
    match.stateId = state.stateId
  }
  if (search) match.name = { $regex: search.trim(), $options: 'i' }
  const result = await paginateAggregation(District, [{ $match: match }], {
    ...getPaginationParams(request),
    sort: { name: 1 },
  })
  return sendPaginatedResponse(reply, result, request)
}

export async function createDistrict(request, reply) {
  const name = String(request.body?.name || '').trim()
  const state = await State.findOne(idQuery('stateId', request.body?.stateId))
  if (!state) return reply.status(400).send({ error: 'ValidationError', message: 'Select a state first.' })
  if (name.length < 2) return reply.status(400).send({ error: 'ValidationError', message: 'District name is required.' })
  const existing = await District.findOne({ stateId: state.stateId, name: nameRegex(name) })
  if (existing) return reply.status(409).send({ error: 'Conflict', message: 'This district already exists in the state.' })
  const district = await District.create({
    districtId: await generateDistrictId(),
    name,
    stateId: state.stateId,
    stateName: state.name,
  })
  await audit(request, 'Create District', district.districtId, `Created district ${name} in ${state.name}`)
  return reply.status(201).send(district)
}

export async function updateDistrict(request, reply) {
  const name = String(request.body?.name || '').trim()
  const district = await District.findOne(idQuery('districtId', request.params.id))
  if (!district) return reply.status(404).send({ error: 'NotFound', message: 'District not found' })
  if (name.length < 2) return reply.status(400).send({ error: 'ValidationError', message: 'District name is required.' })

  let state = await State.findOne({ stateId: district.stateId })
  if (request.body?.stateId && request.body.stateId !== district.stateId) {
    state = await State.findOne(idQuery('stateId', request.body.stateId))
  }
  if (!state) return reply.status(400).send({ error: 'ValidationError', message: 'Select a state first.' })
  const clash = await District.findOne({
    stateId: state.stateId,
    name: nameRegex(name),
    districtId: { $ne: district.districtId },
  })
  if (clash) return reply.status(409).send({ error: 'Conflict', message: 'This district already exists in the state.' })

  district.name = name
  district.stateId = state.stateId
  district.stateName = state.name
  await district.save()
  await Block.updateMany(
    { districtId: district.districtId },
    { districtName: name, stateId: state.stateId, stateName: state.name }
  )
  const place = { districtName: name, district: name, stateId: state.stateId, stateName: state.name, state: state.name }
  await Customer.updateMany({ districtId: district.districtId }, place)
  await Branch.updateMany({ districtId: district.districtId }, place)
  await Centre.updateMany({ districtId: district.districtId }, { districtName: name, stateId: state.stateId, stateName: state.name })
  const settings = await SystemSettings.findOne({ districtId: district.districtId })
  if (settings) {
    settings.districtName = name
    settings.stateId = state.stateId
    settings.stateName = state.name
    settings.address = combinedAddress(settings)
    await settings.save()
  }
  await audit(request, 'Update District', district.districtId, `Updated district ${name}`)
  return reply.send(district)
}

export async function deleteDistrict(request, reply) {
  const district = await District.findOne(idQuery('districtId', request.params.id))
  if (!district) return reply.status(404).send({ error: 'NotFound', message: 'District not found' })
  const children = await Block.countDocuments({ districtId: district.districtId })
  if (children > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete ${district.name} because it still has ${children} block(s).`,
    })
  }
  await District.deleteOne({ _id: district._id })
  await audit(request, 'Delete District', district.districtId, `Deleted district ${district.name}`)
  return reply.send({ success: true })
}

export async function getBlocks(request, reply) {
  const { stateId, districtId, search } = request.query || {}
  const match = {}
  if (districtId && districtId !== 'ALL' && districtId !== 'all') {
    const district = await District.findOne(idQuery('districtId', districtId))
    if (!district) return sendPaginatedResponse(reply, emptyPage(request), request)
    if (stateId && stateId !== 'ALL' && stateId !== 'all' && district.stateId !== stateId) {
      const state = await State.findOne(idQuery('stateId', stateId))
      if (!state || district.stateId !== state.stateId) {
        return sendPaginatedResponse(reply, emptyPage(request), request)
      }
    }
    match.districtId = district.districtId
  } else if (stateId && stateId !== 'ALL' && stateId !== 'all') {
    const state = await State.findOne(idQuery('stateId', stateId))
    if (!state) return sendPaginatedResponse(reply, emptyPage(request), request)
    match.stateId = state.stateId
  }
  if (search) match.name = { $regex: search.trim(), $options: 'i' }
  const result = await paginateAggregation(Block, [{ $match: match }], {
    ...getPaginationParams(request),
    sort: { name: 1 },
  })
  return sendPaginatedResponse(reply, result, request)
}

export async function createBlock(request, reply) {
  const name = String(request.body?.name || '').trim()
  const pincode = String(request.body?.pincode || '').trim()
  const district = await District.findOne(idQuery('districtId', request.body?.districtId))
  if (!district) return reply.status(400).send({ error: 'ValidationError', message: 'Select a district first.' })
  if (request.body?.stateId) {
    const state = await State.findOne(idQuery('stateId', request.body.stateId))
    if (!state || state.stateId !== district.stateId) {
      return reply.status(400).send({ error: 'ValidationError', message: 'District does not belong to the selected state.' })
    }
  }
  if (name.length < 2) return reply.status(400).send({ error: 'ValidationError', message: 'Block name is required.' })
  if (pincode && !/^\d{6}$/.test(pincode)) {
    return reply.status(400).send({ error: 'ValidationError', message: 'Pincode must be 6 digits.' })
  }
  const existing = await Block.findOne({ districtId: district.districtId, name: nameRegex(name) })
  if (existing) return reply.status(409).send({ error: 'Conflict', message: 'This block already exists in the district.' })
  const block = await Block.create({
    blockId: await generateBlockId(),
    name,
    stateId: district.stateId,
    stateName: district.stateName,
    districtId: district.districtId,
    districtName: district.name,
    pincode,
  })
  await audit(request, 'Create Block', block.blockId, `Created block ${name} in ${district.name}`)
  return reply.status(201).send(block)
}

export async function updateBlock(request, reply) {
  const name = String(request.body?.name || '').trim()
  const pincode = String(request.body?.pincode || '').trim()
  const block = await Block.findOne(idQuery('blockId', request.params.id))
  if (!block) return reply.status(404).send({ error: 'NotFound', message: 'Block not found' })
  if (name.length < 2) return reply.status(400).send({ error: 'ValidationError', message: 'Block name is required.' })
  if (pincode && !/^\d{6}$/.test(pincode)) {
    return reply.status(400).send({ error: 'ValidationError', message: 'Pincode must be 6 digits.' })
  }

  let district = await District.findOne({ districtId: block.districtId })
  if (request.body?.districtId && request.body.districtId !== block.districtId) {
    district = await District.findOne(idQuery('districtId', request.body.districtId))
    if (!district) return reply.status(400).send({ error: 'ValidationError', message: 'Select a district first.' })
  }
  const clash = await Block.findOne({
    districtId: district.districtId,
    name: nameRegex(name),
    blockId: { $ne: block.blockId },
  })
  if (clash) return reply.status(409).send({ error: 'Conflict', message: 'This block already exists in the district.' })

  block.name = name
  block.pincode = pincode
  block.districtId = district.districtId
  block.districtName = district.name
  block.stateId = district.stateId
  block.stateName = district.stateName
  await block.save()

  const place = {
    blockName: name,
    districtId: district.districtId,
    districtName: district.name,
    district: district.name,
    stateId: district.stateId,
    stateName: district.stateName,
    state: district.stateName,
  }
  await Customer.updateMany({ blockId: block.blockId }, place)
  await Branch.updateMany({ blockId: block.blockId }, place)
  await Centre.updateMany({ blockId: block.blockId }, place)
  const settings = await SystemSettings.findOne({ blockId: block.blockId })
  if (settings) {
    Object.assign(settings, {
      blockName: name,
      districtId: district.districtId,
      districtName: district.name,
      stateId: district.stateId,
      stateName: district.stateName,
    })
    settings.address = combinedAddress(settings)
    await settings.save()
  }
  await audit(request, 'Update Block', block.blockId, `Updated block ${name}`)
  return reply.send(block)
}

export async function deleteBlock(request, reply) {
  const block = await Block.findOne(idQuery('blockId', request.params.id))
  if (!block) return reply.status(404).send({ error: 'NotFound', message: 'Block not found' })
  const [customers, branches, centres] = await Promise.all([
    Customer.countDocuments({ blockId: block.blockId }),
    Branch.countDocuments({ blockId: block.blockId }),
    Centre.countDocuments({ blockId: block.blockId }),
  ])
  const used = customers + branches + centres
  if (used > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete ${block.name} because it is used on ${used} record(s).`,
    })
  }
  await Block.deleteOne({ _id: block._id })
  await audit(request, 'Delete Block', block.blockId, `Deleted block ${block.name}`)
  return reply.send({ success: true })
}
