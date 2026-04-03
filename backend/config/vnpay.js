const crypto = require('crypto');
const moment = require('moment');

function sortObject(obj) {
  return Object.keys(obj)
    .sort()
    .reduce((sorted, key) => {
      sorted[key] = obj[key];
      return sorted;
    }, {});
}

/**
 * VNPAY standard: encodeURIComponent + replace %20 with +
 * This matches how VNPAY builds the sign string on their side.
 */
function buildSignData(params) {
  return Object.keys(params)
    .sort()
    .map(key => `${key}=${encodeURIComponent(params[key]).replace(/%20/g, '+')}`)
    .join('&');
}

function buildVnpayUrl(orderId, amount, ipAddr) {
  const tmnCode   = process.env.VNP_TMN_CODE;
  const secretKey = process.env.VNP_HASH_SECRET;
  const vnpUrl    = process.env.VNP_URL;
  const returnUrl = process.env.VNP_RETURN_URL;

  const createDate = moment().format('YYYYMMDDHHmmss');

  // Fix ::1 (IPv6 loopback) → 127.0.0.1
  const clientIp = (ipAddr && ipAddr !== '::1' && ipAddr !== '::ffff:127.0.0.1')
    ? ipAddr.replace('::ffff:', '')  // strip IPv4-mapped IPv6 prefix
    : '127.0.0.1';

  // ✅ Exactly 12 required fields — no extras
  const vnp_Params = {
    vnp_Version:   '2.1.0',
    vnp_Command:   'pay',
    vnp_TmnCode:   tmnCode,
    vnp_Locale:    'vn',
    vnp_CurrCode:  'VND',
    vnp_TxnRef:    String(orderId),
    vnp_OrderInfo: 'Thanh toan thue sach ' + orderId,
    vnp_OrderType: 'other',
    vnp_Amount:    Math.round(amount * 100),
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr:    clientIp,
    vnp_CreateDate: createDate,
  };

  // Sign on sorted, encoded params
  const signData = buildSignData(vnp_Params);
  const signed   = crypto.createHmac('sha512', secretKey).update(signData, 'utf-8').digest('hex');

  console.log('[VNPAY] signData:', signData);
  console.log('[VNPAY] hash:', signed);

  // Build final URL (sort + add SecureHash last)
  const sorted = sortObject(vnp_Params);
  const query  = Object.keys(sorted)
    .map(k => `${k}=${encodeURIComponent(sorted[k]).replace(/%20/g, '+')}`)
    .join('&');

  return `${vnpUrl}?${query}&vnp_SecureHash=${signed}`;
}

function verifyVnpayIpn(vnp_Params) {
  const secureHash = vnp_Params['vnp_SecureHash'];
  const params = { ...vnp_Params };
  delete params['vnp_SecureHash'];
  delete params['vnp_SecureHashType'];

  // ✅ Must use same sign method as buildVnpayUrl
  const signData = buildSignData(params);
  const signed   = crypto.createHmac('sha512', process.env.VNP_HASH_SECRET).update(signData, 'utf-8').digest('hex');

  console.log('[VNPAY Verify] signData:', signData);
  console.log('[VNPAY Verify] expected:', signed, '| received:', secureHash);

  return secureHash === signed;
}

module.exports = { buildVnpayUrl, verifyVnpayIpn };
