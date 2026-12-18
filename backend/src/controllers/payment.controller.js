import QRCode from 'qrcode'
import { SystemSettings } from '../models/index.js'

async function orgPayment() {
  const settings = await SystemSettings.findOne().lean()
  return {
    foundationName: settings?.foundationName || 'Etyon Foundation',
    upiId: settings?.paymentGateways?.upiId || '',
    merchantName: settings?.paymentGateways?.merchantName || settings?.foundationName || 'Etyon Foundation',
    accountName: settings?.paymentGateways?.accountName || '',
    accountNumber: settings?.paymentGateways?.accountNumber || '',
    ifsc: settings?.paymentGateways?.ifsc || '',
  }
}

export async function getCollectInfo(_request, reply) {
  return reply.send(await orgPayment())
}

export async function getPaymentQr(request, reply) {
  const org = await orgPayment()
  const upi = String(request.query?.pa || org.upiId || '').trim()
  const name = String(request.query?.pn || org.merchantName || org.foundationName || 'Etyon Foundation').trim()
  const amount = request.query?.amount
  const note = String(request.query?.note || 'EMI').slice(0, 80)

  if (!upi) {
    return reply.status(400).send({ message: 'UPI id is not set in Payment & Banking' })
  }

  const params = new URLSearchParams()
  params.set('pa', upi)
  params.set('pn', name)
  params.set('cu', 'INR')
  if (amount !== undefined && amount !== '' && !Number.isNaN(Number(amount))) {
    params.set('am', Number(amount).toFixed(2))
  }
  if (note) params.set('tn', note)

  const png = await QRCode.toBuffer(`upi://pay?${params.toString()}`, {
    type: 'png',
    width: 280,
    margin: 1,
  })

  reply.header('Content-Type', 'image/png')
  reply.header('Cache-Control', 'no-store')
  return reply.send(png)
}
